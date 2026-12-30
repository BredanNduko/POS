from django.contrib import admin
from django.urls import include, path

from .auth import LoginView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/login/', LoginView.as_view()),
    path('api/', include('inventory.api_urls')),
    path('api/', include('sales.api_urls')),
    path('api/', include('reports_api.api_urls')),
]
