# backend-app/api/routers/quotes.py

from ninja import Router
from typing import List
from django.shortcuts import get_object_or_404
from ..models import Quote
from ..schemas.quotes import QuoteSchema, QuoteCreateSchema, QuoteUpdateSchema
from ..security import GlobalAuth

# --- NEW: Import required modules for sending email ---
from django.core.mail import send_mail
from django.conf import settings
from django.contrib.auth.models import User

quotes_router = Router(tags=["Quotes"])

@quotes_router.post("/", response=QuoteSchema, auth=None, summary="Submit a new quote request from the public form")
def create_quote(request, payload: QuoteCreateSchema):
    """
    Handles the creation of a new quote and sends an email notification to admins.
    """
    # Create the quote object in the database
    quote = Quote.objects.create(**payload.dict())

    # --- NEW LOGIC: Send email notification to all admins ---
    try:
        admin_emails = list(User.objects.filter(is_superuser=True, email__isnull=False).values_list('email', flat=True))

        if admin_emails:
            subject = f"New Quote Request Received: {quote.project_type}"
            message_body = f"""
            A new quote request has been submitted via the website.

            Customer Information:
            - Name: {quote.full_name}
            - Email: {quote.email}
            - Phone: {quote.phone_number}

            Project Details:
            - Service Required: {quote.project_type}
            - Description: {quote.project_description}
            - Location: {quote.site_location}

            You can view and manage this quote in the admin dashboard.
            """

            send_mail(
                subject,
                message_body,
                settings.EMAIL_HOST_USER,  # Sender's email from settings
                admin_emails,             # List of admin recipients
                fail_silently=False,
            )
    except Exception as e:
        # If the email fails, the quote is still created.
        # The error is printed to the server console for debugging.
        print(f"Failed to send quote notification email. Error: {e}")
    # --- END OF NEW LOGIC ---

    return quote

@quotes_router.get("/", response=List[QuoteSchema], auth=GlobalAuth(), summary="Get all quote submissions for the admin dashboard")
def list_quotes(request):
    """
    Provides a list of all submitted quotes, ordered by the most recent.
    This is for the 'Maintain Quotes' admin page.
    """
    quotes = Quote.objects.all().order_by('-submission_date')
    return quotes

@quotes_router.patch("/{quote_id}", response=QuoteSchema, auth=GlobalAuth(), summary="Update a quote's status")
def update_quote_status(request, quote_id: int, payload: QuoteUpdateSchema):
    """
    Allows an admin to update the status of a quote (e.g., to 'approved' or 'declined').
    """
    quote = get_object_or_404(Quote, id=quote_id)
    quote.status = payload.status
    quote.save()
    return quote