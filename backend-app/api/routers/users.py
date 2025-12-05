# backend-app/api/routers/users.py
from ninja import Router, Schema
from typing import List, Optional
from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404
from django.db import transaction
from django.contrib.auth.hashers import make_password

from ..models import Employee, Project
from ..security import GlobalAuth

users_router = Router(tags=["System Users"], auth=GlobalAuth())

# --- SCHEMAS ---
class SystemUserOut(Schema):
    id: int
    username: str
    email: str
    first_name: str
    last_name: str
    employee_number: str
    job_title: str
    project_name: Optional[str] = None
    is_active: bool

class SystemUserCreate(Schema):
    username: str
    password: str
    email: str
    first_name: str
    last_name: str
    employee_number: str
    job_title: str # 'site_manager' or 'admin'
    project_name: Optional[str] = None

# --- ENDPOINTS ---

@users_router.get("/", response=List[SystemUserOut])
def list_system_users(request):
    """List all employees who have login access."""
    # Check if requester is Admin
    if not request.user.is_staff:
        return 403, {"message": "Permission denied."}

    employees = Employee.objects.filter(user__isnull=False).select_related('user', 'assigned_project')
    
    result = []
    for emp in employees:
        result.append({
            "id": emp.id, # Employee ID
            "username": emp.user.username,
            "email": emp.user.email,
            "first_name": emp.first_name,
            "last_name": emp.last_name,
            "employee_number": emp.employee_number,
            "job_title": emp.job_title,
            "project_name": emp.assigned_project.project_name if emp.assigned_project else None,
            "is_active": emp.user.is_active
        })
    return result

@users_router.post("/", response={200: SystemUserOut, 400: dict})
@transaction.atomic
def create_system_user(request, payload: SystemUserCreate):
    """Creates a User Login AND an Employee Profile."""
    if not request.user.is_staff:
        return 403, {"message": "Permission denied."}

    # 1. Validation
    if User.objects.filter(username=payload.username).exists():
        return 400, {"message": "Username already exists."}
    if Employee.objects.filter(employee_number=payload.employee_number).exists():
        return 400, {"message": "Employee Number already exists."}

    # 2. Create Django User
    user = User.objects.create(
        username=payload.username,
        email=payload.email,
        password=make_password(payload.password),
        is_staff=(payload.job_title == 'admin') # Admins get staff status
    )

    # 3. Resolve Project
    project = None
    if payload.project_name:
        project = get_object_or_404(Project, project_name=payload.project_name)

    # 4. Create Employee Profile
    employee = Employee.objects.create(
        first_name=payload.first_name,
        last_name=payload.last_name,
        employee_number=payload.employee_number,
        id_number=f"SYS-{payload.username}", # Placeholder ID if not provided
        user=user,
        assigned_project=project,
        job_title=payload.job_title,
        pay_type='salary', # Default for system users
        base_rate=0.00 # Admin can update salary later
    )

    return 200, {
        "id": employee.id,
        "username": user.username,
        "email": user.email,
        "first_name": employee.first_name,
        "last_name": employee.last_name,
        "employee_number": employee.employee_number,
        "job_title": employee.job_title,
        "project_name": project.project_name if project else None,
        "is_active": user.is_active
    }

@users_router.delete("/{employee_id}", response={204: None})
@transaction.atomic
def delete_system_user(request, employee_id: int):
    if not request.user.is_staff:
        return 403, {"message": "Permission denied."}
        
    employee = get_object_or_404(Employee, id=employee_id)
    user = employee.user
    
    employee.delete() # Delete profile
    if user:
        user.delete() # Delete login
        
    return 204