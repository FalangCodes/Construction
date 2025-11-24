# backend-app/api/routers/projects.py

from ninja import Router
from typing import List, Optional
from django.shortcuts import get_object_or_404
from django.db import transaction
from datetime import date

# Make sure to import all the models you need
from ..models import Project, SiteManager, Workflow, Client

# Import the new, correct schemas
from ..schemas.projects import (
    ProjectCreateSchema, ProjectDashboardSchema, ProjectOutSchema, ProjectUpdateSchema
)
from ..schemas.workflows import WorkflowSchema
from ..schemas.site_managers import MessageSchema
from ..security import GlobalAuth

# We need this to handle database integrity errors
from django.db.utils import IntegrityError 


project_router = Router(tags=["Projects"], auth=GlobalAuth())

@project_router.get("/", response=List[ProjectOutSchema])
def list_projects(request):
    """
    Returns a list of projects based on user role, using the new model structure.
    """
    projects_qs = Project.objects.none()
    
    try:
        site_manager = SiteManager.objects.get(user=request.user)
        if site_manager.project:
            # Site Manager: Get their *one* assigned project
            projects_qs = Project.objects.filter(project_name=site_manager.project.project_name)
    except SiteManager.DoesNotExist:
        # Admin: Get all projects
        projects_qs = Project.objects.all()

    projects_with_data = projects_qs.select_related('client').prefetch_related('site_managers')
    
    # Ninja will use the ProjectOutSchema and its resolvers to build the response
    return projects_with_data


@project_router.post("/", response={201: ProjectOutSchema, 400: MessageSchema, 404: MessageSchema})
@transaction.atomic # Ensure all database actions succeed or fail together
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
        
        manager_full_name = "N/A"
        
        if payload.manager_id:
            manager = get_object_or_404(SiteManager, manager_id=payload.manager_id)
            
            # --- THIS IS THE CORRECT LOGIC ---
            # Assign this project *to* the site manager
            manager.project = project
            manager.save()
            # --- END CORRECT LOGIC ---
            
            manager_full_name = f"{manager.manager_name} {manager.manager_surname}"
        
        # Manually create the output schema to return all details
        return 201, ProjectOutSchema(
            project_name=project.project_name,
            description=project.description,
            location=project.location,
            initiation_date=project.initiation_date,
            end_date=project.end_date,
            budget=project.budget,
            total_spending=project.total_spending,
            client_name=client.company_name,
            manager_full_name=manager_full_name,
            manager_id=payload.manager_id
        )

    except Client.DoesNotExist:
        return 404, {"message": "Client not found."}
    except SiteManager.DoesNotExist:
        return 404, {"message": "Manager not found."}
    except IntegrityError:
        return 400, {"message": f"Project with name '{payload.project_name}' already exists."}
    except Exception as e:
        return 400, {"message": f"An error occurred: {e}"}


@project_router.patch("/{project_name}", response={200: ProjectOutSchema, 400: MessageSchema, 404: MessageSchema})
@transaction.atomic
def update_project(request, project_name: str, payload: ProjectUpdateSchema):
    """ Updates a project's details and handles re-assigning the manager. """
    try:
        project = get_object_or_404(Project, project_name=project_name)
        # Get clean data (only fields that were actually sent)
        update_data = payload.dict(exclude_unset=True)

        current_manager = project.site_managers.first()
        
        # --- FIX: Check if 'manager_id' is actually in the payload before acting ---
        if 'manager_id' in update_data:
            new_manager_id_str = update_data.pop('manager_id')
            new_manager = None

            if new_manager_id_str:
                new_manager = get_object_or_404(SiteManager, manager_id=new_manager_id_str)
            
            # Only swap if the manager is actually different
            if new_manager != current_manager:
                if current_manager:
                    current_manager.project = None
                    current_manager.save()
                if new_manager:
                    new_manager.project = project
                    new_manager.save()
        # -----------------------------------------------------------------------
        
        # Handle explicit unassign flag
        if payload.unassign_manager and current_manager:
             current_manager.project = None
             current_manager.save()
            
        # Handle Client ID update if present
        if 'client_id' in update_data:
            client_id = update_data.pop('client_id')
            project.client = get_object_or_404(Client, id=client_id) if client_id else None

        # Apply remaining updates (Budget, Dates, etc.)
        for attr, value in update_data.items():
            setattr(project, attr, value)
        
        project.save()
        
        # Refetch manager info for response
        final_manager = project.site_managers.first()
        manager_name = f"{final_manager.manager_name} {final_manager.manager_surname}" if final_manager else "N/A"
        manager_id = final_manager.manager_id if final_manager else None

        return 200, ProjectOutSchema(
            **project.dict(),
            client_name=project.client.company_name if project.client else "N/A",
            manager_full_name=manager_name,
            manager_id=manager_id
        )
    except (Project.DoesNotExist, Client.DoesNotExist, SiteManager.DoesNotExist) as e:
        return 404, {"message": f"Could not find object: {e}"}
    except Exception as e:
        return 400, {"message": f"An error occurred: {e}"}

@project_router.get("/my-project/", response={200: ProjectOutSchema, 404: MessageSchema})
def get_my_project(request):
    """
    Returns the project assigned to the currently authenticated site manager.
    """
    try:
        site_manager = SiteManager.objects.get(user=request.user)
        if site_manager.project:
            p = site_manager.project
            manager = p.site_managers.first()
            return 200, ProjectOutSchema(
                project_name=p.project_name,
                description=p.description,
                location=p.location,
                initiation_date=p.initiation_date,
                end_date=p.end_date,
                budget=p.budget,
                total_spending=p.total_spending,
                client_name=p.client.company_name if p.client else "N/A",
                manager_full_name=f"{manager.manager_name} {manager.manager_surname}" if manager else "N/A",
                manager_id=manager.manager_id if manager else None
            )
        return 404, {"message": "Site manager is not assigned to a project."}
    except SiteManager.DoesNotExist:
        return 404, {"message": "Site manager profile not found for this user."}


@project_router.get("/{project_name}/workflows/", response=List[WorkflowSchema])
def get_project_workflows(request, project_name: str):
    """
    Retrieve all workflows for a specific project.
    """
    project = get_object_or_404(Project, project_name=project_name)
    return Workflow.objects.filter(project=project)


@project_router.get("/dashboard/", response={200: List[ProjectDashboardSchema], 404: MessageSchema})
def list_projects_for_dashboard(request):
    """
    Provides a rich list of projects for the main dashboard view.
    """
    projects_qs = Project.objects.none()

    try:
        site_manager = SiteManager.objects.get(user=request.user)
        if site_manager.project:
            projects_qs = Project.objects.filter(project_name=site_manager.project.project_name)
    except SiteManager.DoesNotExist:
        projects_qs = Project.objects.all()
    
    projects_with_data = projects_qs.prefetch_related('workflows', 'site_managers')
    
    response_data = []
    for p in projects_with_data:
        manager = p.site_managers.first()
        response_data.append(
            ProjectDashboardSchema(
                project_name=p.project_name,
                location=p.location,
                budget=p.budget, # Schemas should handle Decimal to float
                total_spending=p.total_spending,
                manager_name=f"{manager.manager_name} {manager.manager_surname}" if manager else "N/A",
                workflow_count=p.workflows.count()
            )
        )
    return 200, response_data

