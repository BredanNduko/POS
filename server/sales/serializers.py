from rest_framework import serializers
from .models import Customer, Sale, SaleItem, Credit, CreditPayment
from inventory.models import Item
from inventory.serializers import ItemSerializer
from decimal import Decimal

class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = '__all__'

class SaleItemSerializer(serializers.ModelSerializer):
    item = serializers.PrimaryKeyRelatedField(queryset=Item.objects.all())
    cost_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    class Meta:
        model = SaleItem
        fields = ('id','item','quantity','price','cost_price')

class SaleSerializer(serializers.ModelSerializer):
    sale_items = SaleItemSerializer(many=True)
    class Meta:
        model = Sale
        fields = ('id','date','total','total_profit','payment_type','customer','sale_items')

    def create(self, validated_data):
        items_data = validated_data.pop('sale_items')
        sale = Sale.objects.create(payment_type=validated_data.get('payment_type'), customer=validated_data.get('customer'), total=Decimal('0.00'), total_profit=Decimal('0.00'))
        total_calc = Decimal('0.00')
        total_profit = Decimal('0.00')
        for it in items_data:
            item = Item.objects.get(pk=it['item'].pk if hasattr(it['item'],'pk') else it['item'])
            qty = int(it['quantity'])
            price = Decimal(str(it.get('price', item.price)))
            cost = Decimal(str(getattr(item, 'cost_price', 0)))
            # reduce stock
            item.quantity = max(0, item.quantity - qty)
            item.save()
            SaleItem.objects.create(sale=sale, item=item, quantity=qty, price=price, cost_price=cost)
            total_calc += price * qty
            total_profit += (price - cost) * qty
        sale.total = total_calc
        sale.total_profit = total_profit
        sale.save()
        # If credit, create credit record
        if sale.payment_type == 'CREDIT' and sale.customer:
            Credit.objects.create(customer=sale.customer, sale=sale, amount_owed=sale.total, amount_paid=0, cleared=False)
        return sale

class CreditPaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = CreditPayment
        fields = ('id','amount','date')

class CreditSerializer(serializers.ModelSerializer):
    customer = CustomerSerializer(read_only=True)
    payments = CreditPaymentSerializer(many=True, read_only=True)
    balance = serializers.SerializerMethodField()
    class Meta:
        model = Credit
        fields = ('id','customer','sale','amount_owed','amount_paid','balance','cleared','payments')

    def get_balance(self, obj):
        return float(obj.balance)

class CreditSimpleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Credit
        fields = ('id','customer','sale','amount_owed','amount_paid','cleared')
