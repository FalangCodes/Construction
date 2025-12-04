# backend-app/api/routers/attendance.py
from ninja import Router, File, UploadedFile
from typing import List
from django.shortcuts import get_object_or_404
from django.db import transaction
from django.core.files.base import ContentFile
from io import StringIO
import csv
from ..models import SecurityOTP
from datetime import date

from ..models import PayRun, Worker, AttendanceLog, Project, SiteManager, FinanceRecord, SecurityOTP
from ..schemas.attendance import (
    MonthlyAttendanceSummarySchema, PayRunOutSchema, WorkerSchema, WorkerCreateSchema, 
    AttendanceLogSchema, BulkAttendanceSubmitSchema, WorkerUpdateSchema, PayRunCreateSchema, PayRunOutSchema
)
from ..security import GlobalAuth

attendance_router = Router(tags=["Labour & Attendance"], auth=GlobalAuth())

# ========================
# WORKER MANAGEMENT
# ========================

# 1. UPDATE list_workers to let Admins see EVERYONE (even inactive)
@attendance_router.get("/workers", response=List[WorkerSchema])
def list_workers(request):
    try:
        sm = SiteManager.objects.get(user=request.user)
        if sm.project:
            # Site Managers only see ACTIVE workers on THEIR project
            return Worker.objects.filter(project=sm.project, is_active=True)
    except SiteManager.DoesNotExist:
        pass
    # Admins see EVERYONE (Active & Inactive) so they can manage them
    return Worker.objects.all().select_related('project')

@attendance_router.post("/workers", response={200: WorkerSchema, 400: dict})
def create_worker(request, payload: WorkerCreateSchema):
    """
    Add a new worker. 
    - Site Managers: Automatically assigned to their project.
    - Admins: Must provide 'project_id' (which is the project name) in the payload.
    """
    # 1. Try to get project from Site Manager profile
    project = None
    try:
        sm = SiteManager.objects.get(user=request.user)
        project = sm.project
    except SiteManager.DoesNotExist:
        # User is likely an Admin
        if not request.user.is_staff:
             return 400, {"message": "Permission denied. You are not a Site Manager or Admin."}

    # 2. If Admin, look for project in payload
    # Note: WorkerCreateSchema doesn't technically have 'project_id' yet, 
    # so we check the raw payload or need to update the schema.
    # Let's handle it dynamically to keep it simple.
    
    # We need to update the schema first to cleanly accept project_id.
    # BUT, for now, let's assume we update the schema in the next step.
    
    # Let's assume the Schema DOES have project_id (we will add it next).
    if not project:
        if hasattr(payload, 'project_id') and payload.project_id:
             project = get_object_or_404(Project, project_name=payload.project_id)
        else:
             return 400, {"message": "Admins must specify a Project when adding a worker."}

    # 3. Create the worker
    # We exclude 'project_id' from the dict unpacking because the model expects a Project object
    data = payload.dict(exclude={'project_id'})
    
    worker = Worker.objects.create(project=project, **data)
    return 200, worker


# 2. NEW: Update Worker (for deactivating/editing)
@attendance_router.patch("/workers/{worker_id}", response=WorkerSchema)
def update_worker(request, worker_id: int, payload: WorkerUpdateSchema):
    worker = get_object_or_404(Worker, id=worker_id)
    
    data = payload.dict(exclude_unset=True)
    
    # Handle Project Re-assignment
    if 'project_id' in data:
        project_name = data.pop('project_id')
        if project_name:
            project = get_object_or_404(Project, project_name=project_name)
            worker.project = project

    for attr, value in data.items():
        setattr(worker, attr, value)
    
    worker.save()
    return worker

# ========================
# ATTENDANCE REGISTER
# ========================

