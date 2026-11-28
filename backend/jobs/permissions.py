from rest_framework import permissions


class IsProvider(permissions.BasePermission):
    message = "Only providers can do this."

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == "provider"

class IsWorker(permissions.BasePermission):
    message = "Only workers can do this."

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == "worker"

class IsJobOwnerOrReadOnly(permissions.BasePermission):
    message = "You can only change your own jobs."

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.provider == request.user
    
class IsVerified(permissions.BasePermission):
    message = "Your profile must be verified before you can do this."

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_verified