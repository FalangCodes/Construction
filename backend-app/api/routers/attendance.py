# backend-app/api/routers/attendance.py
from ninja import Router, File, UploadedFile
from typing import List
from django.shortcuts import get_object_or_404
from django.db import transaction
from django.db.models import Sum
from datetime import date, datetime
import csv
from io import StringIO
from django.core.files.base import ContentFile

# --- NEW IMPORTS ---
from ..models import Employee, AttendanceLog, Project, PayRun, FinanceRecord, SecurityOTP
from ..schemas.attendance import (
    MonthlyAttendanceSummarySchema, 
    EmployeeSchema, EmployeeCreateSchema, EmployeeUpdateSchema, # Replaces WorkerSchema
    AttendanceLogSchema, BulkAttendanceSubmitSchema, 
    PayRunCreateSchema, PayRunOutSchema
)
from ..security import GlobalAuth

attendance_router = Router(tags=["Labour & Attendance"], auth=GlobalAuth())

# ==========================================
# EMPLOYEE MANAGEMENT (Was Worker Management)
# ==========================================

@attendance_router.get("/workers", response=List[EmployeeSchema])
def list_workers(request):
    """
    Lists 'Laborer' type employees.
    - Site Managers: See laborers on their project.
    - Admins: See all laborers.
    """
    try:
        # Find the logged-in user's Employee profile
        manager = Employee.objects.get(user=request.user)
        if manager.assigned_project:
            # Filter: Only Active staff on this project who are NOT Salary (i.e. Wages)
            return Employee.objects.filter(
                assigned_project=manager.assigned_project, 
                is_active=True,
                pay_type__in=['hourly', 'daily'] 
            )
    except Employee.DoesNotExist:
        pass
    
    # Fallback for Admins: Show all wage staff
    return Employee.objects.filter(pay_type__in=['hourly', 'daily']).select_related('assigned_project')

@attendance_router.post("/workers", response={200: EmployeeSchema, 400: dict})
def create_worker(request, payload: EmployeeCreateSchema):
    """
    Creates a new Wage Employee (Laborer).
    """
    project = None
    try:
        manager = Employee.objects.get(user=request.user)
        project = manager.assigned_project
    except Employee.DoesNotExist:
        if not request.user.is_staff:
             return 400, {"message": "Permission denied."}

    # If Admin provided a project name, look it up
    if not project and payload.project_id:
         project = get_object_or_404(Project, project_name=payload.project_id)

    # Auto-generate a company ID if one wasn't provided (e.g. WKR-TIMESTAMP)
    emp_num = payload.id_number or f"WKR-{datetime.now().strftime('%y%m%d%M')}"

    # Create the Employee
    worker = Employee.objects.create(
        first_name=payload.first_name,
        last_name=payload.last_name,
        id_number=payload.id_number,
        employee_number=emp_num, # Ensure unique field is populated
        
        # Financials
        base_rate=payload.base_rate,
        pay_type=payload.pay_type, # 'hourly' or 'daily'
        job_title=payload.job_title, # 'laborer'
        
        # Link
        assigned_project=project,
        user=None # Laborers don't log in
    )
    return 200, worker

