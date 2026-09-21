from django.urls import path

from . import views

urlpatterns = [
    path("nearby/", views.nearby_problems, name="nearby-problems"),
    path("", views.create_problem, name="create-problem"),
    path("<int:problem_id>/upvote/", views.upvote_problem, name="upvote-problem"),
    path("<int:problem_id>/", views.problem_detail, name="problem-detail"),
]
