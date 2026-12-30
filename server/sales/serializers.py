from collections import Counter
from decimal import Decimal

from django.db import transaction
from rest_framework import serializers

from inventory.models import Item

from .models import Credit, CreditPayment, Customer, Sale, SaleItem


class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = ('id', 'name', 'phone')


class SaleItemSerializer(serializers.ModelSerializer):
    item = serializers.PrimaryKeyRelatedField(queryset=Item.objects.all())
    name = serializers.CharField(source='item.name', read_only=True)
    quantity = serializers.IntegerField(min_value=1)

    class Meta:
        model = SaleItem
        fields = ('id', 'item', 'name', 'quantity', 'price', 'cost_price')
        read_only_fields = ('price', 'cost_price')


class SaleSerializer(serializers.ModelSerializer):
    sale_items = SaleItemSerializer(many=True, source='items')
    customer_name = serializers.CharField(source='customer.name', read_only=True, default=None)

    class Meta:
        model = Sale
        fields = ('id', 'date', 'total', 'total_profit', 'payment_type', 'customer', 'customer_name', 'sale_items')
        read_only_fields = ('total', 'total_profit')

    def validate(self, data):
        if not data.get('items'):
            raise serializers.ValidationError('Add at least one item.')
        if data['payment_type'] == 'CREDIT' and not data.get('customer'):
            raise serializers.ValidationError('Choose the customer who is buying on credit.')
        return data

    @transaction.atomic
    def create(self, validated_data):
        """Prices and costs come from the stock list, never from the request."""
        wanted = Counter()
        for line in validated_data['items']:
            wanted[line['item'].pk] += line['quantity']

        stock = {item.pk: item for item in Item.objects.select_for_update().filter(pk__in=wanted)}
        short = [stock[pk] for pk, quantity in wanted.items() if stock[pk].quantity < quantity]
        if short:
            raise serializers.ValidationError(
                'Not enough stock. ' + ', '.join(f'{item.name}: {item.quantity} left' for item in short) + '.'
            )

        sale = Sale.objects.create(
            payment_type=validated_data['payment_type'],
            customer=validated_data.get('customer'),
        )
        total = profit = Decimal('0')
        for pk, quantity in wanted.items():
            item = stock[pk]
            SaleItem.objects.create(
                sale=sale, item=item, quantity=quantity, price=item.price, cost_price=item.cost_price,
            )
            item.quantity -= quantity
            item.save(update_fields=['quantity'])
            total += item.price * quantity
            profit += (item.price - item.cost_price) * quantity

        sale.total, sale.total_profit = total, profit
        sale.save(update_fields=['total', 'total_profit'])
        if sale.payment_type == 'CREDIT':
            Credit.objects.create(customer=sale.customer, sale=sale, amount_owed=total)
        return sale


class CreditPaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = CreditPayment
        fields = ('id', 'amount', 'date')


class CreditSerializer(serializers.ModelSerializer):
    customer = CustomerSerializer(read_only=True)
    payments = CreditPaymentSerializer(many=True, read_only=True)
    balance = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    date = serializers.DateTimeField(source='sale.date', read_only=True)

    class Meta:
        model = Credit
        fields = ('id', 'customer', 'sale', 'date', 'amount_owed', 'amount_paid', 'balance', 'cleared', 'payments')
