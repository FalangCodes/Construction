# backend-app/api/routers/dashboard.py
from ninja import Router
from django.db.models import Sum
from ..models import Project, VehicleEquipmentList, DieselRequest, MaintenanceRequest, LoggedFault, FinanceRecord, SiteManager
from ..schemas.dashboard import DashboardSummarySchema 
from ..security import GlobalAuth

dashboard_router = Router(tags=["Dashboard"], auth=GlobalAuth())

@dashboard_router.get("/summary", response=DashboardSummarySchema)
def get_dashboard_summary(request):
    # --- 1. DETERMINE CONTEXT (Admin vs Site Manager) ---
    target_project = None
    is_site_manager = False
    
    try:
        manager = SiteManager.objects.get(user=request.user)
        is_site_manager = True
        if manager.project:
            target_project = manager.project
    except SiteManager.DoesNotExist:
        # User is likely an Admin (Superuser)
        pass

    # --- 2. BUILD QUERYSETS BASED ON CONTEXT ---
    
    # If Site Manager has NO project, return zeros (Empty State)
    if is_site_manager and not target_project:
        return {
            "kpis": {
                "active_projects": 0,
                "total_budget": 0.0,
                "total_spending": 0.0,
                "total_income": 0.0,
                "net_profit": 0.0,
                "vehicles_deployed": 0,
                "is_unassigned": True # Flag for frontend to show "No Project" warning
            },
            "operational_status": {
                "pending_diesel_requests": 0,
                "pending_maintenance_requests": 0,
                "logged_faults": 0
            },
            "spending_by_category": [],
            "recent_transactions": []
        }

    # Base Filters
    # If target_project exists, we filter by it. If None (Admin), we grab all.
    project_filter = {'project': target_project} if target_project else {}
    vehicle_filter = {'assigned_project': target_project} if target_project else {}
    finance_filter = {'project': target_project} if target_project else {}
    
    # --- 3. CALCULATE METRICS ---

    # KPI 1: Project Scope
    if target_project:
        active_projects_count = 1 # Manager only sees their own
    else:
        active_projects_count = Project.objects.count()

    # KPI 2: Vehicles
    vehicles_count = VehicleEquipmentList.objects.filter(is_operational=True, **vehicle_filter).count()
    
    # KPI 3: Financials
    # Expenses (Everything NOT income)
    expenses_qs = FinanceRecord.objects.filter(**finance_filter).exclude(category='income')
    total_expenses = expenses_qs.aggregate(Sum('amount'))['amount__sum'] or 0
    
    # Income
    income_qs = FinanceRecord.objects.filter(**finance_filter, category='income')
    total_income = income_qs.aggregate(Sum('amount'))['amount__sum'] or 0
    
    net_profit = total_income - total_expenses
    
    # Budget
    if target_project:
        total_budget = target_project.budget
    else:
        total_budget = Project.objects.aggregate(Sum('budget'))['budget__sum'] or 0

    # Operational Status
    # Note: DieselRequest and MaintenanceRequest usually have a 'project' field. 
    # Ensure your models have this. If not, filter by 'vehicle__assigned_project'.
    pending_diesel = DieselRequest.objects.filter(status='pending', **project_filter).count()
    pending_maint = MaintenanceRequest.objects.filter(maintenance_status='pending', **project_filter).count()
    logged_faults = LoggedFault.objects.filter(**project_filter).exclude(status='resolved').count()

    # Charts Data: Spending by Category
    spending_by_category = []
    categories = ['diesel', 'maintenance', 'supplier', 'other']
    for cat in categories:
        # Apply the finance_filter (project specific) here too
        total = FinanceRecord.objects.filter(category=cat, **finance_filter).aggregate(Sum('amount'))['amount__sum'] or 0
        if total > 0:
            spending_by_category.append({"name": cat.title(), "value": float(total)})

    # Recent Transactions
    recent_transactions = []
    # Fetch latest 5 records for this project (or all if admin)
    qs = FinanceRecord.objects.filter(**finance_filter).select_related('project').order_by('-date')[:5]
    
    for t in qs:
        recent_transactions.append({
            "project": t.project.project_name if t.project else "General",
            "category": t.category.title(),
            "amount": float(t.amount)
        })

    return {
        "kpis": {
            "active_projects": active_projects_count,
            "total_budget": float(total_budget),
            "total_spending": float(total_expenses),
            "total_income": float(total_income),
            "net_profit": float(net_profit),
            "vehicles_deployed": vehicles_count
        },
        "operational_status": {
            "pending_diesel_requests": pending_diesel,
            "pending_maintenance_requests": pending_maint,
            "logged_faults": logged_faults
        },
        "spending_by_category": spending_by_category,
        "recent_transactions": recent_transactions
    }