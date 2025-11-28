# backend-app/api/schemas/workflows.py
from ninja import Schema
from typing import Optional
from datetime import date # Import date

class WorkflowSchema(Schema):
    id: int
    workflow_name: str
    workflow_budget: float
    total_spending: float
    status: str
    project_name: str
    
    # --- ADD THESE FIELDS ---
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    # ------------------------

    @staticmethod
    def resolve_project_name(obj): 
        return obj.project.project_name if obj.project else "N/A"
    
class CreateWorkflowSchema(Schema):
    workflow_name: str
    workflow_budget: float
    status: str
    project_name: str
    # Add dates here too if you want to set them during creation
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class UpdateWorkflowSchema(Schema):
    workflow_name: Optional[str] = None
    workflow_budget: Optional[float] = None
    total_spending: Optional[float] = None
    status: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class WorkflowDropdownSchema(Schema):
    id: int
    workflow_name: str