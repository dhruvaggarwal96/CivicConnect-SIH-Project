from django.urls import path

from . import views

urlpatterns = [
    path("users/", views.user_leaderboard, name="user-leaderboard"),
    path("areas/", views.area_leaderboard, name="area-leaderboard"),
    path("cities/", views.area_leaderboard, name="city-leaderboard"),
    path("problems/", views.problem_leaderboard, name="problem-leaderboard"),
]
