from rest_framework import serializers

from .models import Item


class ItemSerializer(serializers.ModelSerializer):
    price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0)
    cost_price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0, default=0)
    quantity = serializers.IntegerField(min_value=0, default=0)
    low_stock_level = serializers.IntegerField(min_value=0, default=5)

    class Meta:
        model = Item
        fields = ('id', 'name', 'sku', 'category', 'price', 'cost_price', 'quantity', 'low_stock_level')

    def validate_name(self, name):
        name = name.strip()
        same = Item.objects.filter(name__iexact=name)
        if self.instance:
            same = same.exclude(pk=self.instance.pk)
        if same.exists():
            raise serializers.ValidationError(f'{name} is already in stock. Edit it instead.')
        return name
