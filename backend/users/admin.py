from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (
        ("Jobbie profile", {
            "fields": (
                "role", "phone", "area", "bio", "latitude", "longitude",
                "is_verified", "verification_note", "verification_requested_at",
                "terms_accepted_at",
            ),
        }),
    )
    readonly_fields = ("verification_requested_at", "terms_accepted_at")
    list_display = ("username", "email", "role", "is_verified", "verification_requested_at")
    list_filter = ("role", "is_verified")
    actions = ["verify_selected"]

    @admin.action(description="Mark selected users as verified")
    def verify_selected(self, request, queryset):
        updated = queryset.update(is_verified=True)
        self.message_user(request, f"{updated} user(s) marked as verified.")