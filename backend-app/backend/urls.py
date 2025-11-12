# backend-app/backend/urls.py
from django.contrib import admin
from django.urls import path
from api.api import api

urlpatterns = [
    path('admin/', admin.site.urls),
    # The main entry point for your API
    path('api/', api.urls), 
]