@attendance_router.get("/register", response=List[AttendanceLogSchema])
def get_daily_register(request, date_str: date):
    """
    Smart Endpoint: Returns the attendance sheet.
    MERGES existing logs with the current active worker list.
    This ensures newly added workers appear even on days that were already submitted.
    """
    sm = get_object_or_404(SiteManager, user=request.user)
    project = sm.project
    if not project:
        return []

    # 1. Get ALL currently active workers for this project
    active_workers = Worker.objects.filter(project=project, is_active=True)
    
    # 2. Get ANY existing logs for this date
    existing_logs = AttendanceLog.objects.filter(project=project, date=date_str)
    
    # 3. Convert logs to a dictionary for fast lookup: {worker_id: log_object}
    logs_by_worker_id = {log.worker.id: log for log in existing_logs}
    
    response_list = []
    
    for worker in active_workers:
        if worker.id in logs_by_worker_id:
            # Case A: Worker has a saved log for this day -> Use it
            response_list.append(logs_by_worker_id[worker.id])
        else:
            # Case B: Worker is new (or no log for this day) -> Create Template
            response_list.append({
                "id": None,
                "worker_id": worker.id,
                "worker_name": f"{worker.first_name} {worker.last_name}",
                "worker": worker, # For schema resolver
                "date": date_str, # Important for the frontend grid
                "status": "present", # Default
                "normal_hours": 9.0,
                "overtime_hours": 0.0,
                "daily_cost": 0.0
            })
            
    return response_list

@attendance_router.post("/register", response={200: str})
@transaction.atomic
def submit_daily_register(request, payload: BulkAttendanceSubmitSchema):
    """
    Saves the entire attendance sheet at once.
    Uses update_or_create so you can edit the same day multiple times.
    """
    # Get Project
    project = get_object_or_404(Project, project_name=payload.project_id)
    
    for log_data in payload.logs:
        worker = get_object_or_404(Worker, id=log_data.worker_id)
        
        # Create or Update the log entry
        AttendanceLog.objects.update_or_create(
            worker=worker,
            date=payload.date,
            defaults={
                'project': project,
                'status': log_data.status,
                'normal_hours': log_data.normal_hours,
                'overtime_hours': log_data.overtime_hours
                # daily_cost is calculated automatically by the Model's save() method
            }
        )
        
    return 200, "Attendance register saved successfully."


# 3. NEW: Monthly Summary Endpoint
@attendance_router.get("/monthly-summary", response=List[MonthlyAttendanceSummarySchema])
def get_monthly_attendance(request, project_name: str, month_str: str):
    """
    Returns a rich summary for a specific project and month (YYYY-MM).
    """
    # 1. Filter Logs by Project and Month
    year, month = map(int, month_str.split('-'))
    project = get_object_or_404(Project, project_name=project_name)
    
    logs = AttendanceLog.objects.filter(
        project=project, 
        date__year=year, 
        date__month=month
    ).select_related('worker')

    # 2. Group by Worker
    worker_stats = {}
    
    # Initialize with all active workers (even if they have no logs yet)
    all_workers = Worker.objects.filter(project=project)
    for w in all_workers:
        worker_stats[w.id] = {
            "worker_id": w.id,
            "worker_name": f"{w.first_name} {w.last_name}",
            "daily_rate": w.daily_rate,
            "total_days": 0,
            "total_normal_hours": 0.0,
            "total_overtime_hours": 0.0,
            "total_pay_due": 0.0,
            "logs": []
        }

    # 3. Aggregate Data
    for log in logs:
        wid = log.worker.id
        if wid not in worker_stats: continue # Skip if worker was moved/deleted
        
        stats = worker_stats[wid]
        stats["logs"].append(log)
        
        if log.status == 'present':
            stats["total_days"] += 1
            stats["total_normal_hours"] += float(log.normal_hours)
            stats["total_overtime_hours"] += float(log.overtime_hours)
            stats["total_pay_due"] += float(log.daily_cost or 0)

    return list(worker_stats.values())

@attendance_router.post("/{log_id}/upload-doc", response={200: str})
def upload_attendance_doc(request, log_id: int, file: UploadedFile = File(...)):
    """
    Uploads a sick note or leave form for a specific attendance entry.
    """
    log = get_object_or_404(AttendanceLog, id=log_id)
    
    # Optional: Validation
    # if log.status not in ['sick', 'leave']:
    #     return 400, "Documents only allowed for Sick or Leave entries."

    log.supporting_document = file
    log.save()
    
    return 200, log.supporting_document.url

