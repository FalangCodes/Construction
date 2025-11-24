from ninja import Schema
from datetime import date
from typing import Optional

# This is the schema for the data that will be SENT FROM the frontend modal
class CreateMaintenanceFromFaultSchema(Schema):
    urgency_type: str
    maintenance_cost: float
    maintenance_type: str
    project_id: str 
    vehicle_id: str # Changed to str to match vehicle_equipment_id

# This schema is for LISTING the faults on the page
class FaultSchema(Schema):
    # --- The Checklist: Fields from the LoggedFault model ---
    id: int
    description: str
    fault_date: date
    fault_type: str
    site_location: str
    manager: str
    is_escalated: bool

    # --- The Instructions: How to get the value for each item ---
    @staticmethod
    def resolve_id(obj):
        return obj.id

    @staticmethod
    def resolve_description(obj):
        return obj.description

    @staticmethod
    def resolve_fault_date(obj):
        # --- FIX: Use 'fault_date' (the model field) instead of 'date' ---
        return obj.fault_date.date()

    @staticmethod
    def resolve_site_location(obj):
        return obj.site_location

    @staticmethod
    def resolve_manager(obj):
        # Assuming the User model has first_name and last_name
        return f"{obj.manager.first_name} {obj.manager.last_name}"

    @staticmethod
    def resolve_is_escalated(obj):
        """
        Checks if a MaintenanceRequest was created from this fault.
        We'll do this by seeing if a maintenance request exists with a
        description that we specifically format to include the fault ID.
        """
        from api.models import MaintenanceRequest
        # This check depends on us formatting the description correctly when we create it.
        return MaintenanceRequest.objects.filter(description__startswith=f"From Fault #{obj.id}:").exists()
    
class FaultCreateSchema(Schema):
    fault_type: str
    description: str
    site_location: str