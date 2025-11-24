from ninja import Router
from django.db.models import Sum, Q
from ..models import Project, VehicleEquipmentList, DieselRequest, MaintenanceRequest, LoggedFault, FinanceRecord
from ..schemas.dashboard import DashboardSummarySchema # We'll update this schema next
from ..security import GlobalAuth

dashboard_router = Router(tags=["Dashboard"], auth=GlobalAuth())

@dashboard_router.get("/summary", response=DashboardSummarySchema)
def get_dashboard_summary(request):
    # 1. Basic Counts
    active_projects_count = Project.objects.count()
    vehicles_count = VehicleEquipmentList.objects.filter(is_operational=True).count()
    
    # 2. Financial Calculations (Income vs Expenses)
    # Expenses: Everything NOT 'income'
    total_expenses = FinanceRecord.objects.exclude(category='income').aggregate(Sum('amount'))['amount__sum'] or 0
    # Income: Only 'income'
    total_income = FinanceRecord.objects.filter(category='income').aggregate(Sum('amount'))['amount__sum'] or 0
    
    net_profit = total_income - total_expenses
    
    # Total Budget (Sum of all project budgets)
    total_budget = Project.objects.aggregate(Sum('budget'))['budget__sum'] or 0

    # 3. Operational Status
    pending_diesel = DieselRequest.objects.filter(status='pending').count()
    pending_maint = MaintenanceRequest.objects.filter(maintenance_status='pending').count()
    logged_faults = LoggedFault.objects.exclude(status='resolved').count()

    # 4. Charts Data
    # Spending by Category (excluding income for the expense pie chart)
    spending_by_category = []
    categories = ['diesel', 'maintenance', 'supplier', 'other'] # Exclude 'income' for expense chart
    for cat in categories:
        total = FinanceRecord.objects.filter(category=cat).aggregate(Sum('amount'))['amount__sum'] or 0
        if total > 0:
            spending_by_category.append({"name": cat.title(), "value": float(total)})

    # 5. Recent Transactions (Show last 5)
    recent_transactions = []
    for t in FinanceRecord.objects.all().order_by('-date')[:5]:
        recent_transactions.append({
            "project": t.project.project_name if t.project else "General",
            "category": t.category.title(),
            "amount": float(t.amount)
        })

    return {
        "kpis": {
            "active_projects": active_projects_count,
            "total_budget": float(total_budget),
            "total_spending": float(total_expenses), # Show expenses as 'spending'
            "total_income": float(total_income),     # New KPI
            "net_profit": float(net_profit),         # New KPI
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