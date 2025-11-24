# backend-app/api/schemas/monthly_reports.py
from ninja import Schema
from typing import List, Optional
from datetime import date

class MonthlyReportSchema(Schema):
    id: int
    # --- Refactored Fields to match Model ---
    project_name: str
    report_month: str
    
    # Financials
    total_diesel_litres: float
    total_diesel_cost: float
    total_maintenance_cost: float
    total_supplier_payments: float
    total_other_costs: float
    
    # Counts
    total_maintenance_requests: int
    total_logged_faults: int
    total_daily_reports: int

    total_labour_cost: float
    grand_total_spending: float
    project_budget: float
    # -----------------

    # ... existing resolvers ...

    # --- NEW RESOLVER ---
    @staticmethod
    def resolve_project_budget(obj):
        return obj.project.budget

    # Resolved Field
    manager_name: str

    # --- Resolvers ---
    @staticmethod
    def resolve_project_name(obj):
        return obj.project.project_name

    @staticmethod
    def resolve_report_month(obj):
        # Format date as "October 2025"
        return obj.report_month_year.strftime("%B %Y")

    @staticmethod
    def resolve_manager_name(obj):
        # Go from Report -> Project -> SiteManagers -> First One
        manager = obj.project.site_managers.first()
        if manager:
            return f"{manager.manager_name} {manager.manager_surname}"
        return "Unassigned"

class ReportGenerationResponse(Schema):
    status: str
    reports_generated: int