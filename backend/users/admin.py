from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (
        ("Jobbie profile", {
            "fields": ("role", "phone", "area", "bio", "latitude", "longitude", "is_verified"),
        }),
    )
    list_display = ("username", "email", "role", "is_verified")
    list_filter = ("role", "is_verified")