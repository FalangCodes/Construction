# backend-app/api/routers/monthly_reports.py

from ninja import Router
from django.db.models import Sum, Count
from typing import List
from datetime import date, timedelta
from dateutil.relativedelta import relativedelta
# 2. Django Timezone Import (MUST be separate)
from django.utils import timezone
from django.shortcuts import get_object_or_404
from django.db import transaction
from django.template.loader import render_to_string
from django.core.files.base import ContentFile
# Import necessary models
from ..models import (
    Project, MonthlyReport, FinanceRecord, MaintenanceRequest,
    LoggedFault, DailyReport, SecurityOTP, SiteManager, AttendanceLog # <-- Added AttendanceLog
)
# Import relevant schemas
from ..schemas.monthly_reports import MonthlyReportSchema, ReportGenerationResponse
from ..security import GlobalAuth

reports_router = Router(tags=["Monthly Reports"], auth=GlobalAuth())

@reports_router.post("/generate", response=ReportGenerationResponse)
def generate_monthly_reports(request):
    """
    Generates/updates monthly reports for all projects for the previous month.
    Now includes Labour Costs and Grand Total calculations.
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

        # --- 1. Calculate Financial Aggregates ---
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

        # --- 2. Calculate Labour Cost (New) ---
        # Sums up the daily_cost of all 'present' attendance logs for the month
        labour_agg = AttendanceLog.objects.filter(
            project=project,
            date__gte=first_day_prev_month,
            date__lte=last_day_prev_month,
            status='present'
        ).aggregate(total_wages=Sum('daily_cost'))

        # --- 3. Prepare Values (Handle None/Nulls) ---
        diesel_litres = diesel_agg['total_litres'] or 0
        diesel_total = diesel_agg['total_cost'] or 0
        maint_total = maint_agg['total_cost'] or 0
        supplier_total = supplier_agg['total_payments'] or 0
        other_total = other_agg['total_costs'] or 0
        labour_total = labour_agg['total_wages'] or 0 # New value

        # Calculate Grand Total
        grand_total = diesel_total + maint_total + supplier_total + other_total + labour_total

        # --- 4. Calculate Counts ---
        maint_req_count = maint_reqs_month.count()
        daily_report_count = daily_reports_month.count()
        fault_count = faults_month.count()

        # --- 5. Create or Update the MonthlyReport ---
        report, created = MonthlyReport.objects.update_or_create(
            project=project,
            report_month_year=report_month_date,
            defaults={
                # Financials
                'total_diesel_litres': diesel_litres,
                'total_diesel_cost': diesel_total,
                'total_maintenance_cost': maint_total,
                'total_supplier_payments': supplier_total,
                'total_other_costs': other_total,
                'total_labour_cost': labour_total,       # New Field
                'grand_total_spending': grand_total,     # New Field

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
    Lists all generated monthly reports.
    """
    reports = MonthlyReport.objects.select_related('project').all().order_by('-report_month_year', 'project__project_name')
    return reports

@reports_router.post("/finalize-payroll", response={200: str, 400: dict, 403: dict})
@transaction.atomic
def finalize_payroll(request, project_name: str, month_str: str, otp_code: str): # <-- Add otp_code arg
    """
    Approves payroll. NOW REQUIRES VALID OTP.
    """
    # --- 1. SECURITY CHECK ---
    user = request.user
    
    # Find the latest valid OTP for this user
    otp = SecurityOTP.objects.filter(
        user=user, 
        code=otp_code, 
        is_used=False,
        action='payroll_approval'
    ).order_by('-created_at').first()

    if not otp or not otp.is_valid():
        return 403, {"message": "Invalid or expired OTP code. Please generate a new one."}

    # Mark OTP as used so it can't be reused
    otp.is_used = True
    otp.save()
    year, month = map(int, month_str.split('-'))
    project = get_object_or_404(Project, project_name=project_name)
    
    try:
        report = MonthlyReport.objects.get(
            project=project,
            report_month_year__year=year,
            report_month_year__month=month
        )
    except MonthlyReport.DoesNotExist:
        return 400, {"message": "Please generate the Monthly Report first."}

    if report.is_payroll_finalized:
        return 400, {"message": "Payroll for this month is already finalized."}

    if report.total_labour_cost <= 0:
        return 400, {"message": "Total labour cost is zero. Cannot finalize."}

    # 2. Create the Single Bulk Finance Record
    FinanceRecord.objects.create(
        project=project,
        category='other', # Or 'labour' if you add that category to choices
        amount=report.total_labour_cost,
        date=date.today(),
        notes=f"Payroll Finalized for {month_str} (Bulk Wages)"
    )

    # 3. Lock the Report
    report.is_payroll_finalized = True
    
    # Update grand total to include this new finance record logic if needed,
    # but usually, the report generator handles the summing. 
    # We just save the flag.
    report.save()

    return 200, "Payroll finalized and recorded in finance."

@reports_router.get("/{report_id}/pdf", response={200: str})
def generate_monthly_report_pdf(request, report_id: int, regenerate: bool = False):
    """
    Generates a PDF for the monthly report.
    If it already exists in S3, returns the link.
    If not (or regenerate=True), it builds it, saves to S3, and returns the link.
    """
    report = get_object_or_404(MonthlyReport, id=report_id)

    # 1. CHECK: Return existing if valid
    if report.generated_report and not regenerate:
        return 200, report.generated_report.url

    # 2. RENDER HTML
    context = {'report': report}
    html_string = render_to_string('reports/monthly_report.html', context)

    # 3. GENERATE PDF (In Memory)
    import weasyprint
    pdf_file = weasyprint.HTML(string=html_string).write_pdf()

    # 4. SAVE TO S3
    # Format: Report_ProjectName_YYYY-MM-DD.pdf
    filename = f"Report_{report.project.project_name}_{report.report_month_year}.pdf"
    
    # Delete old file if overwriting to save space/confusion
    if report.generated_report:
        report.generated_report.delete(save=False)

    report.generated_report.save(filename, ContentFile(pdf_file))
    report.generated_at = timezone.now()
    report.save()

    return 200, report.generated_report.url