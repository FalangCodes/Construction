# backend-app/api/models.py
from decimal import Decimal
from django.db import models
from django.contrib.auth.models import User
from django.core.mail import send_mail
from django.conf import settings
from datetime import date
from django.utils import timezone
# Keep signals for notifications if needed, but primary logic is in save()
# from .signals import expense_approved

# Helper function (still useful for notifications)
def get_admin_emails():
    """A helper function to get all admin emails."""
    # Change: Use .exclude(email='') instead of email__ne=''
    return list(User.objects.filter(is_staff=True, email__isnull=False).exclude(email='').values_list('email', flat=True))

# === CLIENT & PROJECT MODELS ===

class Client(models.Model):
    """Represents a client company or individual."""
    company_name = models.CharField(max_length=255, unique=True)
    contact_person_name = models.CharField(max_length=255)
    contact_email = models.EmailField(unique=True)
    contact_phone = models.CharField(max_length=20)
    address = models.TextField(blank=True)
    # Optional link to a User account for future 'Client Portal' functionality
    user_account = models.OneToOneField(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='client_profile')

    def __str__(self):
        return self.company_name

class Quote(models.Model):
    """Represents an initial quote request from a potential client."""
    # Fields from your provided model
    full_name = models.CharField(max_length=255)
    email = models.EmailField()
    phone_number = models.CharField(max_length=20, blank=True)
    project_type = models.CharField(max_length=100) # Consider making this choices later
    project_description = models.TextField()
    site_location = models.CharField(max_length=255, blank=True)
    status = models.CharField(max_length=20, default='pending') # E.g., pending, approved, declined
    submission_date = models.DateTimeField(auto_now_add=True)
    # NEW: Link to the Client model if the quote is from an existing client
    client = models.ForeignKey(Client, on_delete=models.SET_NULL, null=True, blank=True, related_name='quotes')

    def __str__(self):
        return f"Quote {self.id}: {self.submission_date.date()} - {self.full_name}"

class Project(models.Model):
    """Represents a construction project."""
    project_name = models.CharField(max_length=200, unique=True, db_index=True)
    client = models.ForeignKey(Client, on_delete=models.SET_NULL, null=True, blank=True, related_name='projects')
    initiation_date = models.DateField(default=date.today) # Changed from DateTimeField auto_now_add
    end_date = models.DateField(null=True, blank=True)
    location = models.CharField(max_length=255)
    budget = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    total_spending = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    description = models.TextField(blank=True) # Added description field

    def __str__(self):
        return self.project_name

class Workflow(models.Model):
    """Represents a specific phase or task within a project."""
    STATUS_CHOICES = [('not_started', 'Not Started'), ('in_progress', 'In Progress'), ('completed', 'Completed'), ('delayed', 'Delayed'), ('on_hold', 'On Hold')]
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='workflows')
    workflow_name = models.CharField(max_length=100)
    workflow_budget = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    total_spending = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='not_started')
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)

    def __str__(self):
        return f"{self.project.project_name} - {self.workflow_name}"

# === USER & ASSET MODELS ===

class SiteManager(models.Model):
    """Links a User account to a site manager profile and optionally a project."""
    user = models.OneToOneField(User, on_delete=models.CASCADE, primary_key=True)
    project = models.ForeignKey(Project, on_delete=models.SET_NULL, null=True, blank=True, related_name='site_managers')
    manager_id = models.CharField(max_length=255, unique=True) # Ensure this is unique
    manager_name = models.CharField(max_length=255)
    manager_surname = models.CharField(max_length=255)
    manager_email = models.EmailField(max_length=255, unique=True)

    def __str__(self):
        return f"{self.manager_name} {self.manager_surname} ({self.user.username})"

class VehicleEquipmentType(models.Model):
    """Categories for vehicles/equipment (e.g., Truck, Excavator)."""
    name = models.CharField(max_length=50, unique=True) # Changed 'type' to 'name'

    def __str__(self):
        return self.name

