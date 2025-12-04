# backend-app/api/schemas/attendance.py
from ninja import Schema
from typing import List, Optional
from datetime import date, datetime
from decimal import Decimal

# --- WORKER SCHEMAS ---

class WorkerSchema(Schema):
    id: int
    first_name: str
    last_name: str
    id_number: Optional[str] = None
    daily_rate: float
    # We don't strictly need to send hourly_rate to frontend, but it helps for transparency
    hourly_rate: Optional[float] = None 
    is_active: bool

class WorkerCreateSchema(Schema):
    first_name: str
    last_name: str
    id_number: Optional[str] = None
    daily_rate: Decimal
    project_id: Optional[str] = None 

# --- ATTENDANCE SCHEMAS ---

class AttendanceLogSchema(Schema):
    id: Optional[int] = None
    worker_id: int
    worker_name: str
    status: str
    normal_hours: Decimal 
    overtime_hours: Decimal
    daily_cost: Optional[float] = 0.0
    date: date
    supporting_document_url: Optional[str] = None

    @staticmethod
    def resolve_supporting_document_url(obj):
        # Handle both dicts (if manual) and model instances
        if hasattr(obj, 'supporting_document') and obj.supporting_document:
            return obj.supporting_document.url
        return None

    @staticmethod
    def resolve_worker_name(obj):
        # Case A: It's a Dictionary (The "Template" from the Router)
        # Ninja wraps dicts in a helper, so we check for the attribute first
        if hasattr(obj, 'worker_name'):
            return obj.worker_name
        
        # If it's a raw dict, check the key
        if isinstance(obj, dict) and 'worker_name' in obj:
            return obj['worker_name']

        # Case B: It's a Django Model (A saved AttendanceLog from the DB)
        if hasattr(obj, 'worker'):
            return f"{obj.worker.first_name} {obj.worker.last_name}"
            
        return "Unknown Worker"

class AttendanceLogInput(Schema):
    worker_id: int
    status: str
    normal_hours: float
    overtime_hours: float

class BulkAttendanceSubmitSchema(Schema):
    project_id: str # Using project_name
    date: date
    logs: List[AttendanceLogInput]

class WorkerUpdateSchema(Schema):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    id_number: Optional[str] = None
    daily_rate: Optional[float] = None
    is_active: Optional[bool] = None
    project_id: Optional[str] = None # Use project_name to reassign

# --- NEW: For the Monthly Report Grid ---
class MonthlyAttendanceSummarySchema(Schema):
    worker_id: int
    worker_name: str
    daily_rate: float
    total_days: int
    total_normal_hours: float
    total_overtime_hours: float
    total_pay_due: float
    logs: List[AttendanceLogSchema] # Nested list of every day's log

# Input for creating a Pay Run
class PayRunCreateSchema(Schema):
    project_name: str
    start_date: date
    end_date: date
    otp_code: str # Security requirement

# Output for the Pay Run History List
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