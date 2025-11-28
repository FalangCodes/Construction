from django.dispatch import Signal, receiver
from django.db import transaction
from .models import Project
from decimal import Decimal
from django.db.models.signals import post_save
from django.core.mail import send_mail
from django.conf import settings
from django.contrib.auth.models import User
from .models import DieselRequest, MaintenanceRequest, LoggedFault

# --- HELPER FUNCTION to get admin emails ---
def get_admin_emails():
    """Returns a list of email addresses for all staff users."""
    return list(User.objects.filter(is_staff=True).values_list('email', flat=True))

expense_approved = Signal()

# --- 1. NOTIFICATIONS FOR NEW REQUESTS (Site Manager -> Admins) ---
@receiver(expense_approved)
def update_project_spending(sender, **kwargs):
    """
    Catches the expense_approved signal and updates the
    project's total_spending.
    """
    # Note: Ensure the sender passes 'project_name' or 'pk' correctly.
    # Assuming 'project_name' is passed here based on your other changes.
    project_name_arg = kwargs.get('project_name') 
    amount = kwargs.get('amount')

    if project_name_arg is None or amount is None:
        return

    try:
        with transaction.atomic():
            # Lock the project row to prevent race conditions
            # FIX: Changed filter from project_id to project_name
            project = Project.objects.select_for_update().get(project_name=project_name_arg)
            
            # Ensure the amount is a Decimal for accurate financial calculations
            project.total_spending += Decimal(amount)
            project.save()

    except Project.DoesNotExist:
        print(f"Error: Project '{project_name_arg}' not found.")
    except Exception as e:
        print(f"An error occurred while updating project spending: {e}")

@receiver(post_save, sender=DieselRequest)
def notify_admins_on_new_diesel_request(sender, instance, created, **kwargs):
    if created:
        subject = f"New Diesel Request Submitted for Project: {instance.project.project_name}"
        message = (
            "Dear Admin,\n\n"
            f"A new diesel request has been submitted by {instance.manager.first_name} {instance.manager.last_name}.\n\n"
            f"Project: {instance.project.project_name}\n"
            f"Vehicle: {instance.vehicle}\n"
            f"Quantity: {instance.quantity} Liters\n\n"
            "Please log in to the admin dashboard to review and approve the request."
            "\n\nBest Regards,\nConstruction App Team"
        )
        
        # --- FIX START: Wrap in try-except ---
        try:
            admin_emails = get_admin_emails()
            if admin_emails:
                send_mail(
                    subject,
                    message,
                    settings.EMAIL_HOST_USER,
                    admin_emails,
                    fail_silently=False,
                )
        except Exception as e:
            # This prints the error to your terminal but DOES NOT crash the app
            print(f"⚠️ Failed to send email notification: {e}")
        # --- FIX END ---

@receiver(post_save, sender=MaintenanceRequest)
def notify_admins_on_new_maintenance_request(sender, instance, created, **kwargs):
    """
    Sends an email to all admins when a new Maintenance Request is created.
    """
    if created:
        # FIX: Changed instance.project.project_id to instance.project.project_name
        subject = f"New Maintenance Request Submitted for Project: {instance.project.project_name}"
        message = (
            f"A new maintenance request has been submitted by {instance.manager.first_name} {instance.manager.last_name}.\n\n"
            f"Project: {instance.project.project_name}\n" # FIX HERE
            f"Vehicle: {instance.vehicle}\n"
            f"Urgency: {instance.urgency_type}\n"
            f"Description: {instance.description}\n\n"
            "Please log in to the admin dashboard to review and approve the request."
        )
        admin_emails = get_admin_emails()
        if admin_emails:
            send_mail(subject, message, settings.EMAIL_HOST_USER, admin_emails)

@receiver(post_save, sender=LoggedFault)
def notify_admins_on_new_logged_fault(sender, instance, created, **kwargs):
    """
    Sends an email to all admins when a new Fault is logged.
    """
    if created:
        subject = f"New Fault Logged by: {instance.manager.first_name} {instance.manager.last_name}"
        message = (
            f"A new fault has been logged.\n\n"
            f"Logged By: {instance.manager.first_name} {instance.manager.last_name}\n"
            f"Fault Type: {instance.fault_type}\n"
            f"Location: {instance.site_location}\n"
            f"Description: {instance.description}\n\n"
            "Please log in to the admin dashboard for more details."
        )
        admin_emails = get_admin_emails()
        if admin_emails:
            send_mail(subject, message, settings.EMAIL_HOST_USER, admin_emails)