class VehicleEquipmentList(models.Model):
    """Represents a specific vehicle or piece of equipment."""
    vehicle_equipment_id = models.CharField(primary_key=True, max_length=30)
    vehicle_equipment_type = models.ForeignKey(VehicleEquipmentType, on_delete=models.PROTECT)
    assigned_project = models.ForeignKey(Project, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_equipment')
    
    # Asset Management Fields
    make = models.CharField(max_length=100, blank=True)
    model = models.CharField(max_length=100, blank=True)
    year = models.PositiveIntegerField(null=True, blank=True)
    purchase_date = models.DateField(null=True, blank=True)
    initial_cost = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    last_service_date = models.DateField(null=True, blank=True)
    next_service_due_date = models.DateField(null=True, blank=True)
    is_operational = models.BooleanField(default=True)
    notes = models.TextField(blank=True)

    # --- NEW FLEET MANAGEMENT FIELDS ---
    METER_CHOICES = [('km', 'Kilometers'), ('hrs', 'Hours')]
    
    tank_capacity = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, help_text="Total fuel capacity in Litres")
    meter_type = models.CharField(max_length=10, choices=METER_CHOICES, default='km')
    current_meter_reading = models.DecimalField(max_digits=15, decimal_places=1, default=Decimal('0.0'), help_text="Latest Odometer or Hour Meter reading")
    # -----------------------------------

    def __str__(self):
        type_name = self.vehicle_equipment_type.name if self.vehicle_equipment_type else "Unknown Type"
        return f"{type_name} - {self.vehicle_equipment_id}"

# === REQUEST, REPORT, & HISTORY MODELS ===

class DieselPrice(models.Model):
    price_per_litre = models.DecimalField(max_digits=6, decimal_places=2)
    effective_date = models.DateField() # Ensure only one price per date

    class Meta: ordering = ['-effective_date']
    def __str__(self): return f"{self.effective_date} - R{self.price_per_litre}"

