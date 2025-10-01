from django.utils import timezone
from django.db.models import Sum
from rest_framework.decorators import api_view
from rest_framework.response import Response
from sales.models import Sale
from inventory.models import Item
from datetime import datetime

@api_view(['GET'])
def daily_report(request):
    today = timezone.localtime(timezone.now()).date()
    start = datetime.combine(today, datetime.min.time())
    end = datetime.combine(today, datetime.max.time())
    sales = Sale.objects.filter(date__range=(start, end))
    total_sales = sales.aggregate(total=Sum('total'))['total'] or 0
    total_profit = sales.aggregate(total_p=Sum('total_profit'))['total_p'] or 0
    items = Item.objects.all().values('id','name','quantity','price','low_stock_level')
    return Response({
        'date': str(today),
        'total_sales': float(total_sales),
        'total_profit': float(total_profit),
        'inventory': list(items)
    })
