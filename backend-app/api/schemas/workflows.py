# backend-app/api/schemas/workflows.py
from ninja import Schema
from typing import Optional

class WorkflowSchema(Schema):
    id: int
    workflow_name: str
    workflow_budget: float
    total_spending: float
    status: str
    project_name: str  # Changed from int to str

    @staticmethod
    def resolve_project_name(obj): # Renamed from resolve_project_id
        # This logic correctly fetches the project's name
        return obj.project.project_name if obj.project else "N/A"
    
class CreateWorkflowSchema(Schema):
    workflow_name: str
    workflow_budget: float
    status: str
    project_name: str

class UpdateWorkflowSchema(Schema):
    workflow_name: Optional[str] = None
    workflow_budget: Optional[float] = None
    total_spending: Optional[float] = None
    status: Optional[str] = None

class WorkflowDropdownSchema(Schema):
    id: int
    workflow_name: str