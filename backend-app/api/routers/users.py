from ninja import Router
from typing import List
from ..security import GlobalAuth
from django.contrib.auth.models import User
# --- UPDATE IMPORTS ---
from ..schemas.users import UserProfileSchema # Import our new schema

# Make sure your router is secured
users_router = Router(tags=["Users"], auth=GlobalAuth())

# --- ADD THIS NEW ENDPOINT ---
@users_router.get("/me/", response=UserProfileSchema)
def get_current_user(request):
    """
    Returns the profile information for the currently authenticated user.
    """
    # request.user is automatically populated by GlobalAuth
    return request.user

# Your existing user endpoints remain untouched below...