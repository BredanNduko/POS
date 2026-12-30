from datetime import timedelta
from decimal import Decimal

from django.db.models import Count, F, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.response import Response

from inventory.models import Item
from sales.models import Credit, Customer, Sale


@api_view(['GET'])
def summary(request):
    """Today's numbers and the last seven days, in the shop's own time zone."""
    today = timezone.localdate()
    week = [today - timedelta(days=back) for back in range(6, -1, -1)]
    by_day = {
        row['day']: row
        for row in Sale.objects.filter(date__date__gte=week[0])
        .annotate(day=TruncDate('date'))
        .values('day')
        .annotate(total=Sum('total'), profit=Sum('total_profit'), sales=Count('id'))
    }
    zero = {'total': Decimal(0), 'profit': Decimal(0), 'sales': 0}
    days = [{**zero, **by_day.get(day, {}), 'day': str(day)} for day in week]
    owed = Credit.objects.filter(cleared=False).aggregate(sum=Sum(F('amount_owed') - F('amount_paid')))['sum']
    return Response({
        'today': days[-1],
        'days': days,
        'credit_outstanding': owed or 0,
        'items': Item.objects.count(),
        'low_stock': Item.objects.filter(quantity__lte=F('low_stock_level')).count(),
        'customers': Customer.objects.count(),
    })
