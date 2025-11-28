# backend-app/api/schemas/maintenance.py
from ninja import Schema
from datetime import datetime
from typing import Optional

class MaintenanceRequestSchema(Schema):
    id: int
    maintenance_date: datetime
    maintenance_type: str
    site_location: str
    urgency_type: str
    maintenance_status: str
    maintenance_cost: float
    is_breakdown: bool = False # --- NEW FIELD ---

    # We will resolve these related fields manually
    manager_name: str
    project_name: str
    vehicle: Optional[str]
    description: Optional[str]

    @staticmethod
    def resolve_manager_name(obj):
        if hasattr(obj.manager, 'first_name') and hasattr(obj.manager, 'last_name'):
            return f"{obj.manager.first_name} {obj.manager.last_name}"
        return "N/A"

    @staticmethod
    def resolve_project_name(obj):
        if hasattr(obj.project, 'project_name'):
            return obj.project.project_name
        return "N/A"

    @staticmethod
    def resolve_vehicle(obj):
        if obj.vehicle:
            return str(obj.vehicle)
        return "N/A"
    
class MaintenanceRequestCreateSchema(Schema):
    workflow_id: Optional[int] = None
    vehicle_id: str
    site_location: str
    description: str
    urgency_type: str
    maintenance_cost: float
    maintenance_type: str
    is_breakdown: bool = False # --- NEW FIELD ---