@attendance_router.patch("/workers/{worker_id}", response=EmployeeSchema)
def update_worker(request, worker_id: int, payload: EmployeeUpdateSchema):
    worker = get_object_or_404(Employee, id=worker_id)
    
    data = payload.dict(exclude_unset=True)
    
    # Handle Project Re-assignment
    if 'project_id' in data:
        project_name = data.pop('project_id')
        if project_name:
            project = get_object_or_404(Project, project_name=project_name)
            worker.assigned_project = project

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
    Returns attendance sheet for the Site Manager's project.
    """
    manager = get_object_or_404(Employee, user=request.user)
    project = manager.assigned_project
    if not project:
        return []

    # 1. Get Active Laborers
    active_workers = Employee.objects.filter(
        assigned_project=project, 
        is_active=True,
        pay_type__in=['hourly', 'daily']
    )
    
    # 2. Get Existing Logs
    existing_logs = AttendanceLog.objects.filter(project=project, date=date_str)
    logs_by_worker_id = {log.worker.id: log for log in existing_logs}
    
    response_list = []
    for worker in active_workers:
        if worker.id in logs_by_worker_id:
            response_list.append(logs_by_worker_id[worker.id])
        else:
            # Create Template for UI
            response_list.append({
                "id": None,
                "worker_id": worker.id,
                "worker_name": f"{worker.first_name} {worker.last_name}",
                "worker": worker,
                "date": date_str,
                "status": "present",
                "normal_hours": 9.0,
                "overtime_hours": 0.0,
                "daily_cost": 0.0
            })
            
    return response_list

@attendance_router.post("/register", response={200: str})
@transaction.atomic
def submit_daily_register(request, payload: BulkAttendanceSubmitSchema):
    project = get_object_or_404(Project, project_name=payload.project_id)
    
    for log_data in payload.logs:
        # Fetch from Employee table now
        worker = get_object_or_404(Employee, id=log_data.worker_id)
        
        AttendanceLog.objects.update_or_create(
            worker=worker,
            date=payload.date,
            defaults={
                'project': project,
                'status': log_data.status,
                'normal_hours': log_data.normal_hours,
                'overtime_hours': log_data.overtime_hours
            }
        )
    return 200, "Register saved."

@attendance_router.post("/{log_id}/upload-doc", response={200: str, 400: str})
def upload_attendance_doc(request, log_id: int, file: UploadedFile = File(...)):
    log = get_object_or_404(AttendanceLog, id=log_id)
    if log.status not in ['sick', 'leave']:
        return 400, "Documents are only required for Sick or Leave entries."
    log.supporting_document = file
    log.save()
    return 200, log.supporting_document.url

# ========================
# PAYROLL & REPORTING
# ========================

@attendance_router.get("/pay-run/preview", response=List[MonthlyAttendanceSummarySchema])
def preview_pay_run(request, project_name: str, start_date: date, end_date: date):
    project = get_object_or_404(Project, project_name=project_name)
    
    logs = AttendanceLog.objects.filter(
        project=project, 
        date__range=[start_date, end_date]
    ).select_related('worker')

    worker_stats = {}
    
    # Initialize with all active wage staff
    all_workers = Employee.objects.filter(assigned_project=project, is_active=True, pay_type__in=['hourly', 'daily'])
    
    for w in all_workers:
        worker_stats[w.id] = {
            "worker_id": w.id,
            "worker_name": f"{w.first_name} {w.last_name}",
            "base_rate": w.base_rate, # New field name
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
        stats["logs"].append(log)
        
        if log.status == 'present':
            stats["total_days"] += 1
            stats["total_normal_hours"] += float(log.normal_hours)
            stats["total_overtime_hours"] += float(log.overtime_hours)
            stats["total_pay_due"] += float(log.daily_cost or 0)

    return list(worker_stats.values())

@attendance_router.post("/pay-run/finalize", response={200: PayRunOutSchema, 400: str, 403: str})
@transaction.atomic
def finalize_pay_run(request, payload: PayRunCreateSchema):
    user = request.user
    
    # 1. Verify OTP
    otp = SecurityOTP.objects.filter(user=user, code=payload.otp_code, is_used=False, action='payroll_approval').first()
    if not otp or not otp.is_valid():
        return 403, "Invalid or expired Security Code."
    otp.is_used = True
    otp.save()

    project = get_object_or_404(Project, project_name=payload.project_name)

    # 2. Calculate
    logs = AttendanceLog.objects.filter(
        project=project, 
        date__range=[payload.start_date, payload.end_date],
        status='present'
    )
    total_payout = sum(log.daily_cost or 0 for log in logs)
    
    if total_payout == 0:
        return 400, "No payout amount calculated for this period."

    # 3. Finance Record
    finance_rec = FinanceRecord.objects.create(
        project=project,
        category='labour',
        amount=total_payout,
        date=date.today(),
        notes=f"Pay Run: {payload.start_date} to {payload.end_date} (Approved by {user.username})"
    )

    # 4. PayRun Record
    pay_run = PayRun.objects.create(
        project=project,
        start_date=payload.start_date,
        end_date=payload.end_date,
        total_workers=logs.values('worker').distinct().count(),
        total_payout=total_payout,
        finance_record=finance_rec,
        created_by=user,
        is_finalized=True,
        finalized_at=datetime.now()
    )

    # 5. Generate Bank CSV
    csv_buffer = StringIO()
    writer = csv.writer(csv_buffer)
    writer.writerow(['Employee Number', 'Name', 'Account', 'Amount', 'Ref'])
    
    worker_totals = {}
    for log in logs:
        wid = log.worker.id
        if wid not in worker_totals:
            worker_totals[wid] = {
                'emp_num': log.worker.employee_number,
                'name': str(log.worker), 
                'acc': log.worker.account_number, 
                'amount': 0
            }
        worker_totals[wid]['amount'] += (log.daily_cost or 0)
        
    for wid, data in worker_totals.items():
        writer.writerow([data['emp_num'], data['name'], data['acc'], data['amount'], f"Wages {payload.end_date}"])
        
    pay_run.payment_file.save(f"payroll_{project.project_name}_{payload.end_date}.csv", ContentFile(csv_buffer.getvalue()))

    return 200, pay_run

@attendance_router.get("/pay-run/history", response=List[PayRunOutSchema])
def list_pay_runs(request, project_name: str):
    return PayRun.objects.filter(project__project_name=project_name).order_by('-created_at')