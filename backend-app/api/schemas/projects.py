# backend-app/api/schemas/projects.py
from ninja import Schema
import datetime
from decimal import Decimal # Use Decimal for currency
from typing import Optional, List
from datetime import date

# --- Schemas for other apps, imported for nesting if needed ---
# (We won't use them in this file, but this is where they'd go)
# from .workflows import WorkflowSchema
# from .vehicles import VehicleEquipmentSchema

class ProjectCreateSchema(Schema):
    """Schema for creating a new project."""
    project_name: str # The unique project name (was 'project_na')
    client_id: int    # The ID of the Client this project belongs to
    location: str
    budget: Decimal   # Use Decimal for money
    description: Optional[str] = None
    initiation_date: Optional[date] = None # Will default to today
    end_date: Optional[date] = None
    # This is the SiteManager's string ID (e.g., "SM-001"), NOT the user ID
    manager_id: Optional[str] = None 

class ProjectUpdateSchema(Schema):
    """Schema for updating an existing project. All fields are optional."""
    project_name: Optional[str] = None
    client_id: Optional[int] = None
    location: Optional[str] = None
    description: Optional[str] = None
    initiation_date: Optional[date] = None
    end_date: Optional[date] = None
    budget: Optional[Decimal] = None
    # This is the SiteManager's string ID (e.g., "SM-001")
    manager_id: Optional[str] = None 
    # Add a flag to allow un-assigning a manager
    unassign_manager: Optional[bool] = False 

class ProjectOutSchema(Schema):
    id: int # Good practice to include ID
    project_name: str
    description: Optional[str] = None
    location: str
    initiation_date: date
    end_date: Optional[date] = None
    budget: Decimal
    total_spending: Decimal
    
    # These fields are populated by the resolvers below
    client_name: Optional[str] = None
    manager_full_name: Optional[str] = None
    manager_id: Optional[str] = None

    @staticmethod
    def resolve_client_name(obj):
        return obj.client.company_name if obj.client else "N/A"

    @staticmethod
    def resolve_manager_full_name(obj):
        # This grabs the first manager assigned to the project
        manager = obj.site_managers.first() 
        if manager:
            return f"{manager.manager_name} {manager.manager_surname}".strip()
        return "Unassigned"
    
    @staticmethod
    def resolve_manager_id(obj):
        manager = obj.site_managers.first()
        return manager.manager_id if manager else None

class ProjectDashboardSchema(Schema):
    """Schema for the high-level dashboard project cards."""
    project_name: str
    location: str
    budget: Decimal
    total_spending: Decimal
    manager_name: Optional[str] = "N/A"
    workflow_count: int = 0