from ninja import Router
from ninja.security import HttpBearer
from ..models import SiteManager
from ..schemas.users import ProfileSchema, ChangePasswordSchema
from django.contrib.auth import logout 
from django.contrib.auth.password_validation import validate_password 
from django.core.exceptions import ValidationError
from ..security import GlobalAuth
from django.shortcuts import get_object_or_404

profile_router = Router(tags=["Profile"], auth=GlobalAuth())

@profile_router.get("/me", response=ProfileSchema)
def get_my_profile(request):
    """
    Returns the profile data for the currently authenticated user,
    handling both Site Managers and other user types (like superusers).
    """
    user = request.user

    try:
        site_manager = SiteManager.objects.get(user=user)
        
        return {
            "manager_id": site_manager.manager_id,
            "manager_name": site_manager.manager_name,
            "manager_surname": site_manager.manager_surname,
            "email": user.email,
            "date_joined": user.date_joined,
            "role": "Administrator" if user.is_superuser else "Site Manager"
        }

    except SiteManager.DoesNotExist:
        return {
            "manager_id": f"admin-{user.id}",
            "manager_name": user.first_name or "Admin",
            "manager_surname": user.last_name or "User",
            "email": user.email,
            "date_joined": user.date_joined,
            "role": "Administrator" if user.is_superuser else "User" # Default role
        }

@profile_router.post("/change-password", response={200: dict, 400: dict})
def change_password(request, payload: ChangePasswordSchema):
    user = request.user

    if not user.check_password(payload.current_password):
        return 400, {"message": "Your current password is not correct."}

    try:
        validate_password(payload.new_password, user=user)
    except ValidationError as e:
        return 400, {"message": list(e.messages)[0]} 

    user.set_password(payload.new_password)
    user.save()

    logout(request)

    return 200, {"message": "Password updated successfully. Please log in again."}