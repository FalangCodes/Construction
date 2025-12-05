# backend-app/api/schemas/projects.py
from ninja import Schema
from decimal import Decimal
from typing import Optional
from datetime import date

class ProjectCreateSchema(Schema):
    """Schema for creating a new project."""
    project_name: str 
    client_id: int    
    location: str
    budget: Decimal   
    description: Optional[str] = None
    initiation_date: Optional[date] = None 
    end_date: Optional[date] = None
    # This refers to the Employee's employee_number
    manager_id: Optional[str] = None 

class ProjectUpdateSchema(Schema):
    """Schema for updating an existing project."""
    project_name: Optional[str] = None
    client_id: Optional[int] = None
    location: Optional[str] = None
    description: Optional[str] = None
    initiation_date: Optional[date] = None
    end_date: Optional[date] = None
    budget: Optional[Decimal] = None
    manager_id: Optional[str] = None 
    unassign_manager: Optional[bool] = False 

class ProjectOutSchema(Schema):
    """
    Standard schema for returning project data.
    """
    id: int
    project_name: str
    description: Optional[str] = None
    location: str
    initiation_date: date
    end_date: Optional[date] = None
    budget: Decimal
    total_spending: Decimal
    
    # Related Data
    client_name: Optional[str] = None
    manager_full_name: Optional[str] = None
    manager_id: Optional[str] = None # The Employee Number

    @staticmethod
    def resolve_client_name(obj):
        return obj.client.company_name if obj.client else "N/A"

    @staticmethod
    def resolve_manager_full_name(obj):
        # We look for the 'Site Manager' in the staff list
        # obj.staff is the reverse relationship from Employee.assigned_project
        manager = obj.staff.filter(job_title='site_manager').first()
        return f"{manager.first_name} {manager.last_name}" if manager else "Unassigned"
    
    @staticmethod
    def resolve_manager_id(obj):
        manager = obj.staff.filter(job_title='site_manager').first()
        return manager.employee_number if manager else None

class ProjectDashboardSchema(Schema):
    """Schema for the high-level dashboard project cards."""
    id: int
    project_name: str
    location: str
    budget: Decimal
    total_spending: Decimal
    manager_name: Optional[str] = "N/A"
    workflow_count: int = 0