@attendance_router.get("/pay-run/preview", response=List[MonthlyAttendanceSummarySchema])
def preview_pay_run(request, project_name: str, start_date: date, end_date: date):
    """
    Calculates wages for a CUSTOM date range.
    Does NOT save anything. Used for the Admin Review table.
    """
    project = get_object_or_404(Project, project_name=project_name)
    
    # 1. Fetch Logs in Range
    logs = AttendanceLog.objects.filter(
        project=project, 
        date__range=[start_date, end_date]
    ).select_related('worker')

    # 2. Reuse Aggregation Logic (Similar to monthly summary but strictly date filtered)
    worker_stats = {}
    
    # Pre-fill active workers so even those with 0 hours appear
    all_workers = Worker.objects.filter(project=project, is_active=True)
    for w in all_workers:
        worker_stats[w.id] = {
            "worker_id": w.id,
            "worker_name": f"{w.first_name} {w.last_name}",
            "daily_rate": w.daily_rate,
            "total_days": 0,
            "total_normal_hours": 0.0,
            "total_overtime_hours": 0.0,
            "total_pay_due": 0.0,
            "logs": []
        }

    for log in logs:
        wid = log.worker.id
        if wid not in worker_stats: continue
        
        stats = worker_stats[wid]
        stats["logs"].append(log) # Schema handles serialization
        
        if log.status == 'present':
            stats["total_days"] += 1
            stats["total_normal_hours"] += float(log.normal_hours)
            stats["total_overtime_hours"] += float(log.overtime_hours)
            stats["total_pay_due"] += float(log.daily_cost or 0)

    return list(worker_stats.values())

@attendance_router.post("/pay-run/finalize", response={200: PayRunOutSchema, 400: str, 403: str})
@transaction.atomic
def finalize_pay_run(request, payload: PayRunCreateSchema):
    """
    1. Validates OTP.
    2. locks records (conceptually).
    3. Creates Finance Record & PayRun.
    4. Generates Bank CSV.
    """
    user = request.user
    
    # 1. Verify OTP
    otp = SecurityOTP.objects.filter(user=user, code=payload.otp_code, is_used=False, action='payroll_approval').first()
    if not otp or not otp.is_valid():
        return 403, "Invalid or expired Security Code."
    
    otp.is_used = True
    otp.save()

    project = get_object_or_404(Project, project_name=payload.project_name)

    # 2. Calculate Final Totals
    logs = AttendanceLog.objects.filter(
        project=project, 
        date__range=[payload.start_date, payload.end_date],
        status='present' # Only pay for present days
    )
    
    total_payout = sum(log.daily_cost or 0 for log in logs)
    if total_payout == 0:
        return 400, "No payout amount calculated for this period."

    # 3. Create Finance Record (The Ledger Entry)
    finance_rec = FinanceRecord.objects.create(
        project=project,
        category='labour',
        amount=total_payout,
        date=date.today(),
        notes=f"Pay Run: {payload.start_date} to {payload.end_date} (Approved by {user.username})"
    )

    # 4. Create PayRun (The Operational Record)
    pay_run = PayRun.objects.create(
        project=project,
        start_date=payload.start_date,
        end_date=payload.end_date,
        total_workers=logs.values('worker').distinct().count(),
        total_payout=total_payout,
        finance_record=finance_rec,
        created_by=user
    )

    # 5. Generate Simple CSV for Bank (Example Format)
    csv_buffer = StringIO()
    writer = csv.writer(csv_buffer)
    writer.writerow(['Worker Name', 'ID Number', 'Amount', 'Reference'])
    
    # Group by worker to get single line per person
    worker_totals = {}
    for log in logs:
        if log.worker_id not in worker_totals:
            worker_totals[log.worker_id] = {'name': str(log.worker), 'id_num': log.worker.id_number, 'amount': 0}
        worker_totals[log.worker_id]['amount'] += (log.daily_cost or 0)
        
    for wid, data in worker_totals.items():
        writer.writerow([data['name'], data['id_num'], data['amount'], f"Wages {payload.end_date}"])
        
    # Save CSV to the model
    pay_run.payment_file.save(f"payroll_{project.project_name}_{payload.end_date}.csv", ContentFile(csv_buffer.getvalue()))

    return 200, pay_run

@attendance_router.get("/pay-run/history", response=List[PayRunOutSchema])
def list_pay_runs(request, project_name: str):
    """List previous pay runs for audit."""
    return PayRun.objects.filter(project__project_name=project_name).order_by('-created_at')