class DieselRequest(models.Model):
    """Represents a request for diesel fuel."""
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('completed', 'Completed') # New Status
    ]

    vehicle = models.ForeignKey(VehicleEquipmentList, on_delete=models.CASCADE)
    project = models.ForeignKey(Project, on_delete=models.CASCADE)
    manager = models.ForeignKey(User, on_delete=models.CASCADE)
    workflow = models.ForeignKey(Workflow, on_delete=models.SET_NULL, null=True, blank=True)
    date_requested = models.DateTimeField(default=timezone.now)
    
    # This is the ESTIMATED quantity requested
    quantity = models.DecimalField(max_digits=10, decimal_places=2) 
    
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    # --- NEW FIELDS FOR CONFIRMATION ---
    actual_quantity = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    filled_at_odometer = models.DecimalField(max_digits=15, decimal_places=1, null=True, blank=True) # Reads 12345.6
    is_full_tank = models.BooleanField(default=False)
    # -----------------------------------

    price_per_litre_at_approval = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    total_cost_at_approval = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    proof_of_fill = models.FileField(upload_to='diesel_receipts/', null=True, blank=True)

    __original_status = None
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.__original_status = self.status

    def get_current_total_cost(self):
        latest_price = DieselPrice.objects.order_by('-effective_date').first()
        price_per_litre = latest_price.price_per_litre if latest_price else Decimal('0.00')
        return self.quantity * price_per_litre

    def save(self, *args, **kwargs):
        is_approved_now = self.status == 'approved' and self.__original_status != 'approved'
        is_completed_now = self.status == 'completed' and self.__original_status != 'completed'
        is_rejected_now = self.status == 'rejected' and self.__original_status != 'rejected'

        # --- LOGIC MOVED: APPROVAL JUST LOCKS PRICE NOW ---
        if is_approved_now:
            # We just lock the price for reference, but we DO NOT charge the project yet.
            latest_price_obj = DieselPrice.objects.order_by("-effective_date").first()
            price_per_litre = latest_price_obj.price_per_litre if latest_price_obj else Decimal('0.00')
            self.price_per_litre_at_approval = price_per_litre
            # We don't set total_cost yet because quantity might change

        # --- NEW LOGIC: COMPLETION TRIGGERS FINANCE ---
        if is_completed_now:
            # 1. Determine final quantity (fallback to estimate if actual is somehow missing)
            final_quantity = self.actual_quantity if self.actual_quantity else self.quantity
            
            # 2. Use the locked price (or current if not locked)
            price_per_litre = self.price_per_litre_at_approval
            if not price_per_litre:
                 latest_price_obj = DieselPrice.objects.order_by("-effective_date").first()
                 price_per_litre = latest_price_obj.price_per_litre if latest_price_obj else Decimal('0.00')
            
            total_cost = final_quantity * price_per_litre
            self.total_cost_at_approval = total_cost # Update final cost
            
            # 3. Create Finance Record
            FinanceRecord.objects.create(
                project=self.project, 
                workflow=self.workflow, 
                vehicle=self.vehicle,
                quantity=final_quantity, 
                category='diesel', 
                amount=total_cost, 
                notes=f'Diesel Refill: {final_quantity}L (Req: {self.quantity}L) for {self.vehicle}',
                date=date.today()
            )
            
            # 4. Update Project/Workflow spending
            admin_emails = get_admin_emails()
            
            if self.workflow:
                wf = self.workflow
                new_wf_spending = wf.total_spending + total_cost
                if wf.total_spending < wf.workflow_budget and new_wf_spending > wf.workflow_budget:
                    subject = f"Workflow Budget Alert: '{wf.workflow_name}'"
                    message = f"Workflow '{wf.workflow_name}' on project '{self.project.project_name}' exceeded budget. New spending: R{new_wf_spending}."
                    if admin_emails: send_mail(subject, message, settings.EMAIL_HOST_USER, admin_emails)
                wf.total_spending = new_wf_spending
                wf.save(update_fields=['total_spending'])

            proj = self.project
            new_proj_spending = proj.total_spending + total_cost
            if proj.total_spending < proj.budget and new_proj_spending > proj.budget:
                subject = f"Project Budget Alert: '{proj.project_name}'"
                message = f"Project '{proj.project_name}' exceeded budget R{proj.budget}. New spending: R{new_proj_spending}."
                if admin_emails: send_mail(subject, message, settings.EMAIL_HOST_USER, admin_emails)
            proj.total_spending = new_proj_spending
            proj.save(update_fields=['total_spending'])
            
            # 5. Update Vehicle Odometer (Crucial for Efficiency Calc)
            if self.filled_at_odometer:
                 # Note: We might want a check here to ensure we don't accidentally lower the odometer
                 # if someone enters a wrong number. For now, we trust the input.
                 self.vehicle.current_meter_reading = self.filled_at_odometer
                 self.vehicle.save(update_fields=['current_meter_reading'])

        super(DieselRequest, self).save(*args, **kwargs)

        # Notify manager of Approval/Rejection (unchanged)
        if (is_approved_now or is_rejected_now) and self.manager.email:
            status_text = self.status.upper()
            subject_manager = f"Update on Your Diesel Request for {self.project.project_name}"
            message_manager = f"Hello {self.manager.first_name},\n\nYour diesel request for {self.quantity}L for vehicle {self.vehicle} has been {status_text}."
            if is_approved_now:
                 message_manager += "\n\nPlease proceed to refuel and confirm the actual litres filled in the system."
            send_mail(subject_manager, message_manager, settings.EMAIL_HOST_USER, [self.manager.email])

        self.__original_status = self.status

# backend-app/api/models.py

# ... (Keep existing imports and other models)

