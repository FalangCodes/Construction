# backend-app/api/admin.py
from django.contrib import admin
from .models import (
    # Core Business Models
    Client, Employee, Quote, Project, Workflow,
    # User & Asset Models
    SiteManager, VehicleEquipmentType, VehicleEquipmentList, ServiceRecord,
    # Request, Report & History Models
    DieselPrice, DieselRequest, MaintenanceRequest, LoggedFault, DailyReport, ProjectDocument,
    # Financial Models
    FinanceRecord, Supplier, PurchaseOrder, POLineItem, Invoice,
    # Reporting Models
    MonthlyReport,
    #HR
    Worker, AttendanceLog, SecurityOTP, Tender, PayRun,
)

# --- CORE BUSINESS MODELS ---

@admin.register(Client)
class ClientAdmin(admin.ModelAdmin):
    list_display = ('company_name', 'contact_person_name', 'contact_email', 'contact_phone')
    search_fields = ('company_name', 'contact_person_name', 'contact_email')

@admin.register(Quote)
class QuoteAdmin(admin.ModelAdmin):
    list_display = ('id', 'full_name', 'email', 'project_type', 'status', 'submission_date', 'client')
    list_filter = ('status', 'project_type')
    search_fields = ('full_name', 'email', 'project_type', 'client__company_name')
    list_editable = ('status',)
    date_hierarchy = 'submission_date'

@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    # --- CORRECTED list_display and date_hierarchy ---
    list_display = ('project_name', 'client', 'location', 'budget', 'total_spending', 'initiation_date', 'end_date')
    search_fields = ('project_name', 'location', 'client__company_name')
    list_filter = ('client',)
    date_hierarchy = 'initiation_date' # Use the correct field name

@admin.register(Workflow)
class WorkflowAdmin(admin.ModelAdmin):
    list_display = ('workflow_name', 'project', 'status', 'workflow_budget', 'total_spending', 'start_date', 'end_date')
    list_filter = ('status', 'project')
    search_fields = ('workflow_name', 'project__project_name')
    list_editable = ('status',)

# --- USER & ASSET MODELS ---

@admin.register(SiteManager)
class SiteManagerAdmin(admin.ModelAdmin):
    list_display = ('user', 'manager_name', 'manager_surname', 'manager_email', 'manager_id', 'project')
    search_fields = ('manager_name', 'manager_surname', 'manager_email', 'manager_id', 'user__username')
    list_filter = ('project',)
    raw_id_fields = ('user', 'project')

@admin.register(VehicleEquipmentType)
class VehicleTypeAdmin(admin.ModelAdmin):
    list_display = ('name',)
    search_fields = ('name',)

@admin.register(VehicleEquipmentList)
class VehicleAdmin(admin.ModelAdmin):
    list_display = (
        'vehicle_equipment_id', 'vehicle_equipment_type', 'make', 'model',
        'assigned_project', 'is_operational', 'next_service_due_date'
    )
    list_filter = ('vehicle_equipment_type', 'assigned_project', 'is_operational')
    search_fields = ('vehicle_equipment_id', 'make', 'model')
    date_hierarchy = 'purchase_date'

@admin.register(ServiceRecord)
class ServiceRecordAdmin(admin.ModelAdmin):
    list_display = ('vehicle', 'service_date', 'cost', 'maintenance_request')
    list_filter = ('vehicle',)
    search_fields = ('description', 'vehicle__vehicle_equipment_id')
    date_hierarchy = 'service_date'
    raw_id_fields = ('vehicle', 'maintenance_request')

# --- REQUEST, REPORT & HISTORY MODELS ---

@admin.register(DieselPrice)
class DieselPriceAdmin(admin.ModelAdmin):
    list_display = ('effective_date', 'price_per_litre')
    ordering = ('-effective_date',)

