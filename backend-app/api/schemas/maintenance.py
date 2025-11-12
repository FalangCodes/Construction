from ninja import Schema
from datetime import datetime
from typing import Optional

# This is the definitive schema for a Maintenance Request
class MaintenanceRequestSchema(Schema):
    id: int
    maintenance_date: datetime
    maintenance_type: str
    site_location: str
    urgency_type: str
    maintenance_status: str
    maintenance_cost: float

    # We will resolve these related fields manually
    manager_name: str
    project_id: str
    vehicle: Optional[str] # Make it optional to handle nulls
    project_description: Optional[str]

    @staticmethod
    def resolve_manager_name(obj):
        # Safely access the manager's name
        if hasattr(obj.manager, 'first_name') and hasattr(obj.manager, 'last_name'):
            return f"{obj.manager.first_name} {obj.manager.last_name}"
        return "N/A"

    @staticmethod
    def resolve_project_id(obj):
        # Safely access the project's ID
        if hasattr(obj.project, 'project_id'):
            return obj.project.project_id
        return "N/A"

    @staticmethod
    def resolve_vehicle(obj):
        # This is the corrected line. We use str() to convert the object.
        if obj.vehicle:
            return str(obj.vehicle) # Use the model's string representation
        return "N/A"

    @staticmethod
    def resolve_project_description(obj):
        # Safely access the project's description
        if hasattr(obj.project, 'description'):
            return obj.project.description
        return "No description available."
    
class MaintenanceRequestCreateSchema(Schema):
    workflow_id: Optional[int] = None
    vehicle_id: str
    site_location: str
    description: str
    urgency_type: str
    maintenance_cost: float
    maintenance_type: str