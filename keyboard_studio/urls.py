"""Root URL configuration for Keyboard Studio."""

from django.contrib import admin
from django.urls import path

from studio import views

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", views.home, name="home"),
    path("b/<slug:slug>", views.view_build, name="view_build"),
    path("api/builds", views.api_builds, name="api_builds"),
    path("api/scores", views.api_scores, name="api_scores"),
    path("api/<path:unused>", views.api_not_found),
]

handler404 = "studio.views.custom_404"
handler500 = "studio.views.custom_500"
