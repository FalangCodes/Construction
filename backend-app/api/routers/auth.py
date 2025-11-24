# backend-app/api/routers/auth.py
from ninja_extra import api_controller, route
from ninja_jwt.controller import NinjaJWTDefaultController
from django.http import JsonResponse
from ninja.errors import HttpError
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser

# Import the correct schema
from ninja_jwt.schema import TokenObtainPairInputSchema 

User = get_user_model() 

# --- Controller for NON-ADMIN users (app-user) ---
@api_controller("/auth")
class AuthController(NinjaJWTDefaultController):
    set_cookie = True 
    
    @route.post("/token/pair")
    def obtain_token(self, request, data: TokenObtainPairInputSchema):
        
        response = super().obtain_token(data)
        
        user = data._user 
        
        if not user or isinstance(user, AnonymousUser):
             raise HttpError(401, "Invalid username or password.")
        
        if user.is_staff or user.is_superuser:
            res = JsonResponse({"detail": "Admins must use the admin login portal. Access denied."}, status=403)
            res.delete_cookie("authToken")
            res.delete_cookie("refresh")
            return res

        # --- FIX 1: Access tokens as attributes ---
        access = response.access
        refresh = response.refresh
        # --- END FIX ---

        res = JsonResponse({"message": "Login successful"})
        res.set_cookie("authToken", str(access), httponly=True, samesite="Lax")
        res.set_cookie("refresh", str(refresh), httponly=True, samesite="Lax")
        return res

# --- Admin-Only Controller (app-admin) ---
@api_controller("/auth-admin")
class AdminAuthController(NinjaJWTDefaultController):
    set_cookie = True 

    @route.post("/token/pair")
    def obtain_token(self, request, data: TokenObtainPairInputSchema):
        
        try:
            user = User.objects.get(username=data.username) 
            if not user.is_staff:
                raise HttpError(403, "You do not have permission to access this portal.")
        except User.DoesNotExist:
            raise HttpError(401, "Invalid username or password.")

        response = super().obtain_token(data)

        # --- FIX 2: Access tokens as attributes ---
        access = response.access
        refresh = response.refresh
        # --- END FIX ---

        res = JsonResponse({"message": "Login successful"})
        res.set_cookie("adminAuthToken", str(access), httponly=True, samesite="Lax")
        res.set_cookie("refresh", str(refresh), httponly=True, samesite="Lax")
        return res