class MaintenanceRequest(models.Model):
    """Represents a request for vehicle or equipment maintenance."""
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('completed', 'Completed') # New Status
    ]

    manager = models.ForeignKey(User, on_delete=models.CASCADE)
    vehicle = models.ForeignKey(VehicleEquipmentList, on_delete=models.CASCADE)
    project = models.ForeignKey(Project, on_delete=models.CASCADE)
    workflow = models.ForeignKey(Workflow, on_delete=models.SET_NULL, null=True, blank=True)
    site_location = models.CharField(max_length=255, blank=True)
    description = models.TextField()
    urgency_type = models.CharField(max_length=25)
    
    # --- NEW FIELD ---
    is_breakdown = models.BooleanField(default=False, help_text="If true, vehicle is marked non-operational immediately.")
    
    maintenance_date = models.DateTimeField(default=timezone.now)
    maintenance_status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    # This cost is the QUOTE amount (Estimate = Final)
    maintenance_cost = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    maintenance_type = models.CharField(max_length=50)

    # Optional: Upload the quote
    quote_file = models.FileField(upload_to='maintenance_quotes/', null=True, blank=True)

    __original_status = None
    def __init__(self, *args, **kwargs): 
        super().__init__(*args, **kwargs)
        self.__original_status = self.maintenance_status

    def save(self, *args, **kwargs):
        is_created = self.pk is None
        is_approved_now = self.maintenance_status == 'approved' and self.__original_status != 'approved'
        is_completed_now = self.maintenance_status == 'completed' and self.__original_status != 'completed'
        is_rejected_now = self.maintenance_status == 'rejected' and self.__original_status != 'rejected'

        # 1. HANDLE BREAKDOWNS ON CREATION
        # If this is a breakdown, immediately mark the vehicle as broken.
        if is_created and self.is_breakdown:
            self.vehicle.is_operational = False
            self.vehicle.save(update_fields=['is_operational'])

        # 2. APPROVAL (Notification Only)
        # We NO LONGER create finance records here.
        if is_approved_now:
             pass # Just waiting for the site manager to confirm completion

        # 3. COMPLETION (Triggers Finance Record)
        if is_completed_now:
            cost = self.maintenance_cost

            # Update Workflow Spending
            if self.workflow:
                wf = self.workflow
                new_wf_spending = wf.total_spending + cost
                if wf.total_spending < wf.workflow_budget and new_wf_spending > wf.workflow_budget:
                    # Trigger alert logic here if needed
                    pass
                wf.total_spending = new_wf_spending
                wf.save(update_fields=['total_spending'])

            # Update Project Spending
            proj = self.project
            new_proj_spending = proj.total_spending + cost
            if proj.total_spending < proj.budget and new_proj_spending > proj.budget:
                 # Trigger alert logic here if needed
                 pass
            proj.total_spending = new_proj_spending
            proj.save(update_fields=['total_spending'])

            # Create Finance Record
            FinanceRecord.objects.create(
                project=self.project, workflow=self.workflow, vehicle=self.vehicle,
                category='maintenance', amount=cost,
                notes=f'Maintenance Completed: {self.maintenance_type} for {self.vehicle}',
                date=date.today()
            )

            # Create Service Record
            ServiceRecord.objects.create(
                vehicle=self.vehicle, service_date=date.today(),
                description=f"{self.maintenance_type}: {self.description}", cost=cost,
                maintenance_request=self
            )
            
            # Update vehicle last service date
            self.vehicle.last_service_date = date.today()
            self.vehicle.save(update_fields=['last_service_date'])
            
            # NOTE: We do NOT automatically set is_operational=True here.
            # The Admin must do that explicitly to ensure quality control.

        super(MaintenanceRequest, self).save(*args, **kwargs)

        # Emails
        if (is_approved_now or is_rejected_now) and self.manager.email:
            status_text = self.maintenance_status.upper()
            subject_manager = f"Update on Your Maintenance Request for {self.project.project_name}"
            message_manager = f"Hello {self.manager.first_name},\n\nYour maintenance request for '{self.maintenance_type}' on {self.vehicle} has been {status_text}."
            send_mail(subject_manager, message_manager, settings.EMAIL_HOST_USER, [self.manager.email])

        self.__original_status = self.maintenance_status

class ServiceRecord(models.Model):
    """Tracks the maintenance history linked to a MaintenanceRequest."""
    vehicle = models.ForeignKey(VehicleEquipmentList, on_delete=models.CASCADE, related_name='service_history')
    service_date = models.DateField(default=date.today)
    description = models.TextField()
    cost = models.DecimalField(max_digits=10, decimal_places=2)
    # Use OneToOneField for a direct, unique link back to the request
    maintenance_request = models.OneToOneField(MaintenanceRequest, on_delete=models.CASCADE, related_name='service_record')

    def __str__(self):
        return f"Service for {self.vehicle} on {self.service_date}"

