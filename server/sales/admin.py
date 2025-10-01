from django.contrib import admin
from .models import Customer, Sale, SaleItem, Credit, CreditPayment

admin.site.register(Customer)
admin.site.register(Sale)
admin.site.register(SaleItem)
admin.site.register(Credit)
admin.site.register(CreditPayment)
