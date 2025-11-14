from ninja import Schema
from datetime import date
from typing import Optional
from decimal import Decimal

class DieselRequestOut(Schema):
    id: int
    date: date
    vehicle: str
    project: str
    quantity: float
    price: float       
    total: float        
    status: str         
    price_per_litre_at_approval: Optional[float] = None 
    total_cost_at_approval: Optional[float] = None   
    current_total_cost: float

class DieselRequestCreateSchema(Schema):
    workflow_id: Optional[int] = None
    vehicle_id: str
    quantity: float

class DieselPriceUpdateSchema(Schema):
    price_per_litre: Decimal

class DieselRequestSchema(Schema):
    id: int
    date_requested: date
    status: str
    quantity: float

    # Add resolvers for related fields and computed values
    project_id: str
    vehicle_name: str
    total_cost: float

    @staticmethod
    def resolve_project_id(obj):
        return obj.project.project_id

    @staticmethod
    def resolve_vehicle_name(obj):
        # This assumes your VehicleEquipmentList has a 'name' or similar field
        return f"{obj.vehicle.vehicle_equipment_type} ({obj.vehicle.vehicle_equipment_type})"

    @staticmethod
    def resolve_total_cost(obj):
        return obj.total_cost()
    
class DieselPriceSchema(Schema):
    price_per_litre: float
    effective_date: date