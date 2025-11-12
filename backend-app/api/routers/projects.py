# backend-app/api/routers/projects.py

from django.db import router
from ninja import Router
from typing import List, Optional
import json
from django.http import HttpRequest
from django.shortcuts import get_object_or_404
# Make sure to import all the models you need
from ..models import Project, SiteManager, Workflow, Client
# Update the schema imports as well to match any changes
from ..schemas.projects import ProjectCreateSchema, ProjectDashboardSchema, ProjectOutSchema, ProjectUpdateSchema
from ..schemas.workflows import WorkflowSchema
from ..schemas.site_managers import MessageSchema
from ..security import GlobalAuth


project_router = Router(tags=["Projects"], auth=GlobalAuth())

@project_router.get("/", response=List[ProjectOutSchema])
def list_projects(request):
    """
    Returns a list of projects.
    - Admins see all projects.
    - Site Managers see only their assigned project.
    """
    projects_qs = Project.objects.none() # Start with an empty queryset

    try:
        # Check if the logged-in user is a Site Manager
        site_manager = SiteManager.objects.get(user=request.user)
        if site_manager.project:
            # If they have a project, fetch only that one
            # --- FIXED: Removed .select_related('manager') ---
            projects_qs = Project.objects.filter(pk=site_manager.project.pk)
        # If manager has no project, queryset remains empty (correct)

    except SiteManager.DoesNotExist:
        # If the user is not a Site Manager (i.e., an admin), fetch all projects
        # --- FIXED: Removed .select_related('manager') ---
        projects_qs = Project.objects.all()

    # The to_dict method is now outdated because the model has changed significantly.
    # We will build the response manually.
    response_data = []
    # Use prefetch_related for efficiency to get managers
    for p in projects_qs.prefetch_related('site_managers'):
        manager = p.site_managers.first() # Get the first assigned manager
        response_data.append({
            "project_name": p.project_name,
            "manager_name": f"{manager.manager_name} {manager.manager_surname}" if manager else "N/A",
            "manager_id": manager.manager_id if manager else None,
            "initiation_date": p.initiation_date,
            "end_date": p.end_date,
            "location": p.location,
            "budget": p.budget,
            "total_spending": p.total_spending,
            "description": p.description,
            "client_name": p.client.company_name if p.client else "N/A"
        })

    return response_data


# NOTE: Your create_project and update_project logic will need significant updates
# to handle the new relationships (e.g., creating/linking Clients).
# Let's focus on fixing the GET requests first.

@project_router.post("", response={201: ProjectOutSchema})
def create_project(request, data: ProjectCreateSchema):
    # This function needs refactoring to work with the new models.
    # For now, let's ensure it doesn't crash.
    # We need to handle creating/finding a Client, and assigning managers differently.

    # Placeholder logic - this will need to be properly implemented
    client, _ = Client.objects.get_or_create(company_name=data.dict().get("client_name", "Default Client"), defaults={'contact_person_name': 'N/A', 'contact_email': 'default@example.com'})
    
    project = Project.objects.create(
        project_name=data.project_name,
        client=client,
        location=data.location,
        budget=data.budget,
        description=data.description,
        initiation_date=data.initiation_date,
        end_date=data.end_date
    )
    
    if data.manager_id:
        try:
            manager = SiteManager.objects.get(manager_id=data.manager_id)
            manager.project = project
            manager.save()
        except SiteManager.DoesNotExist:
            pass # Handle error if manager not found

    return project


@project_router.get("/my-project/", response=Optional[ProjectOutSchema], auth=GlobalAuth())
def get_my_project(request):
    """
    Returns the project assigned to the currently authenticated site manager.
    """
    try:
        site_manager = SiteManager.objects.get(user=request.user)
        if site_manager.project:
            p = site_manager.project
            manager = p.site_managers.first()
            return {
                "project_name": p.project_name,
                "manager_name": f"{manager.manager_name} {manager.manager_surname}" if manager else "N/A",
                "manager_id": manager.manager_id if manager else None,
                "initiation_date": p.initiation_date,
                "end_date": p.end_date,
                "location": p.location,
                "budget": p.budget,
                "total_spending": p.total_spending,
                "description": p.description,
                "client_name": p.client.company_name if p.client else "N/A"
            }
        return None
    except SiteManager.DoesNotExist:
        return 404, {"message": "Site manager profile not found for this user."}


@project_router.get("/{project_name}/workflows/", response=List[WorkflowSchema])
def get_project_workflows(request, project_name: str):
    """
    Retrieve all workflows for a specific project.
    """
    # Look up by project_name now, not project_id
    project = get_object_or_404(Project, project_name=project_name)
    return Workflow.objects.filter(project=project)


@project_router.get("/dashboard/", response=List[ProjectDashboardSchema], auth=GlobalAuth())
def list_projects_for_dashboard(request):
    """
    Provides a rich list of projects for the main dashboard view.
    """
    projects_qs = Project.objects.none()

    try:
        site_manager = SiteManager.objects.get(user=request.user)
        if site_manager.project:
            projects_qs = Project.objects.filter(pk=site_manager.project.pk).prefetch_related('workflows', 'site_managers')
    except SiteManager.DoesNotExist:
        projects_qs = Project.objects.all().prefetch_related('workflows', 'site_managers')
    
    response_data = []
    for p in projects_qs:
        manager_instance = p.site_managers.first()
        manager_full_name = "N/A"
        if manager_instance:
             manager_full_name = f"{manager_instance.manager_name} {manager_instance.manager_surname}"

        response_data.append(
            {
                "project_name": p.project_name,
                "location": p.location,
                "budget": float(p.budget),
                "total_spending": float(p.total_spending),
                "manager_name": manager_full_name,
                "workflow_count": p.workflows.count()
            }
        )
    return response_data