from django.urls import path

from . import views

urlpatterns = [
    path("me/", views.my_profile, name="my-profile"),
    path("me/photo/", views.update_profile_photo, name="update-profile-photo"),
    path("me/posts/", views.my_posts, name="my-posts"),
    path("users/<int:citizen_id>/", views.citizen_profile, name="citizen-profile"),
]
