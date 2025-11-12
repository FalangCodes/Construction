from ninja import Router, Schema
from typing import List
from ..security import GlobalAuth
from api.models import MaintenanceRequest, FinanceRecord, SiteManager, VehicleEquipmentList, Workflow
from django.db import transaction # 1. Import transaction
from ..signals import expense_approved # 2. Import our custom signal
from api.schemas.maintenance import MaintenanceRequestCreateSchema, MaintenanceRequestSchema

from django.shortcuts import get_object_or_404

maintenance_router = Router(auth=GlobalAuth())

@maintenance_router.get("/my-requests/", response=List[MaintenanceRequestSchema])
def list_my_maintenance_requests(request):
    """
    Returns a list of all maintenance requests submitted by the currently
    authenticated user.
    """
    # Filter the queryset by the logged-in user and order by most recent
    return MaintenanceRequest.objects.filter(manager=request.user).order_by("-maintenance_date")

@maintenance_router.post("/", response={201: Schema})
def create_maintenance_request(request, payload: MaintenanceRequestCreateSchema):
    try:
        site_manager = SiteManager.objects.get(user=request.user)
        if not site_manager.project:
            return 400, {"message": "You are not assigned to a project."}

        vehicle_instance = get_object_or_404(VehicleEquipmentList, pk=payload.vehicle_id)

        # --- THIS IS THE FIX ---
        # Fetch the workflow object using the provided ID
        workflow_instance = None
        if payload.workflow_id:
            workflow_instance = get_object_or_404(Workflow, id=payload.workflow_id)

        MaintenanceRequest.objects.create(
            manager=request.user,
            project=site_manager.project,
            vehicle=vehicle_instance,
            workflow=workflow_instance, # <-- Pass the workflow object here
            site_location=payload.site_location,
            description=payload.description,
            urgency_type=payload.urgency_type,
            maintenance_cost=payload.maintenance_cost,
            maintenance_type=payload.maintenance_type,
        )
        return 201, {"message": "Maintenance request created successfully"}
    except SiteManager.DoesNotExist:
        return 404, {"message": "Site manager profile not found."}
    except VehicleEquipmentList.DoesNotExist:
        return 404, {"message": "Vehicle not found."}
    except Workflow.DoesNotExist:
        return 404, {"message": "Workflow not found."}
    


@maintenance_router.get("/", response=List[MaintenanceRequestSchema])
def list_maintenance_requests(request):
    try:
        site_manager = SiteManager.objects.get(user=request.user)
        if site_manager.project:
            return MaintenanceRequest.objects.filter(project=site_manager.project)
        return [] # Return an empty list if the manager has no project
    except SiteManager.DoesNotExist:
        return MaintenanceRequest.objects.all()

@maintenance_router.post("/{request_id}/approve/", response=MaintenanceRequestSchema)
def approve_maintenance_request(request, request_id: int):
    maintenance_request = get_object_or_404(MaintenanceRequest, id=request_id)

    if maintenance_request.maintenance_status != 'pending':
        return 400, {"message": "Request has already been processed."}

    maintenance_request.maintenance_status = 'approved'
    maintenance_request.save() # This will trigger the model's logic
    
    return maintenance_request

@maintenance_router.post("/{request_id}/reject/", response=MaintenanceRequestSchema)
def reject_maintenance_request(request, request_id: int):
    maintenance_request = get_object_or_404(MaintenanceRequest, id=request_id)
    maintenance_request.maintenance_status = 'rejected'
    maintenance_request.save()
    return maintenance_request