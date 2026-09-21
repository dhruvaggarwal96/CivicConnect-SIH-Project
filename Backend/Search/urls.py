from django.urls import path

from . import views

urlpatterns = [
    path("locations/", views.location_suggestions, name="location-suggestions"),
    path("problems/", views.place_problems, name="place-problems"),
]
