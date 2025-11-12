from ninja.security import HttpBearer
from ninja_jwt.authentication import JWTAuth

# This class tells Ninja how to handle the "Bearer <token>" header
# It uses the JWTAuth you already have configured to validate the token.
class GlobalAuth(HttpBearer):
    def authenticate(self, request, token):
        # This is a bridge to use ninja_jwt's authentication
        jwt_auth = JWTAuth()
        try:
            # Validate the token and get the user
            user = jwt_auth.authenticate(request, token)
            if user:
                return user
        except Exception:
            return None