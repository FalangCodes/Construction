from ninja import Schema
from typing import List, Dict
import datetime

class KPISchema(Schema):
    active_projects: int
    total_budget: float
    total_spending: float
    vehicles_deployed: int

class RecentTransactionSchema(Schema):
    project: str
    category: str
    amount: float
    date: datetime.date

class OperationalStatusSchema(Schema):
    pending_diesel_requests: int
    pending_maintenance_requests: int
    logged_faults: int

# --- 1. CREATE THIS NEW, SPECIFIC SCHEMA ---
class SpendingByCategorySchema(Schema):
    name: str
    value: float

class DashboardSchema(Schema):
    kpis: KPISchema
    # --- 2. UPDATE THIS LINE ---
    # Replace the generic List[Dict[str, any]] with our specific schema
    spending_by_category: List[SpendingByCategorySchema]
    recent_transactions: List[RecentTransactionSchema]
    operational_status: OperationalStatusSchema