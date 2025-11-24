# backend-app/api/routers/faults.py

from ninja import Router, Schema
from typing import List
from django.shortcuts import get_object_or_404
from ..security import GlobalAuth
from api.models import LoggedFault, MaintenanceRequest, Project, SiteManager, VehicleEquipmentList, User
from api.schemas.faults import FaultCreateSchema, FaultSchema, CreateMaintenanceFromFaultSchema

faults_router = Router(auth=GlobalAuth())

@faults_router.get("/", response=List[FaultSchema])
def list_faults(request):
    """
    Returns a list of all logged faults.
    """
    return LoggedFault.objects.all()

@faults_router.post("/", response={201: FaultSchema})
def create_fault(request, payload: FaultCreateSchema):
    """
    Creates a new fault log. Automatically assigns the manager's project.
    """
    # --- FIX 2: Get the SiteManager and their Project ---
    site_manager = get_object_or_404(SiteManager, user=request.user)
    
    if not site_manager.project:
        # You might want to handle this error gracefully or return a 400
        return 400, {"message": "You are not assigned to a project."}

    fault = LoggedFault.objects.create(
        manager=request.user,
        project=site_manager.project, # <--- This was missing!
        **payload.dict()
    )
    return 201, fault

@faults_router.post("/{fault_id}/escalate", response={201: Schema})
def escalate_fault_to_maintenance(request, fault_id: int, payload: CreateMaintenanceFromFaultSchema):
    """
    Creates a new Maintenance Request from an existing Logged Fault.
    """
    # 1. Get the original fault object
    logged_fault = get_object_or_404(LoggedFault, id=fault_id)

    # 2. Get the related project and vehicle objects
    project = get_object_or_404(Project, project_id=payload.project_id)
    vehicle = get_object_or_404(VehicleEquipmentList, vehicle_equipment_id=payload.vehicle_id)

    # 3. Create the new MaintenanceRequest
    MaintenanceRequest.objects.create(
        manager=logged_fault.manager,  # Use the same manager from the original fault
        vehicle=vehicle,
        project=project,
        site_location=logged_fault.site_location,
        # IMPORTANT: Format the description so we can track that it was escalated
        description=f"From Fault #{logged_fault.id}: {logged_fault.description}",
        urgency_type=payload.urgency_type,
        maintenance_cost=payload.maintenance_cost,
        maintenance_type=payload.maintenance_type,
        maintenance_status='pending'  # Default status
    )

    # 4. Return a success response
    return 201, {"message": "Maintenance request created successfully"}

@faults_router.delete("/{fault_id}", response={204: None})
def delete_fault(request, fault_id: int):
    """
    Deletes a logged fault from the database.
    """
    logged_fault = get_object_or_404(LoggedFault, id=fault_id)
    logged_fault.delete()
    # A 204 No Content response is standard for a successful delete
    return 204

