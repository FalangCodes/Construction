# backend-app/api/routers/vehicles.py
from ninja import Router
from typing import List, Optional
from django.shortcuts import get_object_or_404
from ..models import VehicleEquipmentList, VehicleEquipmentType, Project, ServiceRecord
from ..schemas.vehicles import (
    VehicleEquipmentSchema, VehicleEquipmentCreateSchema, VehicleEquipmentUpdateSchema,
    VehicleEquipmentTypeSchema
)
from ..security import GlobalAuth

vehicles_router = Router(tags=["Vehicles & Equipment"], auth=GlobalAuth())

# --- Vehicle/Equipment Types ---

@vehicles_router.get("/types", response=List[VehicleEquipmentTypeSchema])
def list_vehicle_types(request):
    """Lists all available vehicle/equipment types."""
    return VehicleEquipmentType.objects.all()

@vehicles_router.post("/types", response=VehicleEquipmentTypeSchema)
def create_vehicle_type(request, payload: VehicleEquipmentTypeSchema):
    """Creates a new vehicle/equipment type (Admin only)."""
    # Add permission check if needed
    try:
        # Assuming schema has 'name' field
        type_obj = VehicleEquipmentType.objects.create(name=payload.name)
        return type_obj
    except Exception as e:
         return 400, {"message": f"Could not create type: {e}"}

# --- Main Vehicle/Equipment Endpoints ---

@vehicles_router.get("", response=List[VehicleEquipmentSchema])
def list_vehicles(request):
    """Lists all vehicles/equipment with basic details."""
    # Use prefetch_related for service_history and select_related for type/project
    vehicles = VehicleEquipmentList.objects.select_related(
        'vehicle_equipment_type', 'assigned_project'
    ).prefetch_related('service_history').all()
    return vehicles

@vehicles_router.post("", response={201: VehicleEquipmentSchema})
def create_vehicle(request, payload: VehicleEquipmentCreateSchema):
    """Creates a new vehicle/equipment record."""
    # Validate type exists
    vehicle_type = get_object_or_404(VehicleEquipmentType, id=payload.vehicle_equipment_type_id)
    project = None
    if payload.assigned_project_id:
        project = get_object_or_404(Project, project_name=payload.assigned_project_id) # Use project_name

    try:
        vehicle = VehicleEquipmentList.objects.create(
            vehicle_equipment_id=payload.vehicle_equipment_id,
            vehicle_equipment_type=vehicle_type,
            assigned_project=project,
            make=payload.make,
            model=payload.model,
            year=payload.year,
            purchase_date=payload.purchase_date,
            initial_cost=payload.initial_cost,
            next_service_due_date=payload.next_service_due_date,
            is_operational=payload.is_operational if payload.is_operational is not None else True,
            notes=payload.notes
        )
        # Refetch with relations for response
        vehicle_with_details = VehicleEquipmentList.objects.select_related(
            'vehicle_equipment_type', 'assigned_project'
        ).prefetch_related('service_history').get(pk=vehicle.pk)
        return 201, vehicle_with_details
    except Exception as e: # Catch potential unique constraint errors etc.
        return 400, {"message": f"Could not create vehicle: {e}"}


@vehicles_router.get("/{vehicle_id}", response=VehicleEquipmentSchema)
def get_vehicle(request, vehicle_id: str):
    """Retrieves detailed information for a specific vehicle, including service history."""
    vehicle = get_object_or_404(
        VehicleEquipmentList.objects.select_related(
            'vehicle_equipment_type', 'assigned_project'
        ).prefetch_related('service_history__maintenance_request'), # Prefetch related request if needed
        pk=vehicle_id
    )
    return vehicle

@vehicles_router.put("/{vehicle_id}", response=VehicleEquipmentSchema)
def update_vehicle(request, vehicle_id: str, payload: VehicleEquipmentUpdateSchema):
    """Updates an existing vehicle/equipment record."""
    vehicle = get_object_or_404(VehicleEquipmentList, pk=vehicle_id)

    update_data = payload.dict(exclude_unset=True)
    project = None

    # Handle special case for clearing project assignment
    if update_data.pop('clear_assigned_project', False):
         vehicle.assigned_project = None
    elif 'assigned_project_id' in update_data:
        project_name = update_data.pop('assigned_project_id')
        if project_name:
             project = get_object_or_404(Project, project_name=project_name) # Use project_name
             vehicle.assigned_project = project
        else: # Handle explicitly setting to null if empty string is passed
             vehicle.assigned_project = None


    # Handle vehicle type change
    if 'vehicle_equipment_type_id' in update_data:
        type_id = update_data.pop('vehicle_equipment_type_id')
        vehicle_type = get_object_or_404(VehicleEquipmentType, id=type_id)
        vehicle.vehicle_equipment_type = vehicle_type

    # Apply remaining updates
    for attr, value in update_data.items():
        setattr(vehicle, attr, value)

    vehicle.save()

    # Refetch with relations for response
    vehicle_with_details = VehicleEquipmentList.objects.select_related(
        'vehicle_equipment_type', 'assigned_project'
    ).prefetch_related('service_history').get(pk=vehicle.pk)
    return vehicle_with_details


@vehicles_router.delete("/{vehicle_id}", response={204: None})
def delete_vehicle(request, vehicle_id: str):
    """Deletes a vehicle/equipment record."""
    vehicle = get_object_or_404(VehicleEquipmentList, pk=vehicle_id)
    try:
        vehicle.delete()
        return 204
    except Exception as e:
        # Handle potential protected errors if related records exist
        return 400, {"message": f"Could not delete vehicle: {e}"}