class LoggedFault(models.Model):
    """Represents a reported fault or issue on site."""
    project = models.ForeignKey(Project, on_delete=models.CASCADE) # Added project link
    manager = models.ForeignKey(User, on_delete=models.CASCADE)
    fault_type = models.CharField(max_length=50) # Increased length, consider choices
    description = models.TextField()
    site_location = models.CharField(max_length=255, blank=True)
    fault_date = models.DateTimeField(default=timezone.now) # Changed from auto_now_add
    urgency = models.CharField(max_length=50) # Consider choices
    status = models.CharField(max_length=20, default='reported') # E.g., reported, investigating, resolved

    def __str__(self):
        project_name_str = self.project.project_name if self.project else "No Project"
        return f"{self.fault_date.date()} - {self.fault_type} ({project_name_str})"


class DailyReport(models.Model):
    """Daily progress report submitted by a site manager."""
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='daily_reports')
    workflow = models.ForeignKey(Workflow, on_delete=models.CASCADE, related_name='daily_reports')
    manager = models.ForeignKey('Employee', on_delete=models.CASCADE, related_name='daily_reports') # Correct link
    report_date = models.DateField()
    diesel_requested = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('0.00')) # Provided default
    problems_encountered = models.TextField(blank=True)
    milestones = models.TextField(blank=True)
    is_completed = models.BooleanField(default=False) # For workflow completion trigger

    def __str__(self):
        return f"Daily Report: {self.project.project_name} - {self.report_date}"

class ProjectDocument(models.Model):
    """Stores documents related to a project."""
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='documents')
    title = models.CharField(max_length=255)
    file = models.FileField(upload_to='project_documents/') # Needs media storage configured
    uploaded_at = models.DateTimeField(auto_now_add=True)
    uploaded_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)

    def __str__(self):
        return f"{self.title} ({self.project.project_name})"

# === FINANCIAL MODELS ===

class FinanceRecord(models.Model):
    """Central record for all project-related financial transactions."""
    CATEGORY_CHOICES = [('diesel', 'Diesel'), ('maintenance', 'Maintenance'), ('supplier', 'Supplier Payment'), ('other', 'Other'),('income', 'Income / Client Payment'), ('labour', 'Labour / Wages')]
    project = models.ForeignKey(Project, on_delete=models.SET_NULL, null=True, blank=True, related_name='finance_records')    
    workflow = models.ForeignKey(Workflow, on_delete=models.SET_NULL, null=True, blank=True, related_name='finance_records')
    vehicle = models.ForeignKey(VehicleEquipmentList, on_delete=models.SET_NULL, null=True, blank=True)
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    quantity = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True) # E.g., Litres for diesel
    amount = models.DecimalField(max_digits=12, decimal_places=2) # Changed max_digits
    date = models.DateField(default=date.today)
    notes = models.TextField(blank=True)

    class Meta: ordering = ['-date']
    def __str__(self):
        project_id_str = self.project.project_name if self.project else "No Project"
        return f"{self.date} - {project_id_str} - {self.get_category_display()} - R{self.amount}"

class PayRun(models.Model):
    """
    Represents a finalized payroll cycle (e.g., Weekly or Monthly).
    """
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='pay_runs')
    start_date = models.DateField()
    end_date = models.DateField()
    
    # Snapshot of the totals at the moment of locking
    total_workers = models.IntegerField(default=0)
    total_payout = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    
    # Link to the Finance Record (The Cost Ledger)
    finance_record = models.OneToOneField(FinanceRecord, on_delete=models.SET_NULL, null=True, blank=True)
    
    # Audit Trail
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    # File Storage for the Bank CSV
    payment_file = models.FileField(upload_to='payroll_exports/', null=True, blank=True)

    def __str__(self):
        return f"PayRun: {self.project.project_name} ({self.start_date} to {self.end_date})"

class Supplier(models.Model):
    """Represents a supplier, vendor, or subcontractor (replaces Creditor)."""
    CATEGORY_CHOICES = [('materials', 'Materials Supplier'), ('subcontractor', 'Subcontractor'), ('equipment', 'Equipment Rental'), ('other', 'Other')]
    name = models.CharField(max_length=255, unique=True)
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES, default='materials')
    contact_person = models.CharField(max_length=255, blank=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=20, blank=True)
    bank_account_number = models.CharField(max_length=50, blank=True)
    bank_name = models.CharField(max_length=100, blank=True)
    address = models.TextField(blank=True) # Added address

    def __str__(self):
        return self.name

