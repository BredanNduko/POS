from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import mixins, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Credit, CreditPayment, Customer, Sale
from .serializers import CreditSerializer, CustomerSerializer, SaleSerializer


class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.order_by('name')
    serializer_class = CustomerSerializer

    def destroy(self, request, *args, **kwargs):
        customer = self.get_object()
        if Credit.objects.filter(customer=customer).exists():
            return Response(
                {'detail': f'{customer.name} has bought on credit, so they stay in your records.'},
                status=status.HTTP_409_CONFLICT,
            )
        return super().destroy(request, *args, **kwargs)


class SaleViewSet(
    mixins.CreateModelMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet,
):
    """A recorded sale can't be edited or deleted: stock and credit depend on it."""

    queryset = Sale.objects.select_related('customer').prefetch_related('items__item').order_by('-date')
    serializer_class = SaleSerializer


class PaymentSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=1)


class CreditViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Credit.objects.select_related('customer', 'sale').prefetch_related('payments').order_by('-sale__date')
    serializer_class = CreditSerializer

    @action(detail=True, methods=['post'])
    @transaction.atomic
    def pay(self, request, pk=None):
        """POST /api/credits/<id>/pay/ with {"amount": 500}."""
        payment = PaymentSerializer(data=request.data)
        payment.is_valid(raise_exception=True)
        amount = payment.validated_data['amount']

        credit = get_object_or_404(Credit.objects.select_for_update(), pk=pk)
        if amount > credit.balance:
            raise serializers.ValidationError({'amount': [f'They only owe {credit.balance}.']})

        CreditPayment.objects.create(credit=credit, amount=amount)
        credit.update_payment(amount)
        return Response(CreditSerializer(self.get_queryset().get(pk=pk)).data)
