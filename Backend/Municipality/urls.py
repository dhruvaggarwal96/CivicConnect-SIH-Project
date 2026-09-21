from django.urls import path

from . import views

urlpatterns = [
    path("auth/login/", views.municipal_login, name="municipal-login"),
    path("me/", views.municipal_me, name="municipal-me"),
    path("dashboard/", views.dashboard, name="municipal-dashboard"),
    path("staff/", views.staff_list, name="municipal-staff-list"),
    path("problems/", views.problem_list, name="municipal-problem-list"),
    path("problems/<int:problem_id>/", views.problem_detail, name="municipal-problem-detail"),
    path("map/markers/", views.map_markers, name="municipal-map-markers"),
]
