from django.urls import path

from . import views

urlpatterns = [
    path("auth/login/", views.municipal_login, name="municipal-login"),
    path("me/", views.municipal_me, name="municipal-me"),
    path("dashboard/", views.dashboard, name="municipal-dashboard"),
    path("model-reports/ingest/", views.ingest_model_report, name="municipal-model-report-ingest"),
    path("model-reports/", views.model_report_list, name="municipal-model-report-list"),
    path("model-reports/<str:route_number>/", views.model_report_detail, name="municipal-model-report-detail"),
    path("staff/", views.staff_list, name="municipal-staff-list"),
    path("problems/", views.problem_list, name="municipal-problem-list"),
    path("problems/<int:problem_id>/", views.problem_detail, name="municipal-problem-detail"),
    path("map/markers/", views.map_markers, name="municipal-map-markers"),
]
