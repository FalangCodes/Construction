# backend-app/api/routers/monthly_reports.py

from ninja import Router
from django.db.models import Sum, Count
from typing import List
from datetime import date, timedelta
from dateutil.relativedelta import relativedelta # Using this for clarity
# Import necessary models
from ..models import (
    Project, MonthlyReport, FinanceRecord, MaintenanceRequest,
    LoggedFault, DailyReport, SiteManager # SiteManager needed if displaying manager name
)
# Import relevant schemas
from ..schemas.monthly_reports import MonthlyReportSchema, ReportGenerationResponse
from ..security import GlobalAuth

reports_router = Router(tags=["Monthly Reports"], auth=GlobalAuth())

@reports_router.post("/generate", response=ReportGenerationResponse)
def generate_monthly_reports(request):
    """
    Generates/updates monthly reports for all projects for the previous month.
    Uses the refactored MonthlyReport model fields.
    """
    today = date.today()
    # Calculate the first day of the month for which the report is being generated
    report_month_date = (today - relativedelta(months=1)).replace(day=1)
    # Calculate the start and end dates for querying data
    first_day_prev_month = report_month_date
    last_day_prev_month = (today.replace(day=1) - timedelta(days=1))

    projects = Project.objects.all()
    reports_updated_or_created = 0

    for project in projects:
        # Query data specifically for the previous month for this project
        finance_records_month = FinanceRecord.objects.filter(
            project=project,
            date__gte=first_day_prev_month,
            date__lte=last_day_prev_month
        )
        maint_reqs_month = MaintenanceRequest.objects.filter(
            project=project,
            maintenance_date__date__gte=first_day_prev_month,
            maintenance_date__date__lte=last_day_prev_month
        )
        daily_reports_month = DailyReport.objects.filter(
            project=project,
            report_date__gte=first_day_prev_month,
            report_date__lte=last_day_prev_month
        )
        faults_month = LoggedFault.objects.filter(
            project=project,
            fault_date__date__gte=first_day_prev_month,
            fault_date__date__lte=last_day_prev_month
        )

        # --- Calculate aggregates for the month based on NEW model structure ---
        diesel_agg = finance_records_month.filter(category='diesel').aggregate(
            total_litres=Sum('quantity'),
            total_cost=Sum('amount')
        )
        maint_agg = finance_records_month.filter(category='maintenance').aggregate(
            total_cost=Sum('amount')
        )
        supplier_agg = finance_records_month.filter(category='supplier').aggregate(
            total_payments=Sum('amount')
        )
        other_agg = finance_records_month.filter(category='other').aggregate(
            total_costs=Sum('amount')
        )
        maint_req_count = maint_reqs_month.count()
        daily_report_count = daily_reports_month.count()
        fault_count = faults_month.count()

        # --- Create or Update the MonthlyReport object using NEW fields ---
        report, created = MonthlyReport.objects.update_or_create(
            project=project,
            report_month_year=report_month_date, # Use the calculated date
            defaults={
                # Financials
                'total_diesel_litres': diesel_agg['total_litres'] or 0,
                'total_diesel_cost': diesel_agg['total_cost'] or 0,
                'total_maintenance_cost': maint_agg['total_cost'] or 0,
                'total_supplier_payments': supplier_agg['total_payments'] or 0,
                'total_other_costs': other_agg['total_costs'] or 0,
                # Counts
                'total_maintenance_requests': maint_req_count,
                'total_logged_faults': fault_count,
                'total_daily_reports': daily_report_count,
            }
        )
        reports_updated_or_created += 1

    return {"status": "success", "reports_generated": reports_updated_or_created}

@reports_router.get("", response=List[MonthlyReportSchema])
def list_monthly_reports(request):
    """
    Lists all generated monthly reports, using the correct model fields.
    """
    # --- FIXED: Removed select_related('manager') ---
    # We now fetch manager info separately if needed by the schema
    reports = MonthlyReport.objects.select_related('project').all().order_by('-report_month_year', 'project__project_name')

    # The schema should handle formatting based on the model fields
    return reports