class PurchaseOrder(models.Model):
    """A formal request for goods or services before an invoice."""
    STATUS_CHOICES = [('pending', 'Pending'), ('approved', 'Approved'), ('rejected', 'Rejected'), ('completed', 'Completed')]
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='purchase_orders')
    workflow = models.ForeignKey(Workflow, on_delete=models.SET_NULL, null=True, blank=True, related_name='purchase_orders')
    supplier = models.ForeignKey(Supplier, on_delete=models.PROTECT) # Protect supplier from deletion if PO exists
    request_date = models.DateField(default=date.today)
    # total_amount will be calculated from line items
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    requested_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    notes = models.TextField(blank=True)
    delivery_note = models.FileField(upload_to='po_delivery_notes/', null=True, blank=True)
    @property
    def total_amount(self):
        # Ensure items exist before summing
        items = self.line_items.all()
        return sum(item.total_price for item in items) if items else Decimal('0.00')

    def __str__(self):
        supplier_name = self.supplier.name if self.supplier else "No Supplier"
        project_id_str = self.project.project_name if self.project else "No Project"
        return f"PO-{self.id} for {project_id_str} to {supplier_name}"

class POLineItem(models.Model):
    """An individual item within a Purchase Order."""
    purchase_order = models.ForeignKey(PurchaseOrder, on_delete=models.CASCADE, related_name='line_items')
    description = models.CharField(max_length=255)
    quantity = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('1.00')) # Allow decimal quantities
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)

    @property
    def total_price(self):
        return self.quantity * self.unit_price

# backend-app/api/models.py
# ... (keep all other models and imports) ...

class Invoice(models.Model):
    STATUS_CHOICES = [
        ('unpaid', 'Unpaid'),
        ('partial_payment', 'Partial Payment'),
        ('paid', 'Paid'),
        ('overdue', 'Overdue'),
        ('disputed', 'Disputed')
    ]
    supplier = models.ForeignKey(Supplier, on_delete=models.PROTECT, related_name='invoices')
    project = models.ForeignKey(Project, on_delete=models.SET_NULL, null=True, blank=True, related_name='invoices')
    invoice_number = models.CharField(max_length=100, unique=True)
    invoice_date = models.DateField()
    due_date = models.DateField()
    total_amount = models.DecimalField(max_digits=12, decimal_places=2)
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='unpaid')
    purchase_order = models.ForeignKey(PurchaseOrder, on_delete=models.SET_NULL, null=True, blank=True, related_name='invoices')
    invoice_file = models.FileField(upload_to='invoices/', blank=True, null=True)
    payment_date = models.DateField(null=True, blank=True) # Date of *last* payment

    # --- SIMPLIFIED SAVE METHOD ---
    def save(self, *args, **kwargs):
        # Automatically update status on any save (except if disputed)
        if self.status != 'disputed':
            if self.amount_paid >= self.total_amount:
                self.status = 'paid'
            elif self.amount_paid > 0:
                self.status = 'partial_payment'
            elif date.today() > self.due_date:
                self.status = 'overdue'
            else:
                self.status = 'unpaid'
        
        if self.status == 'disputed' and self.amount_paid >= 0:
            self.status = 'partial_payment' 
        
        # Prevent overpayment
        if self.amount_paid > self.total_amount:
            # On payment, this check is done in record_payment
            # This is a fallback for manual admin edits
            self.amount_paid = self.total_amount 

        super(Invoice, self).save(*args, **kwargs)

    # --- NEW METHOD TO HANDLE PAYMENTS ---
    def record_payment(self, payment_amount: Decimal, payment_date: date):
        """
        Records a new payment against the invoice.
        """
        if payment_amount <= 0:
            raise ValueError("Payment amount must be positive.")
            
        new_total_paid = self.amount_paid + payment_amount
        
        if new_total_paid > self.total_amount:
            # Calculate overpayment or just cap it
            payment_to_record = self.total_amount - self.amount_paid
            if payment_to_record <= 0:
                 raise ValueError("Invoice is already fully paid.")
            # Record only the amount needed to fully pay the invoice
            new_total_paid = self.total_amount
            payment_amount = payment_to_record
            
        # 1. Create the FinanceRecord for the *new* payment
        FinanceRecord.objects.create(
            project=self.project, 
            category='supplier',
            amount=payment_amount, # Record the actual payment amount
            notes=f'Payment for Invoice {self.invoice_number} from {self.supplier.name}',
            date=payment_date
        )
        
        # 2. Update the invoice's internal state
        self.amount_paid = new_total_paid
        self.payment_date = payment_date
        
        # 3. Save (which will trigger status recalculation)
        self.save()
        
        return self # Return self for chaining or response

    def __str__(self):
        supplier_name = self.supplier.name if self.supplier else "No Supplier"
        return f"Invoice {self.invoice_number} from {supplier_name}"


