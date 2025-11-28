# backend-app/api/schemas/dashboard.py
from ninja import Schema
from typing import List, Optional

class DashboardKPIs(Schema):
    active_projects: int
    total_budget: float
    total_spending: float
    total_income: float
    net_profit: float
    vehicles_deployed: int
    is_unassigned: Optional[bool] = False # --- ADD THIS ---

class DashboardOperational(Schema):
    pending_diesel_requests: int
    pending_maintenance_requests: int
    logged_faults: int

class ChartData(Schema):
    name: str
    value: float

class TransactionData(Schema):
    project: str
    category: str
    amount: float

class DashboardSummarySchema(Schema):
    kpis: DashboardKPIs
    operational_status: DashboardOperational
    spending_by_category: List[ChartData]
    recent_transactions: List[TransactionData]