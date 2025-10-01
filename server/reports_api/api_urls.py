from django.urls import path
from .views import daily_report

urlpatterns = [
    path('reports/daily/', daily_report),
]
