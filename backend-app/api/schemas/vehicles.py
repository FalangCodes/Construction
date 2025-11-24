# backend-app/api/schemas/vehicles.py
from ninja import Schema
from typing import Optional, List
from datetime import date

class VehicleEquipmentTypeCreateSchema(Schema):
    name: str

# Schema for Vehicle/Equipment Types (if needed)
class VehicleEquipmentTypeSchema(Schema):
    id: int
    name: str # Changed from 'type'

# Schema for Service Records (Output)
class ServiceRecordSchema(Schema):
    id: int
    service_date: date
    description: str
    cost: float
    maintenance_request_id: Optional[int] = None # Link back to the request

# Enhanced schema for Vehicle/Equipment List (Output)
class VehicleEquipmentSchema(Schema):
    vehicle_equipment_id: str # Primary Key
    vehicle_equipment_type_id: int # Foreign key ID
    vehicle_equipment_type_name: str # Name from related type
    assigned_project_id: Optional[str] = None # Use project_name
    # Asset Management Fields
    make: Optional[str] = None
    model: Optional[str] = None
    year: Optional[int] = None
    purchase_date: Optional[date] = None
    initial_cost: Optional[float] = None
    last_service_date: Optional[date] = None
    next_service_due_date: Optional[date] = None
    is_operational: bool
    notes: Optional[str] = None
    # Include service history
    service_history: List[ServiceRecordSchema] = []

    @staticmethod
    def resolve_vehicle_equipment_type_name(obj):
        return obj.vehicle_equipment_type.name if obj.vehicle_equipment_type else "N/A"

    @staticmethod
    def resolve_assigned_project_id(obj):
        # Use project_name
        return obj.assigned_project.project_name if obj.assigned_project else None

    # Resolver for service history (needed because it's a reverse relation)
    @staticmethod
    def resolve_service_history(obj):
        # Fetch related service records and convert them using the schema
        # Order by date descending to show the most recent first
        return [ServiceRecordSchema.from_orm(sr) for sr in obj.service_history.order_by('-service_date')]


# Schema for Creating a new Vehicle/Equipment
class VehicleEquipmentCreateSchema(Schema):
    vehicle_equipment_id: str
    vehicle_equipment_type_id: int # Expecting the ID of the type
    assigned_project_id: Optional[str] = None # Expecting project_name
    make: Optional[str] = None
    model: Optional[str] = None
    year: Optional[int] = None
    purchase_date: Optional[date] = None
    initial_cost: Optional[float] = None
    next_service_due_date: Optional[date] = None
    is_operational: Optional[bool] = True
    notes: Optional[str] = None

# Schema for Updating Vehicle/Equipment (all fields optional)
class VehicleEquipmentUpdateSchema(Schema):
    vehicle_equipment_type_id: Optional[int] = None
    assigned_project_id: Optional[str] = None # Allow changing project assignment
    make: Optional[str] = None
    model: Optional[str] = None
    year: Optional[int] = None
    purchase_date: Optional[date] = None
    initial_cost: Optional[float] = None
    # last_service_date is updated automatically via MaintenanceRequest
    next_service_due_date: Optional[date] = None
    is_operational: Optional[bool] = None
    notes: Optional[str] = None
    # Allow explicitly clearing the assigned project
    clear_assigned_project: Optional[bool] = False