# backend-app/api/schemas/diesel.py
from ninja import Schema
from datetime import date, datetime
from typing import Optional
from decimal import Decimal

# Schema for updating the price
class DieselPriceUpdateSchema(Schema):
    price_per_litre: Decimal

class DieselPriceSchema(Schema):
    price_per_litre: float
    effective_date: date

class DieselRequestCreateSchema(Schema):
    workflow_id: Optional[int] = None
    vehicle_id: str
    quantity: float

class DieselRequestOut(Schema):
    id: int
    date: datetime 
    vehicle: str
    project: str # This will hold project_name
    quantity: float
    status: str
    
    # New fields for the "Locked-in" price logic
    price_per_litre_at_approval: Optional[float] = None
    total_cost_at_approval: Optional[float] = None
    
    # Field for pending requests (calculated on the fly)
    current_total_cost: Optional[float] = None 

class DieselRequestSchema(Schema):
    id: int
    date_requested: datetime
    status: str
    quantity: float
    project_id: str # To hold project_name
    vehicle_name: str
    
    @staticmethod
    def resolve_project_id(obj):
        return obj.project.project_name

    @staticmethod
    def resolve_vehicle_name(obj):
        return str(obj.vehicle)