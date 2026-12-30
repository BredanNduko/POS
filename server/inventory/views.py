from django.db.models import ProtectedError
from rest_framework import status, viewsets
from rest_framework.response import Response

from .models import Item
from .serializers import ItemSerializer


class ItemViewSet(viewsets.ModelViewSet):
    queryset = Item.objects.order_by('name')
    serializer_class = ItemSerializer

    def destroy(self, request, *args, **kwargs):
        item = self.get_object()
        try:
            item.delete()
        except ProtectedError:
            return Response(
                {'detail': f'{item.name} has been sold before, so it stays in your records. '
                           'Set its quantity to 0 instead.'},
                status=status.HTTP_409_CONFLICT,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)
