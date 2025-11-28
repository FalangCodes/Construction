from django.shortcuts import get_object_or_404
from ninja import Router
from typing import List
from ..models import Project, SiteManager, Workflow
from ..schemas.workflows import UpdateWorkflowSchema, WorkflowDropdownSchema, WorkflowSchema, CreateWorkflowSchema
from ..security import GlobalAuth

workflow_router = Router(tags=["Workflows"], auth=GlobalAuth())

@workflow_router.get("/project-workflows/{project_name}/", response=List[WorkflowSchema]) # <--- Changed from DropdownSchema to WorkflowSchema
def list_workflows_for_project(request, project_name: str):
    """
    Get a list of all workflows for a specific project, with FULL details.
    """
    # We return the queryset directly. Ninja will use the Schema to extract all fields.
    return Workflow.objects.filter(project__project_name=project_name)

@workflow_router.get("/", response=List[WorkflowSchema]) # Added response schema
def list_workflows(request): # Added the 'request' parameter
    """
    Lists workflows.
    - Admins see all workflows.
    - Site Managers see workflows for their assigned project.
    """
    workflows_qs = Workflow.objects.select_related('project').all() # Default queryset for admin

    # --- Add role-based filtering (similar to other list endpoints) ---
    try:
        site_manager = SiteManager.objects.get(user=request.user)
        if site_manager.project:
            # Filter workflows by the manager's project
            workflows_qs = workflows_qs.filter(project=site_manager.project)
        else:
            # Manager has no project, show no workflows
            workflows_qs = Workflow.objects.none()
    except SiteManager.DoesNotExist:
        # User is not a Site Manager (admin), so use the default queryset (all workflows)
        pass

    # No need to manually build dicts, Ninja handles serialization via the schema
    return workflows_qs

@workflow_router.post("/", response=WorkflowSchema)
def create_workflow(request, payload: CreateWorkflowSchema):
    project = Project.objects.get(project_name=payload.project_name)
    workflow = Workflow.objects.create(
        project=project,
        workflow_name=payload.workflow_name,
        workflow_budget=payload.workflow_budget,
        status=payload.status,
        total_spending=0.00
    )
    return workflow

@workflow_router.put("/{workflow_id}", response=WorkflowSchema)
def update_workflow(request, workflow_id: int, payload: UpdateWorkflowSchema):
    workflow = get_object_or_404(Workflow, id=workflow_id)
    for attr, value in payload.dict(exclude_unset=True).items():
        setattr(workflow, attr, value)
    workflow.save()
    return workflow

@workflow_router.delete("/{workflow_id}", response={204: None})
def delete_workflow(request, workflow_id: int):
    workflow = get_object_or_404(Workflow, id=workflow_id)
    workflow.delete()
    return 204