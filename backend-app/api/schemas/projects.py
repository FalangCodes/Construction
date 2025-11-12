from ninja import Schema
import datetime 
from pydantic import Field
from typing import Optional # 👈 Import Optional
from typing import List
from .workflows import WorkflowSchema
from .vehicles import VehicleEquipmentSchema
from datetime import date

class ProjectCreateSchema(Schema):
    project_na: str
    manager: Optional[str]
    location: str
    budget: float
    initiation_date: datetime.date = Field(default_factory=lambda: datetime.date.today())
    end_date: Optional[datetime.date] = None
    total_spending: float = 0.0

class ProjectUpdateSchema(Schema):
    manager: Optional[int] = None # Expecting the manager's ID
    budget: Optional[float] = None

class ProjectDashboardSchema(Schema):
    project_name: str
    location: str
    budget: float
    total_spending: float
    manager_name: Optional[str] = "N/A"
    workflow_count: int = 0

class ProjectOutSchema(Schema):
    project_name: str
    location: str
    budget: float
    total_spending: float
    initiation_date: datetime.date
    end_date: Optional[datetime.date] = None
    
    # The fields your frontend needs:
    manager: Optional[str] = None # <--- CORRECTED to str
    manager_name: Optional[str] = None
    manager_surname: Optional[str] = None

class ProjectDetailSchema(Schema):
    """
    A comprehensive schema for a single project's detail view.
    """
    project_name: str
    manager_name: Optional[str] = None
    manager_surname: Optional[str] = None
    initiation_date: date
    end_date: Optional[date] = None
    location: str
    budget: float
    total_spending: float
    # Nest the related data directly in the schema
    workflows: List[WorkflowSchema]
    vehicles: List[VehicleEquipmentSchema]