@admin.register(DieselRequest)
class DieselRequestAdmin(admin.ModelAdmin):
    list_display = ('id', 'date_requested', 'manager', 'vehicle', 'quantity', 'project', 'workflow', 'status')
    list_filter = ('status', 'project', 'date_requested')
    search_fields = ('manager__username', 'vehicle__vehicle_equipment_id', 'project__project_name')
    date_hierarchy = 'date_requested'
    actions = ['approve_requests', 'reject_requests']

    def approve_requests(self, request, queryset):
        count = 0
        for req in queryset.filter(status='pending'):
            req.status = 'approved'
            req.save() # Trigger the save method logic
            count += 1
        self.message_user(request, f"{count} requests approved.")
    approve_requests.short_description = "Approve selected Diesel Requests"

    def reject_requests(self, request, queryset):
        count = 0
        for req in queryset.filter(status='pending'):
            req.status = 'rejected'
            req.save() # Trigger the save method logic (for notifications)
            count += 1
        self.message_user(request, f"{count} requests rejected.")
    reject_requests.short_description = "Reject selected Diesel Requests"

@admin.register(MaintenanceRequest)
class MaintenanceAdmin(admin.ModelAdmin):
    list_display = ('id', 'maintenance_date', 'manager', 'vehicle', 'maintenance_type', 'maintenance_cost', 'project', 'workflow', 'maintenance_status')
    list_filter = ('maintenance_status', 'maintenance_type', 'project')
    search_fields = ('description', 'manager__username', 'vehicle__vehicle_equipment_id', 'project__project_name')
    date_hierarchy = 'maintenance_date'
    actions = ['approve_requests', 'reject_requests']

    def approve_requests(self, request, queryset):
        count = 0
        for req in queryset.filter(maintenance_status='pending'):
            req.maintenance_status = 'approved'
            req.save() # Trigger the save method logic
            count += 1
        self.message_user(request, f"{count} requests approved.")
    approve_requests.short_description = "Approve selected Maintenance Requests"

    def reject_requests(self, request, queryset):
        count = 0
        for req in queryset.filter(maintenance_status='pending'):
            req.maintenance_status = 'rejected'
            req.save() # Trigger the save method logic (for notifications)
            count += 1
        self.message_user(request, f"{count} requests rejected.")
    reject_requests.short_description = "Reject selected Maintenance Requests"


@admin.register(LoggedFault)
class LoggedFaultAdmin(admin.ModelAdmin):
    list_display = ('fault_date', 'project', 'manager', 'fault_type', 'urgency', 'status')
    list_filter = ('status', 'urgency', 'project')
    search_fields = ('description', 'fault_type', 'manager__username', 'project__project_name')
    list_editable = ('status',)
    date_hierarchy = 'fault_date'

@admin.register(DailyReport)
class DailyReportAdmin(admin.ModelAdmin):
    list_display = ('report_date', 'project', 'workflow', 'manager', 'is_completed')
    list_filter = ('project', 'is_completed', 'report_date')
    search_fields = ('project__project_name', 'workflow__workflow_name', 'manager__manager_name', 'manager__manager_surname')
    date_hierarchy = 'report_date'

@admin.register(ProjectDocument)
class ProjectDocumentAdmin(admin.ModelAdmin):
    list_display = ('title', 'project', 'uploaded_at', 'uploaded_by')
    list_filter = ('project',)
    search_fields = ('title', 'project__project_name', 'uploaded_by__username')
    date_hierarchy = 'uploaded_at'

# --- FINANCIAL MODELS ---

@admin.register(FinanceRecord)
class FinanceAdmin(admin.ModelAdmin):
    list_display = ('date', 'project', 'workflow', 'category', 'amount', 'vehicle', 'notes')
    list_filter = ('category', 'project', 'date')
    search_fields = ('notes', 'project__project_name', 'workflow__workflow_name', 'vehicle__vehicle_equipment_id')
    date_hierarchy = 'date'

@admin.register(Supplier)
class SupplierAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'contact_person', 'email', 'phone')
    list_filter = ('category',)
    search_fields = ('name', 'contact_person', 'email')

