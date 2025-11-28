# backend-app/api/schemas/diesel.py
from ninja import Schema
from datetime import date, datetime
from typing import Optional
from decimal import Decimal

class DieselPriceUpdateSchema(Schema):
    price_per_litre: Decimal

class DieselPriceSchema(Schema):
    price_per_litre: float
    effective_date: date

class DieselRequestCreateSchema(Schema):
    workflow_id: Optional[int] = None
    vehicle_id: str
    quantity: float

# --- THIS IS THE MISSING PART ---
class DieselFillConfirmationSchema(Schema):
    actual_quantity: float
    filled_at_odometer: float
    is_full_tank: bool

class DieselRequestOut(Schema):
    id: int
    date: datetime 
    vehicle: str
    project: str 
    quantity: float
    status: str
    
    # --- ADD THESE FIELDS SO THE FRONTEND CAN SEE THEM ---
    actual_quantity: Optional[float] = None
    filled_at_odometer: Optional[float] = None
    is_full_tank: Optional[bool] = None
    proof_of_fill_url: Optional[str] = None
    # -----------------------------------------------------

    price_per_litre_at_approval: Optional[float] = None
    total_cost_at_approval: Optional[float] = None
    current_total_cost: Optional[float] = None 

class DieselRequestSchema(Schema):
    id: int
    date_requested: datetime
    status: str
    quantity: float
    project_id: str 
    vehicle_name: str
    
    @staticmethod
    def resolve_project_id(obj):
        return obj.project.project_name

    @staticmethod
    def resolve_vehicle_name(obj):
        return str(obj.vehicle)