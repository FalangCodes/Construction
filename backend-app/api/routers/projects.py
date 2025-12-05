# backend-app/api/routers/projects.py

from ninja import Router
from typing import List, Optional
from django.shortcuts import get_object_or_404
from django.db import transaction
from datetime import date
from django.db.utils import IntegrityError 

# Models & Schemas
from ..models import Project, Employee, Workflow, Client
from ..schemas.projects import (
    ProjectCreateSchema, ProjectDashboardSchema, ProjectOutSchema, ProjectUpdateSchema
)
from ..schemas.workflows import WorkflowSchema
from ..schemas.site_managers import MessageSchema
from ..security import GlobalAuth

project_router = Router(tags=["Projects"], auth=GlobalAuth())

# ---------------------------------------------------------
# 1. STATIC ROUTES (Must be defined first to avoid shadowing)
# ---------------------------------------------------------

@project_router.get("/my-project/", response={200: ProjectOutSchema, 404: MessageSchema})
def get_my_project(request):
    """
    Returns the project assigned to the currently authenticated site manager.
    """
    try:
        # CHANGE: Look up Employee instead of SiteManager
        employee = Employee.objects.get(user=request.user)
        
        if employee.assigned_project:
            return 200, employee.assigned_project
            
        return 404, {"message": "You are not assigned to a project."}
    except Employee.DoesNotExist:
        return 404, {"message": "Employee profile not found for this user."}

@project_router.get("/dashboard/", response={200: List[ProjectDashboardSchema], 404: MessageSchema})
def list_projects_for_dashboard(request):
    """
    Provides a rich list of projects for the main dashboard view.
    """
    projects_qs = Project.objects.none()

    try:
        employee = Employee.objects.get(user=request.user)
        if employee.assigned_project:
            projects_qs = Project.objects.filter(id=employee.assigned_project.id)
        elif request.user.is_staff:
            projects_qs = Project.objects.all()
    except Employee.DoesNotExist:
        if request.user.is_staff:
            projects_qs = Project.objects.all()
    
    projects_with_data = projects_qs.prefetch_related('workflows', 'staff')
    
    response_data = []
    for p in projects_with_data:
        manager = p.staff.filter(job_title='site_manager').first()
        
        response_data.append(
            ProjectDashboardSchema(
                id=p.id,
                project_name=p.project_name,
                location=p.location,
                budget=p.budget,
                total_spending=p.total_spending,
                manager_name=f"{manager.first_name} {manager.last_name}" if manager else "Unassigned",
                workflow_count=p.workflows.count()
            )
        )
    return 200, response_data

@project_router.get("/", response=List[ProjectOutSchema])
def list_projects(request):
    """
    Returns a list of projects based on user role.
    """
    projects_qs = Project.objects.none()
    
    try:
        employee = Employee.objects.get(user=request.user)
        if employee.assigned_project:
            projects_qs = Project.objects.filter(id=employee.assigned_project.id)
        elif request.user.is_staff: # Admin check
             projects_qs = Project.objects.all()
        # If employee but no project and not admin -> empty list
            
    except Employee.DoesNotExist:
        if request.user.is_staff:
            projects_qs = Project.objects.all()

    return projects_qs.select_related('client').prefetch_related('staff')

@project_router.post("/", response={201: ProjectOutSchema, 400: MessageSchema, 404: MessageSchema})
@transaction.atomic 
def create_project(request, payload: ProjectCreateSchema):
    """ Creates a new project and assigns a manager if provided. """
    try:
        client = get_object_or_404(Client, id=payload.client_id)
        
        project = Project.objects.create(
            project_name=payload.project_name,
            client=client,
            location=payload.location,
            description=payload.description or "",
            initiation_date=payload.initiation_date or date.today(),
            end_date=payload.end_date,
            budget=payload.budget
        )
        
        if payload.manager_id:
            # Find Employee by their Employee Number
            manager = get_object_or_404(Employee, employee_number=payload.manager_id)
            manager.assigned_project = project
            manager.save()
        
        return 201, project

    except Client.DoesNotExist:
        return 404, {"message": "Client not found."}
    except Employee.DoesNotExist:
        return 404, {"message": f"Manager with ID {payload.manager_id} not found."}
    except IntegrityError:
        return 400, {"message": f"Project with name '{payload.project_name}' already exists."}
    except Exception as e:
        return 400, {"message": f"An error occurred: {e}"}

# ---------------------------------------------------------
# 2. DYNAMIC ROUTES (Must be last)
# ---------------------------------------------------------

@project_router.patch("/{project_name}", response={200: ProjectOutSchema, 400: MessageSchema, 404: MessageSchema})
@transaction.atomic
def update_project(request, project_name: str, payload: ProjectUpdateSchema):
    """ Updates a project's details and handles re-assigning the manager. """
    try:
        project = get_object_or_404(Project, project_name=project_name)
        update_data = payload.dict(exclude_unset=True)

        current_manager = project.staff.filter(job_title='site_manager').first()
        
        if 'manager_id' in update_data:
            new_manager_id_str = update_data.pop('manager_id')
            
            if new_manager_id_str:
                new_manager = get_object_or_404(Employee, employee_number=new_manager_id_str)
                if new_manager != current_manager:
                    if current_manager:
                        current_manager.assigned_project = None
                        current_manager.save()
                    new_manager.assigned_project = project
                    new_manager.save()
            else:
                if current_manager:
                    current_manager.assigned_project = None
                    current_manager.save()

        if payload.unassign_manager and current_manager:
             current_manager.assigned_project = None
             current_manager.save()
            
        if 'client_id' in update_data:
            client_id = update_data.pop('client_id')
            project.client = get_object_or_404(Client, id=client_id) if client_id else None

        for attr, value in update_data.items():
            setattr(project, attr, value)
        
        project.save()
        return 200, project

    except (Project.DoesNotExist, Client.DoesNotExist, Employee.DoesNotExist) as e:
        return 404, {"message": f"Could not find object: {e}"}
    except Exception as e:
        return 400, {"message": f"An error occurred: {e}"}

@project_router.get("/{project_name}/workflows/", response=List[WorkflowSchema])
def get_project_workflows(request, project_name: str):
    """ Retrieve workflows for a project. """
    project = get_object_or_404(Project, project_name=project_name)
    return Workflow.objects.filter(project=project)