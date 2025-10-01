from rest_framework import viewsets, status
from rest_framework.response import Response
from .models import Item
from .serializers import ItemSerializer

class ItemViewSet(viewsets.ModelViewSet):
    queryset = Item.objects.all().order_by('name')
    serializer_class = ItemSerializer

    def create(self, request, *args, **kwargs):
        # If an item with the same name exists, update its quantity and price/cost if provided.
        name = str(request.data.get('name', '')).strip()
        if not name:
            return Response({'detail':'Name required'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            item = Item.objects.filter(name__iexact=name).first()
            if item:
                qty = int(request.data.get('quantity', 0) or 0)
                price = request.data.get('price', None)
                cost = request.data.get('cost_price', None)
                if qty:
                    item.quantity = item.quantity + qty
                if price is not None:
                    item.price = price
                if cost is not None:
                    item.cost_price = cost
                item.save()
                serializer = self.get_serializer(item)
                return Response(serializer.data, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return super().create(request, *args, **kwargs)
