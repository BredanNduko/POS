from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('inventory.api_urls')),
    path('api/', include('sales.api_urls')), 
        path('api/', include('reports_api.api_urls')),

]
