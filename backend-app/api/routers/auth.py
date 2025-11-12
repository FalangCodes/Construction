# backend-app/api/routers/auth.py
from ninja_extra import api_controller, route
from ninja_jwt.controller import NinjaJWTDefaultController
from django.http import JsonResponse

@api_controller("/auth")
class AuthController(NinjaJWTDefaultController):
    set_cookie = True 
    @route.post("/token/pair")
    def create_token(self, request, data):
        response = super().create_token(request, data)

        if response.status_code != 200:
            return response  # Login failed, just return error

        tokens = response.data
        access = tokens["access"]
        refresh = tokens["refresh"]

        res = JsonResponse({"message": "Login successful"})
        res.set_cookie("access", access, httponly=True, samesite="Lax")
        res.set_cookie("refresh", refresh, httponly=True, samesite="Lax")
        return res
