from django.urls import path

from . import views

urlpatterns = [
    path("feed/", views.local_feed, name="local-feed"),
]