@admin.register(PurchaseOrder)
class PurchaseOrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'request_date', 'project', 'supplier', 'total_amount', 'status', 'requested_by')
    list_filter = ('status', 'project', 'supplier')
    search_fields = ('id', 'project__project_name', 'supplier__name', 'requested_by__username')
    date_hierarchy = 'request_date'
    readonly_fields = ('total_amount',)

@admin.register(POLineItem)
class POLineItemAdmin(admin.ModelAdmin):
    list_display = ('purchase_order', 'description', 'quantity', 'unit_price', 'total_price')
    search_fields = ('description', 'purchase_order__id')
    readonly_fields = ('total_price',)

@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    # --- CORRECTED list_display and list_editable ---
    list_display = ('invoice_number', 'supplier', 'project', 'invoice_date', 'due_date', 'total_amount', 'amount_paid', 'status', 'payment_date') # Added payment_date
    list_filter = ('status', 'project', 'supplier', 'due_date')
    search_fields = ('invoice_number', 'supplier__name', 'project__project_name')
    list_editable = ('status', 'amount_paid', 'payment_date') # Now valid
    date_hierarchy = 'invoice_date'
    raw_id_fields = ('supplier', 'project', 'purchase_order')

# --- REPORTING MODELS ---

@admin.register(MonthlyReport)
class MonthlyReportAdmin(admin.ModelAdmin):
    list_display = (
        'project', 'report_month_year', 'total_diesel_cost', 'total_maintenance_cost',
        'total_supplier_payments', 'total_other_costs',
        'total_diesel_litres', 'total_maintenance_requests', 'total_logged_faults', 'total_daily_reports', 'is_payroll_finalized'
    )
    list_filter = ('project', 'report_month_year')
    search_fields = ('project__project_name',)
    date_hierarchy = 'report_month_year'

@admin.register(Worker)
class WorkerAdmin(admin.ModelAdmin):
    list_display = ('first_name', 'last_name', 'project', 'id_number', 'daily_rate', 'hourly_rate', 'is_active')
    list_filter = ('project', 'is_active')
    search_fields = ('first_name', 'last_name', 'id_number')
    list_editable = ('is_active',) # Quick toggle for firing/rehiring

@admin.register(AttendanceLog)
class AttendanceLogAdmin(admin.ModelAdmin):
    list_display = ('date', 'worker', 'project', 'status', 'normal_hours', 'overtime_hours', 'daily_cost', 'submitted_at')
    list_filter = ('date', 'project', 'status')
    search_fields = ('worker__first_name', 'worker__last_name', 'project__project_name')
    date_hierarchy = 'date'
    # Make these read-only calculated fields so admins don't accidentally break the math
    readonly_fields = ('daily_cost',)

@admin.register(SecurityOTP)
class SecurityOTPAdmin(admin.ModelAdmin):
    list_display = ('user', 'code', 'action', 'created_at', 'is_used')
    list_filter = ('action', 'is_used', 'created_at')
    search_fields = ('user__username', 'code')
    date_hierarchy = 'created_at'

@admin.register(Tender)
class TenderAdmin(admin.ModelAdmin):
    list_display = ('title', 'closing_date', 'created_at')
    search_fields = ('title', 'description')
    date_hierarchy = 'created_at'

@admin.register(PayRun)
class PayRunAdmin(admin.ModelAdmin):
    list_display = ('id', 'project', 'start_date', 'end_date', 'total_payout', 'created_at')
    list_filter = ('project', 'start_date', 'end_date')
    search_fields = ('project__project_name',)
    date_hierarchy = 'created_at'

@admin.register(Employee)
class EmployeeAdmin(admin.ModelAdmin):
    list_display = ('first_name', 'last_name', 'employee_number', 'id_number', 'job_title', 'pay_type', 'base_rate', 'is_active', 'assigned_project')
    list_filter = ('job_title', 'pay_type', 'is_active', 'assigned_project')
    search_fields = ('first_name', 'last_name', 'employee_number', 'id_number')
    list_editable = ('is_active', 'base_rate')