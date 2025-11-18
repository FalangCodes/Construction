# backend-app/api/routers/diesel_requests.py
from typing import List
from ninja import Router
from ..security import GlobalAuth
from ..models import DieselRequest, DieselPrice, FinanceRecord, VehicleEquipmentList, SiteManager, Workflow
# Import the updated schemas
from ..schemas.diesel import (
    DieselPriceUpdateSchema, DieselRequestCreateSchema, DieselRequestOut, 
    DieselRequestSchema, DieselPriceSchema
)
from ..schemas.site_managers import MessageSchema
from django.shortcuts import get_object_or_404
from decimal import Decimal
from datetime import date

diesel_router = Router(tags=["Diesel Requests"], auth=GlobalAuth())

@diesel_router.post("/price", response=DieselPriceSchema)
def update_diesel_price(request, payload: DieselPriceUpdateSchema):
    """
    Creates a new DieselPrice entry.
    """
    if not request.user.is_staff:
        return 403, {"message": "Permission denied."}

    new_price = DieselPrice.objects.create(
        price_per_litre=payload.price_per_litre,
        effective_date=date.today()
    )
    return new_price

@diesel_router.get("/my-requests/", response=List[DieselRequestOut])
def list_my_diesel_requests(request):
    """
    Returns a list of diesel requests for the logged-in user.
    """
    qs = DieselRequest.objects.filter(manager=request.user).select_related(
        "vehicle", "project"
    ).order_by("-date_requested")

    latest_price_obj = DieselPrice.objects.order_by("-effective_date").first()
    latest_price = latest_price_obj.price_per_litre if latest_price_obj else Decimal('0.00')

    items = []
    for r in qs:
        current_total = r.quantity * latest_price
        items.append(DieselRequestOut(
            id=r.id,
            date=r.date_requested,
            vehicle=str(r.vehicle),
            project=r.project.project_name, # Fix: Use project_name
            quantity=float(r.quantity),
            status=r.status.title(),
            price_per_litre_at_approval=float(r.price_per_litre_at_approval) if r.price_per_litre_at_approval else None,
            total_cost_at_approval=float(r.total_cost_at_approval) if r.total_cost_at_approval else None,
            current_total_cost=float(current_total)
        ))
    return items


@diesel_router.get("/", response=List[DieselRequestOut])
def list_diesel_requests(request):
    try:
        site_manager = SiteManager.objects.get(user=request.user)
        if site_manager.project:
            qs = DieselRequest.objects.filter(project=site_manager.project).select_related("vehicle", "project").order_by("-date_requested")
        else:
            qs = DieselRequest.objects.none()
    except SiteManager.DoesNotExist:
        # Admin sees all
        qs = DieselRequest.objects.select_related("vehicle", "project").order_by("-date_requested")

    latest_price_obj = DieselPrice.objects.order_by("-effective_date").first()
    latest_price = latest_price_obj.price_per_litre if latest_price_obj else Decimal('0.00')

    items = []
    for r in qs:
        current_total = r.quantity * latest_price
        items.append(DieselRequestOut(
            id=r.id,
            date=r.date_requested,
            vehicle=str(r.vehicle),
            project=r.project.project_name, # Fix: Use project_name
            quantity=float(r.quantity),
            status=r.status.title(),
            price_per_litre_at_approval=float(r.price_per_litre_at_approval) if r.price_per_litre_at_approval else None,
            total_cost_at_approval=float(r.total_cost_at_approval) if r.total_cost_at_approval else None,
            current_total_cost=float(current_total)
        ))
    return items

@diesel_router.post("/", response={201: DieselRequestOut, 400: MessageSchema, 404: MessageSchema})
def create_diesel_request(request, payload: DieselRequestCreateSchema):
    try:
        site_manager = SiteManager.objects.get(user=request.user)
        if not site_manager.project:
            return 400, {"message": "You are not assigned to a project."}

        vehicle_instance = get_object_or_404(VehicleEquipmentList, pk=payload.vehicle_id)
        
        workflow_instance = None
        if payload.workflow_id:
            workflow_instance = get_object_or_404(Workflow, id=payload.workflow_id)

        # Create the request
        diesel_request = DieselRequest.objects.create(
            project=site_manager.project,
            vehicle=vehicle_instance,
            workflow=workflow_instance,
            manager=request.user,
            quantity=payload.quantity,
            status="pending",
        )

        # Calculate estimated cost for the response
        latest_price_obj = DieselPrice.objects.order_by("-effective_date").first()
        latest_price = latest_price_obj.price_per_litre if latest_price_obj else Decimal('0.00')
        
        # --- FIX: Convert quantity to Decimal for the calculation ---
        # Use str() to ensure safe float conversion
        total_cost = Decimal(str(diesel_request.quantity)) * latest_price
        # -----------------------------------------------------------

        return 201, DieselRequestOut(
            id=diesel_request.id,
            date=diesel_request.date_requested,
            vehicle=str(diesel_request.vehicle),
            project=diesel_request.project.project_name,
            quantity=float(diesel_request.quantity),
            status=diesel_request.status.title(),
            current_total_cost=float(total_cost)
        )

    except SiteManager.DoesNotExist:
        return 404, {"message": "Site manager profile not found."}
    except VehicleEquipmentList.DoesNotExist:
        return 404, {"message": "Vehicle not found."}
    except Workflow.DoesNotExist:
        return 404, {"message": "Workflow not found."}
    except Exception as e:
        return 400, {"message": f"An error occurred: {e}"}

@diesel_router.post("/{request_id}/approve/", response=DieselRequestSchema)
def approve_diesel_request(request, request_id: int):
    diesel_request = get_object_or_404(DieselRequest, id=request_id)
    
    if diesel_request.status != 'pending':
        return 400, {"message": "Request has already been processed."}

    diesel_request.status = 'approved'
    diesel_request.save() # Model save() handles price locking and finance records
    
    return diesel_request

@diesel_router.post("/{request_id}/reject/", response=DieselRequestSchema)
def reject_diesel_request(request, request_id: int):
    diesel_request = get_object_or_404(DieselRequest, id=request_id)
    diesel_request.status = 'rejected'
    diesel_request.save()
    return diesel_request

@diesel_router.get("/diesel-price/", response=DieselPriceSchema)
def get_latest_diesel_price(request):
    latest_price = DieselPrice.objects.order_by("-effective_date").first()
    if not latest_price:
        return {"price_per_litre": 0.0, "effective_date": date.today()}
    return latest_price