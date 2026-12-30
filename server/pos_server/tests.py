from django.contrib.auth.models import User
from django.core.cache import cache
from rest_framework.test import APITestCase

from inventory.models import Item
from sales.models import Credit, Customer, Sale


class PosTests(APITestCase):
    def setUp(self):
        cache.clear()
        User.objects.create_user('till', password='counter-pass-9')
        self.milk = Item.objects.create(name='Milk 500ml', price=60, cost_price=50, quantity=10)
        self.sugar = Item.objects.create(name='Sugar 1kg', price=180, cost_price=160, quantity=3)
        self.amina = Customer.objects.create(name='Amina')
        token = self.client.post('/api/login/', {'username': 'till', 'password': 'counter-pass-9'}).data['token']
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token}')

    def sell(self, *lines, payment='CASH', customer=None):
        return self.client.post('/api/sales/', {
            'payment_type': payment,
            'customer': customer,
            'sale_items': [{'item': item.pk, 'quantity': quantity} for item, quantity in lines],
        }, format='json')

    def test_everything_needs_a_sign_in(self):
        self.client.credentials()
        for path in ('items', 'customers', 'sales', 'credits', 'reports/summary'):
            self.assertEqual(self.client.get(f'/api/{path}/').status_code, 401, path)

    def test_wrong_password(self):
        self.assertEqual(self.client.post('/api/login/', {'username': 'till', 'password': 'no'}).status_code, 400)

    def test_a_sale_takes_stock_and_adds_up(self):
        response = self.sell((self.milk, 2), (self.sugar, 1))
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual((response.data['total'], response.data['total_profit']), (300, 40))
        self.milk.refresh_from_db()
        self.assertEqual(self.milk.quantity, 8)
        listed = self.client.get('/api/sales/').data
        self.assertEqual({line['name'] for line in listed[0]['sale_items']}, {'Milk 500ml', 'Sugar 1kg'})

    def test_prices_come_from_the_stock_list(self):
        response = self.client.post('/api/sales/', {
            'payment_type': 'CASH', 'sale_items': [{'item': self.sugar.pk, 'quantity': 1, 'price': 1}],
        }, format='json')
        self.assertEqual(response.data['total'], 180)

    def test_selling_more_than_there_is_changes_nothing(self):
        response = self.sell((self.milk, 1), (self.sugar, 2), (self.sugar, 2))
        self.assertEqual(response.status_code, 400)
        self.assertIn('Sugar 1kg: 3 left', str(response.data))
        self.milk.refresh_from_db()
        self.assertEqual((self.milk.quantity, Sale.objects.count()), (10, 0))

    def test_empty_and_zero_quantity_sales_are_refused(self):
        self.assertEqual(self.sell().status_code, 400)
        self.assertEqual(self.sell((self.milk, 0)).status_code, 400)

    def test_credit_needs_a_customer_and_can_be_paid_off(self):
        self.assertEqual(self.sell((self.milk, 5), payment='CREDIT').status_code, 400)
        self.assertEqual(self.sell((self.milk, 5), payment='CREDIT', customer=self.amina.pk).status_code, 201)
        credit = self.client.get('/api/credits/').data[0]
        self.assertEqual((credit['customer']['name'], credit['balance']), ('Amina', 300))
        pay = f"/api/credits/{credit['id']}/pay/"
        for amount in (0, -5, 301, 'abc'):
            self.assertEqual(self.client.post(pay, {'amount': amount}).status_code, 400, amount)
        self.assertEqual(self.client.post(pay, {'amount': 100}).data['balance'], 200)
        self.assertTrue(self.client.post(pay, {'amount': 200}).data['cleared'])
        self.assertEqual(Credit.objects.get().payments.count(), 2)

    def test_stock_rules(self):
        self.assertEqual(self.client.post('/api/items/', {'name': 'milk 500ML', 'price': 5}).status_code, 400)
        self.assertEqual(self.client.post('/api/items/', {'name': 'Tea', 'price': -5}).status_code, 400)
        self.assertEqual(self.client.post('/api/items/', {'name': 'Tea', 'price': 90, 'quantity': 4}).status_code, 201)
        self.sell((self.milk, 1))
        self.assertEqual(self.client.delete(f'/api/items/{self.milk.pk}/').status_code, 409)
        self.assertEqual(self.client.delete(f'/api/items/{self.sugar.pk}/').status_code, 204)

    def test_a_sale_cannot_be_edited_or_deleted(self):
        pk = self.sell((self.milk, 1)).data['id']
        self.assertEqual(self.client.delete(f'/api/sales/{pk}/').status_code, 405)
        self.assertEqual(self.client.patch(f'/api/sales/{pk}/', {'total': 0}).status_code, 405)

    def test_summary(self):
        self.sell((self.milk, 1))
        self.sell((self.sugar, 1), payment='CREDIT', customer=self.amina.pk)
        data = self.client.get('/api/reports/summary/').data
        self.assertEqual((data['today']['total'], data['today']['profit'], data['today']['sales']), (240, 30, 2))
        self.assertEqual((data['credit_outstanding'], data['low_stock'], data['items'], data['customers']), (180, 1, 2, 1))
        self.assertEqual(len(data['days']), 7)
