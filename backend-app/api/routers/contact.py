# backend-app/api/routers/contact.py

from ninja import Router, Schema
from django.core.mail import send_mail
from django.conf import settings
# --- NEW: Import the User model ---
from django.contrib.auth.models import User

# Define a schema to validate the incoming data from the form
class ContactSchema(Schema):
    name: str
    email: str
    phone: str
    message: str

contact_router = Router(tags=["Contact"])

@contact_router.post("/")
def send_contact_email(request, payload: ContactSchema):
    """
    Receives contact form data and sends it as an email to all admins.
    Does NOT save to the database.
    """
    try:
        # Format the email content
        subject = f"New Contact Form Inquiry from {payload.name}"
        message_body = f"""
        You have received a new message from your website's contact form:

        Name: {payload.name}
        Email: {payload.email}
        Phone Number: {payload.phone}

        Message:
        {payload.message}
        """

        # --- NEW LOGIC: Get all admin email addresses ---
        # This filters for users who are superusers and gets their email addresses.
        admin_emails = list(User.objects.filter(is_superuser=True).values_list('email', flat=True))

        # Ensure we have at least one admin email to send to
        if not admin_emails:
            print("Warning: No admin emails found to send contact form to.")
            # Optional: You could return an error here or send to a default fallback email
            return request.api.create_response(request, {"success": False, "message": "Could not send message, no admin recipients configured."}, status=500)

        send_mail(
            subject,
            message_body,
            settings.EMAIL_HOST_USER,  # The "from" email address
            admin_emails,             # --- MODIFIED: Use the dynamic list of admin emails ---
            fail_silently=False,
        )
        return {"success": True, "message": "Message sent successfully!"}
    except Exception as e:
        # Log the error for debugging
        print(f"Error sending email: {e}")
        return request.api.create_response(request, {"success": False, "message": "An error occurred while sending the message."}, status=500)