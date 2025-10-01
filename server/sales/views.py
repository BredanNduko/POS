from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from decimal import Decimal

from .models import Customer, Sale, Credit, CreditPayment
from .serializers import CustomerSerializer, SaleSerializer, CreditSerializer


class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer


class SaleViewSet(viewsets.ModelViewSet):
    queryset = Sale.objects.all().order_by("-date")
    serializer_class = SaleSerializer


class CreditViewSet(viewsets.ModelViewSet):
    queryset = Credit.objects.all()
    serializer_class = CreditSerializer

    @action(detail=True, methods=["post"])
    def pay(self, request, pk=None):
        """
        Custom endpoint: POST /api/credits/{id}/pay/
        {
            "amount": 500
        }
        """
        credit = get_object_or_404(Credit, pk=pk)
        try:
            amount = Decimal(str(request.data.get("amount", "0")))
        except Exception:
            return Response({"error": "Invalid amount"}, status=400)

        if amount <= 0:
            return Response({"error": "Payment must be positive"}, status=400)

        if amount > credit.balance:
            return Response({"error": f"Cannot pay more than balance ({credit.balance})"}, status=400)

        # Record payment
        CreditPayment.objects.create(credit=credit, amount=amount)

        # Update credit record
        credit.update_payment(amount)

        return Response({
            "message": "Payment recorded",
            "credit_id": credit.id,
            "amount_paid": str(credit.amount_paid),
            "balance": str(credit.balance),
            "cleared": credit.cleared,
        })