# === REPORTING MODELS ===

class MonthlyReport(models.Model):
    """Stores aggregated data for monthly reporting."""
    project = models.ForeignKey(Project, on_delete=models.CASCADE)
    report_month_year = models.DateField() # Store the first day of the month
    # Key monthly aggregates
    total_diesel_litres = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    total_diesel_cost = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00')) # Increased digits
    total_maintenance_cost = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00')) # Increased digits
    total_supplier_payments = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00')) # Added
    total_other_costs = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00')) # Added for 'other' FinanceRecords
    # Counts
    total_maintenance_requests = models.PositiveIntegerField(default=0)
    total_logged_faults = models.PositiveIntegerField(default=0)
    total_daily_reports = models.PositiveIntegerField(default=0)

    total_labour_cost = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    grand_total_spending = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    is_payroll_finalized = models.BooleanField(default=False)

    generated_report = models.FileField(upload_to='monthly_reports/', null=True, blank=True)
    generated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ('project', 'report_month_year') # Ensure only one report per project per month
        ordering = ['-report_month_year', 'project__project_name']

    def __str__(self):
        project_id_str = self.project.project_name if self.project else "No Project"
        return f"Monthly Report: {project_id_str} - {self.report_month_year.strftime('%B %Y')}"
    
class Worker(models.Model):
    """Represents a general laborer or temporary worker."""
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='workers')
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    id_number = models.CharField(max_length=20, blank=True) # Optional but good for records
    daily_rate = models.DecimalField(max_digits=10, decimal_places=2, help_text="Standard daily wage")
    hourly_rate = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True, help_text="Calculated from daily rate if needed")
    is_active = models.BooleanField(default=True) # If they are fired/leave, set to False

    def __str__(self):
        return f"{self.first_name} {self.last_name}"

    def save(self, *args, **kwargs):
        # Auto-calculate hourly rate based on a standard 9-hour day (configurable)
        if self.daily_rate and not self.hourly_rate:
            self.hourly_rate = self.daily_rate / Decimal('9.0')
        super().save(*args, **kwargs)



class SecurityOTP(models.Model):
    """Stores One-Time Passwords for sensitive actions."""
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    code = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)
    is_used = models.BooleanField(default=False)
    action = models.CharField(max_length=50, default='payroll_approval')

    def is_valid(self):
        # Valid if not used AND created within last 5 minutes
        now = timezone.now()
        time_diff = now - self.created_at
        return not self.is_used and time_diff.total_seconds() < 300 # 5 minutes

    def __str__(self):
        return f"{self.user.username} - {self.code}"
    
class Tender(models.Model):
    """
    Public tenders that automatically expire.
    """
    title = models.CharField(max_length=255)
    description = models.TextField()
    closing_date = models.DateField()
    document = models.FileField(upload_to='tenders/') # The PDF
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

