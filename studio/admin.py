"""Django admin configuration for Keyboard Studio."""

from django.contrib import admin

from .models import Build, Score


@admin.register(Build)
class BuildAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "theme", "switch_type", "created_at")
    search_fields = ("name", "slug")
    list_filter = ("theme", "switch_type")


@admin.register(Score)
class ScoreAdmin(admin.ModelAdmin):
    list_display = ("id", "build", "wpm", "accuracy", "created_at")
    list_filter = ("created_at",)
