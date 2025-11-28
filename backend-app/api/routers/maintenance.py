# backend-app/api/routers/maintenance.py
from ninja import Router, Schema
from typing import List
from ..security import GlobalAuth
from api.models import MaintenanceRequest, FinanceRecord, SiteManager, VehicleEquipmentList, Workflow
from django.db import transaction
from ..schemas.maintenance import MaintenanceRequestCreateSchema, MaintenanceRequestSchema
from ..schemas.site_managers import MessageSchema # Import for standard responses

from django.shortcuts import get_object_or_404

maintenance_router = Router(tags=["Maintenance"], auth=GlobalAuth())

@maintenance_router.get("/my-requests/", response=List[MaintenanceRequestSchema])
def list_my_maintenance_requests(request):
    """
    Returns a list of all maintenance requests submitted by the currently
    authenticated user.
    """
    return MaintenanceRequest.objects.filter(manager=request.user).order_by("-maintenance_date")

@maintenance_router.post("/", response={201: MaintenanceRequestSchema, 400: MessageSchema, 404: MessageSchema})
def create_maintenance_request(request, payload: MaintenanceRequestCreateSchema):
    try:
        site_manager = SiteManager.objects.get(user=request.user)
        if not site_manager.project:
            return 400, {"message": "You are not assigned to a project."}

        vehicle_instance = get_object_or_404(VehicleEquipmentList, pk=payload.vehicle_id)

        workflow_instance = None
        if payload.workflow_id:
            workflow_instance = get_object_or_404(Workflow, id=payload.workflow_id)

        mr = MaintenanceRequest.objects.create(
            manager=request.user,
            project=site_manager.project,
            vehicle=vehicle_instance,
            workflow=workflow_instance,
            site_location=payload.site_location,
            description=payload.description,
            urgency_type=payload.urgency_type,
            maintenance_cost=payload.maintenance_cost,
            maintenance_type=payload.maintenance_type,
            is_breakdown=payload.is_breakdown # --- HANDLE NEW FIELD ---
        )
        
        # We need to manually construct the schema response or let Ninja do it from the model
        return 201, mr

    except SiteManager.DoesNotExist:
        return 404, {"message": "Site manager profile not found."}
    except VehicleEquipmentList.DoesNotExist:
        return 404, {"message": "Vehicle not found."}
    except Workflow.DoesNotExist:
        return 404, {"message": "Workflow not found."}
    except Exception as e:
        return 400, {"message": f"Error: {str(e)}"}

@maintenance_router.post("/{request_id}/confirm-completion/", response={200: MessageSchema, 400: MessageSchema})
def confirm_maintenance_completion(request, request_id: int):
    """
    Site Manager confirms the maintenance job is done.
    Triggers the Finance Record creation AND marks vehicle as Operational.
    """
    mr = get_object_or_404(MaintenanceRequest, id=request_id)
    
    if mr.maintenance_status != 'approved':
        return 400, {"message": "Request must be 'Approved' before it can be completed."}
        
    # 1. Update Status (Triggers Finance Logic in models.py)
    mr.maintenance_status = 'completed'
    mr.save() 
    
    # 2. AUTOMATION: Trust the manager and re-enable the vehicle
    if not mr.vehicle.is_operational:
        mr.vehicle.is_operational = True
        mr.vehicle.save(update_fields=['is_operational'])
    
    return 200, {"message": "Maintenance confirmed. Vehicle is now marked as Operational."}

@maintenance_router.get("/", response=List[MaintenanceRequestSchema])
def list_maintenance_requests(request):
    try:
        site_manager = SiteManager.objects.get(user=request.user)
        if site_manager.project:
            return MaintenanceRequest.objects.filter(project=site_manager.project).order_by("-maintenance_date")
        return []
    except SiteManager.DoesNotExist:
        return MaintenanceRequest.objects.all().order_by("-maintenance_date")

@maintenance_router.post("/{request_id}/approve/", response=MaintenanceRequestSchema)
def approve_maintenance_request(request, request_id: int):
    maintenance_request = get_object_or_404(MaintenanceRequest, id=request_id)

    if maintenance_request.maintenance_status != 'pending':
        return 400, {"message": "Request has already been processed."}

    maintenance_request.maintenance_status = 'approved'
    maintenance_request.save()
    
    return maintenance_request

@maintenance_router.post("/{request_id}/reject/", response=MaintenanceRequestSchema)
def reject_maintenance_request(request, request_id: int):
    maintenance_request = get_object_or_404(MaintenanceRequest, id=request_id)
    maintenance_request.maintenance_status = 'rejected'
    maintenance_request.save()
    return maintenance_request