class Employee(models.Model):
    """
    Central Record for ALL staff (Admins, Managers, Laborers).
    """
    # --- 1. PERSONAL IDENTITY ---
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    id_number = models.CharField(max_length=20, unique=True, help_text="SA ID or Passport")
    employee_number = models.CharField(max_length=20, unique=True, help_text="Company ID (e.g. EMP001)")
    address = models.TextField(blank=True)
    
    # --- 2. EMPLOYMENT DETAILS ---
    JOB_TITLES = [
        ('laborer', 'General Worker'),
        ('artisan', 'Artisan / Specialist'),
        ('site_manager', 'Site Manager'),
        ('admin', 'Administrator'),
        ('director', 'Director')
    ]
    job_title = models.CharField(max_length=50, choices=JOB_TITLES)
    date_of_hire = models.DateField(default=date.today)
    end_date_of_hire = models.DateField(null=True, blank=True, help_text="Leave blank if still employed")
    is_active = models.BooleanField(default=True)

    # --- 3. SYSTEM ACCESS ---
    # If set, they can log in. If Null, they are just a laborer.
    user = models.OneToOneField(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='employee_profile')
    assigned_project = models.ForeignKey(Project, on_delete=models.SET_NULL, null=True, blank=True, related_name='staff')

    # --- 4. FINANCIALS (The Money) ---
    income_tax_number = models.CharField(max_length=50, blank=True)
    
    PAY_TYPES = [
        ('hourly', 'Hourly Wage (Paid by Attendance)'),
        ('daily', 'Daily Rate (Paid by Attendance)'),
        ('salary', 'Fixed Monthly Salary')
    ]
    pay_type = models.CharField(max_length=20, choices=PAY_TYPES, default='hourly')
    
    # This stores the R-value (e.g. R25000 for salary, or R35.50 for wage)
    base_rate = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))

    # --- 5. BANKING DETAILS ---
    bank_name = models.CharField(max_length=100, blank=True)
    branch_code = models.CharField(max_length=20, blank=True)
    account_number = models.CharField(max_length=50, blank=True)
    ACCOUNT_TYPES = [('savings', 'Savings'), ('cheque', 'Cheque/Current'), ('transmission', 'Transmission')]
    account_type = models.CharField(max_length=20, choices=ACCOUNT_TYPES, default='savings')

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.employee_number})"
    
class AttendanceLog(models.Model):
    """Tracks daily attendance and hours for an Employee."""
    STATUS_CHOICES = [
        ('present', 'Present'),
        ('absent', 'Absent'),
        ('sick', 'Sick Leave'),
        ('leave', 'Other Leave')
    ]
    
    # CHANGE 1: Link to Employee instead of Worker
    worker = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='attendance_logs')
    
    project = models.ForeignKey(Project, on_delete=models.CASCADE)
    date = models.DateField(default=date.today)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='present')
    
    # Hours logged
    normal_hours = models.DecimalField(max_digits=4, decimal_places=1, default=Decimal('9.0'))
    overtime_hours = models.DecimalField(max_digits=4, decimal_places=1, default=Decimal('0.0'))
    
    # Cost Snapshot
    daily_cost = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    submitted_at = models.DateTimeField(auto_now=True)
    
    # Proof (from our previous feature)
    supporting_document = models.FileField(upload_to='attendance_docs/', null=True, blank=True)

    class Meta:
        unique_together = ('worker', 'date')

    def save(self, *args, **kwargs):
        # Auto-calculate cost based on Employee's Pay Type
        if self.status == 'present':
            rate = self.worker.base_rate or Decimal('0.00')
            pay_type = self.worker.pay_type

            # Determine Hourly Rate
            if pay_type == 'hourly':
                # Base Rate IS the Hourly Rate
                hourly_rate = rate
            elif pay_type == 'daily':
                # Convert Daily to Hourly (assuming 9h day)
                hourly_rate = rate / Decimal('9.0')
            elif pay_type == 'salary':
                # Salaried staff (e.g. Site Manager self-logging)
                # We calculate an "Effective Hourly Rate" for project costing
                # Avg 22 days * 9 hours = 198 hours/month
                hourly_rate = rate / Decimal('198.0')
            else:
                hourly_rate = Decimal('0.00')

            # Parse input hours
            n_hours = Decimal(str(self.normal_hours))
            o_hours = Decimal(str(self.overtime_hours))
            
            # Calculate Total
            base_pay = n_hours * hourly_rate
            overtime_pay = o_hours * hourly_rate * Decimal('1.5') 
            
            self.daily_cost = base_pay + overtime_pay
        else:
            self.daily_cost = Decimal('0.00')
            self.normal_hours = Decimal('0.0')
            self.overtime_hours = Decimal('0.0')
            
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.date} - {self.worker} ({self.status})"