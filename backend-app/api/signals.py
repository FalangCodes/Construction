from django.dispatch import Signal, receiver
from django.db import transaction
from .models import Project
from decimal import Decimal
from django.db.models.signals import post_save
from django.dispatch import receiver, Signal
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
    project_id = kwargs.get('project_id')
    amount = kwargs.get('amount')

    if project_id is None or amount is None:
        # Avoid errors if the signal is sent without the required data
        return

    try:
        with transaction.atomic():
            # Lock the project row to prevent race conditions
            project = Project.objects.select_for_update().get(project_id=project_id)
            
            # Ensure the amount is a Decimal for accurate financial calculations
            project.total_spending += Decimal(amount)
            project.save()

    except Project.DoesNotExist:
        # Handle cases where the project might not exist
        print(f"Error: Project with ID {project_id} not found.")
    except Exception as e:
        # Log any other unexpected errors
        print(f"An error occurred while updating project spending: {e}")

@receiver(post_save, sender=DieselRequest)
def notify_admins_on_new_diesel_request(sender, instance, created, **kwargs):
    """
    Sends an email to all admins when a new Diesel Request is created.
    """
    if created:
        subject = f"New Diesel Request Submitted for Project: {instance.project.project_id}"
        message = (
            f"A new diesel request has been submitted by {instance.manager.first_name} {instance.manager.last_name}.\n\n"
            f"Project: {instance.project.project_id}\n"
            f"Vehicle: {instance.vehicle}\n"
            f"Quantity: {instance.quantity} Liters\n\n"
            "Please log in to the admin dashboard to review and approve the request."
        )
        admin_emails = get_admin_emails()
        if admin_emails:
            send_mail(
                subject,
                message,
                settings.EMAIL_HOST_USER,
                admin_emails,
                fail_silently=False,
            )

@receiver(post_save, sender=MaintenanceRequest)
def notify_admins_on_new_maintenance_request(sender, instance, created, **kwargs):
    """
    Sends an email to all admins when a new Maintenance Request is created.
    """
    if created:
        subject = f"New Maintenance Request Submitted for Project: {instance.project.project_id}"
        message = (
            f"A new maintenance request has been submitted by {instance.manager.first_name} {instance.manager.last_name}.\n\n"
            f"Project: {instance.project.project_id}\n"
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


# --- 2. NOTIFICATIONS FOR STATUS UPDATES (Admin -> Site Manager) ---

