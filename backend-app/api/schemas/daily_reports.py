from ninja import Schema
from datetime import date

# This schema represents a single, detailed report
class DailyReportDetailSchema(Schema):
    id: int
    project_name: str
    report_date: date
    workflow_name: str
    diesel_requested: float
    problems_encountered: str
    milestones: str

# This schema represents the grouped data structure for the main page
class ManagerReportGroupSchema(Schema):
    manager_id: int
    manager_name: str
    report_count: int
    reports: list[DailyReportDetailSchema]

class DailyReportCreateSchema(Schema):
    workflow_id: int
    report_date: date
    diesel_requested: float
    problems_encountered: str
    milestones: str
    is_completed: bool
