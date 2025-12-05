# backend-app/api/schemas/attendance.py
from ninja import Schema
from typing import List, Optional
from datetime import date, datetime
from decimal import Decimal

# --- EMPLOYEE SCHEMAS (Was Worker) ---

class EmployeeSchema(Schema):
    id: int
    first_name: str
    last_name: str
    id_number: Optional[str] = None
    employee_number: str
    job_title: str
    pay_type: str
    base_rate: float
    is_active: bool
    
    # We add a computed field so the frontend knows the "Effective" rate
    hourly_cost: Optional[float] = None

    @staticmethod
    def resolve_hourly_cost(obj):
        return float(obj.hourly_cost_to_company)

class EmployeeCreateSchema(Schema):
    first_name: str
    last_name: str
    id_number: Optional[str] = None
    job_title: str = 'laborer'
    pay_type: str = 'hourly'
    base_rate: Decimal
    project_id: Optional[str] = None # Project Name

class EmployeeUpdateSchema(Schema):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    id_number: Optional[str] = None
    base_rate: Optional[float] = None
    is_active: Optional[bool] = None
    project_id: Optional[str] = None 

# --- ATTENDANCE SCHEMAS ---

class AttendanceLogSchema(Schema):
    id: Optional[int] = None
    worker_id: int  # This now refers to Employee.id
    worker_name: str
    status: str
    normal_hours: Decimal 
    overtime_hours: Decimal
    daily_cost: Optional[float] = 0.0
    date: date
    supporting_document_url: Optional[str] = None

    @staticmethod
    def resolve_worker_id(obj):
        # Handle both dict (template) and model
        if isinstance(obj, dict): return obj.get('worker_id')
        return obj.worker.id

    @staticmethod
    def resolve_worker_name(obj):
        # Case A: Dictionary (Template)
        if isinstance(obj, dict):
            return obj.get('worker_name', 'Unknown')

        # Case B: Django Model (Employee relation)
        if hasattr(obj, 'worker'):
            return f"{obj.worker.first_name} {obj.worker.last_name}"
            
        return "Unknown Staff"

    @staticmethod
    def resolve_supporting_document_url(obj):
        if hasattr(obj, 'supporting_document') and obj.supporting_document:
            return obj.supporting_document.url
        return None

class AttendanceLogInput(Schema):
    worker_id: int
    status: str
    normal_hours: float
    overtime_hours: float

class BulkAttendanceSubmitSchema(Schema):
    project_id: str
    date: date
    logs: List[AttendanceLogInput]

# --- PAYROLL / REPORTING SCHEMAS ---

class MonthlyAttendanceSummarySchema(Schema):
    worker_id: int
    worker_name: str
    daily_rate: float # We keep this name for frontend compatibility, but it maps to base_rate
    total_days: int
    total_normal_hours: float
    total_overtime_hours: float
    total_pay_due: float
    logs: List[AttendanceLogSchema]

    @staticmethod
    def resolve_daily_rate(obj):
        # If it's a dict
        if isinstance(obj, dict): return obj.get('daily_rate', 0.0)
        # If it's an object/wrapper
        return float(obj.base_rate) if hasattr(obj, 'base_rate') else 0.0

class PayRunCreateSchema(Schema):
    project_name: str
    start_date: date
    end_date: date
    otp_code: str

class PayRunOutSchema(Schema):
    id: int
    project_name: str
    start_date: date
    end_date: date
    total_workers: int
    total_payout: float
    created_at: datetime
    payment_file_url: Optional[str] = None

    @staticmethod
    def resolve_project_name(obj):
        return obj.project.project_name

    @staticmethod
    def resolve_payment_file_url(obj):
        return obj.payment_file.url if obj.payment_file else None