from ninja import Router
from django.core.mail import send_mail
from django.conf import settings
import random
from ..models import SecurityOTP
from ..security import GlobalAuth

security_router = Router(tags=["Security"], auth=GlobalAuth())

@security_router.post("/generate-otp")
def generate_otp(request):
    """Generates a 6-digit code and emails it to the user."""
    user = request.user
    
    # 1. Generate 6-digit code
    code = f"{random.randint(100000, 999999)}"
    
    # 2. Save to DB
    SecurityOTP.objects.create(user=user, code=code, action='payroll_approval')
    
    # 3. Send Email
    try:
        send_mail(
            "Your Payroll Approval Code",
            f"Hello {user.first_name},\n\nUse this code to authorize the payroll transaction:\n\n{code}\n\nThis code expires in 5 minutes.",
            settings.EMAIL_HOST_USER,
            [user.email],
            fail_silently=False,
        )
        return {"message": "OTP sent to your email."}
    except Exception as e:
        return 400, {"message": f"Failed to send email: {str(e)}"}