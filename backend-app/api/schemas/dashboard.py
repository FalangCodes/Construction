from ninja import Schema
from typing import List, Optional

class KPISchema(Schema):
    active_projects: int
    total_budget: float
    total_spending: float
    total_income: float # New
    net_profit: float   # New
    vehicles_deployed: int
    is_unassigned: Optional[bool] = False

class OperationalStatusSchema(Schema):
    pending_diesel_requests: int
    pending_maintenance_requests: int
    logged_faults: int

class ChartDataSchema(Schema):
    name: str
    value: float

class TransactionSchema(Schema):
    project: str
    category: str
    amount: float

class DashboardSummarySchema(Schema):
    kpis: KPISchema
    operational_status: OperationalStatusSchema
    spending_by_category: List[ChartDataSchema]
    recent_transactions: List[TransactionSchema]