# backend-app/api/schemas/finance.py
from ninja import Schema
from datetime import date
from decimal import Decimal
from typing import Optional

class FinanceRecordSchema(Schema):
    id: int # Add ID for keys
    project_name: Optional[str] = None # CHANGED
    workflow_id: Optional[int] = None
    vehicle_id: Optional[str] = None # CHANGED
    category: str
    quantity: Optional[Decimal] = None
    amount: Decimal
    date: date
    notes: Optional[str] = None

    @staticmethod
    def resolve_project_name(obj):
        # Use project_name
        return obj.project.project_name if obj.project else None

    @staticmethod
    def resolve_vehicle_id(obj):
        # Use vehicle_equipment_id
        return obj.vehicle.vehicle_equipment_id if obj.vehicle else None
    
class IncomePaymentSchema(Schema):
    project_name: str
    amount: Decimal
    date: date
    notes: Optional[str] = None

class FinanceCreateSchema(Schema):
    project_id: Optional[str] # project_name
    category: str
    amount: float
    date: date
    notes: Optional[str] = None
