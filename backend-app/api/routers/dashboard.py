# backend-app/api/routers/dashboard.py

from ninja import Router
from django.db.models import Sum, Count, Q
from ..models import Project, VehicleEquipmentList, FinanceRecord, DieselRequest, MaintenanceRequest, LoggedFault, SiteManager
from ..schemas.dashboard import DashboardSchema
from ..security import GlobalAuth

dashboard_router = Router(tags=["Dashboard"], auth=GlobalAuth())

@dashboard_router.get("/summary", response=DashboardSchema)
def get_dashboard_summary(request):
    
    manager_project = None
    site_manager = None  # We'll need the manager instance itself
    try:
        site_manager = SiteManager.objects.get(user=request.user)
        if site_manager.project:
            manager_project = site_manager.project
        else:
            # Manager has no project, return the special "empty" response
            return {
                "kpis": {"active_projects": 0, "total_budget": 0, "total_spending": 0, "vehicles_deployed": 0, "is_unassigned": True},
                "spending_by_category": [],
                "recent_transactions": [],
                "operational_status": {"pending_diesel_requests": 0, "pending_maintenance_requests": 0, "logged_faults": 0},
            }
            
    except SiteManager.DoesNotExist:
        # User is not a Site Manager (admin), so we'll fetch all data
        pass

    # --- Start with base querysets for each model ---
    active_projects_qs = Project.objects.all()
    vehicles_qs = VehicleEquipmentList.objects.all()
    finance_qs = FinanceRecord.objects.all()
    diesel_qs = DieselRequest.objects.all()
    maintenance_qs = MaintenanceRequest.objects.all()
    faults_qs = LoggedFault.objects.all()

    # --- If the user is a manager, filter every queryset appropriately ---
    if site_manager and manager_project:
        active_projects_qs = active_projects_qs.filter(pk=manager_project.pk)
        vehicles_qs = vehicles_qs.filter(assigned_project=manager_project)
        finance_qs = finance_qs.filter(project=manager_project)
        diesel_qs = diesel_qs.filter(project=manager_project)
        maintenance_qs = maintenance_qs.filter(project=manager_project)
        # --- THIS IS THE FIX ---
        # LoggedFault has no 'project', so we filter by the 'manager' (User) instead.
        faults_qs = faults_qs.filter(manager=site_manager.user)

    # --- 1. Key Performance Indicators (KPIs) ---
    kpis = {
        "active_projects": active_projects_qs.count(),
        "total_budget": active_projects_qs.aggregate(total=Sum('budget'))['total'] or 0,
        "total_spending": active_projects_qs.aggregate(total=Sum('total_spending'))['total'] or 0,
        "vehicles_deployed": vehicles_qs.filter(assigned_project__isnull=False).count()
    }

    # --- 2. Financial Overview ---
    spending_by_category = list(
        finance_qs.values('category')
        .annotate(total=Sum('amount'))
        .order_by('-total')
    )
    formatted_spending = [{"name": item['category'].title(), "value": float(item['total'])} for item in spending_by_category]

    recent_transactions = finance_qs.select_related('project').order_by('-date')[:5]
    formatted_transactions = [{
        "project": t.project.project_name,
        "category": t.category.title(),
        "amount": float(t.amount),
        "date": t.date
    } for t in recent_transactions]

    # --- 3. Operational Status ---
    operational_status = {
        "pending_diesel_requests": diesel_qs.filter(status='pending').count(),
        "pending_maintenance_requests": maintenance_qs.filter(maintenance_status='pending').count(),
        "logged_faults": faults_qs.count() # This now uses the correctly filtered queryset
    }

    # --- 4. Assemble the final response ---
    return {
        "kpis": kpis,
        "spending_by_category": formatted_spending,
        "recent_transactions": formatted_transactions,
        "operational_status": operational_status,
    }