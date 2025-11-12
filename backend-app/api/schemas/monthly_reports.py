from ninja import Schema
from typing import List
import datetime

class MonthlyReportSchema(Schema):
    id: int
    project_id: str
    manager_id: int
    total_diesel_usage: float
    total_maintenance_budget: float
    total_maintenance_requests: int
    total_workflows: int
    total_quotes: int
    total_logged_faults: int
    total_daily_reports_manager: int
    report_month: str

class ReportGenerationResponse(Schema):
    status: str
    reports_generated: int