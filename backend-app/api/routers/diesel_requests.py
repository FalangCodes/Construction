from typing import List
from ninja import Router
from ..security import GlobalAuth
from ..models import DieselRequest, DieselPrice, FinanceRecord, VehicleEquipmentList, SiteManager, Workflow
from ..schemas.diesel import DieselPriceUpdateSchema, DieselRequestCreateSchema, DieselRequestOut, DieselRequestSchema, DieselPriceSchema
from django.shortcuts import get_object_or_404
from django.db import transaction # 1. Import transaction
from ..signals import expense_approved # 2. Import our custom signal
from datetime import date
from collections import defaultdict

diesel_router = Router(tags=["Diesel Requests"], auth=GlobalAuth())

@diesel_router.post("/price", response=DieselPriceSchema)
def update_diesel_price(request, payload: DieselPriceUpdateSchema):
    """
    Creates a new DieselPrice entry, effectively updating the current price.
    """
    # Check if user is admin (add this if you have role checks)
    # if not request.user.is_staff:
    #     return 403, {"message": "You do not have permission to update the diesel price."}
        
    new_price = DieselPrice.objects.create(
        price_per_litre=payload.price_per_litre,
        effective_date=date.today()
    )
    return new_price

@diesel_router.get("/my-requests/", response=List[DieselRequestOut])
def list_my_diesel_requests(request):
    """
    Returns a list of all diesel requests submitted by the currently
    authenticated user.
    """
    # Filter the queryset by the logged-in user
    qs = DieselRequest.objects.filter(manager=request.user).select_related(
        "vehicle", "project"
    ).order_by("-date_requested")

    latest_price = DieselPrice.objects.order_by("-effective_date").first()
    price_per_litre = float(latest_price.price_per_litre) if latest_price else 0.0

    items: list[DieselRequestOut] = []
    for r in qs:
        vehicle_label = str(r.vehicle) if r.vehicle else "N/A"
        project_label = str(r.project) if r.project else "N/A"
        total_cost = float(r.quantity) * price_per_litre

        items.append(
            DieselRequestOut(
                id=r.id,
                date=r.date_requested,
                vehicle=vehicle_label,
                project=project_label,
                quantity=float(r.quantity),
                price=price_per_litre,
                total=total_cost,
                status=r.status.title(),
            )
        )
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
        qs = DieselRequest.objects.select_related("vehicle", "project").order_by("-date_requested")

    latest_price = DieselPrice.objects.order_by("-effective_date").first()
    price_per_litre = float(latest_price.price_per_litre) if latest_price else 0.0

    # --- MODIFIED LOGIC: Group requests by month ---
    grouped_requests = defaultdict(list)
    for r in qs:
        # Group by month and year, e.g., "October 2025"
        month_year = r.date_requested.strftime("%B %Y")
        grouped_requests[month_year].append(r)

    # --- MODIFIED LOGIC: Prepare the final list ---
    items: list[DieselRequestOut] = []
    for r in qs:
        current_total = r.quantity * latest_price
        
        items.append(
            DieselRequestOut(
                id=r.id,
                date=r.date_requested,
                vehicle=str(r.vehicle),
                project=str(r.project),
                quantity=float(r.quantity),
                status=r.status.title(),
                
                # --- ADD NEW FIELDS TO RESPONSE ---
                price_per_litre_at_approval=float(r.price_per_litre_at_approval) if r.price_per_litre_at_approval else None,
                total_cost_at_approval=float(r.total_cost_at_approval) if r.total_cost_at_approval else None,
                current_total_cost=float(current_total)
            )
        )
    return items

@diesel_router.post("/", response=DieselRequestOut)
def create_diesel_request(request, payload: DieselRequestCreateSchema):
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

        latest_price = DieselPrice.objects.order_by("-effective_date").first()
        price_per_litre = float(latest_price.price_per_litre) if latest_price else 0.0

        diesel_request = DieselRequest.objects.create(
            project=site_manager.project,
            vehicle=vehicle_instance,
            workflow=workflow_instance, # <-- Pass the workflow object here
            vehicle_equipment_type=vehicle_instance.vehicle_equipment_type,
            manager=request.user,
            quantity=payload.quantity,
            status="pending",
        )

        total_cost = float(payload.quantity) * price_per_litre

        # ... (rest of the return logic is the same)
        return DieselRequestOut(
            id=diesel_request.id,
            date=diesel_request.date_requested,
            vehicle=str(diesel_request.vehicle.vehicle_equipment_id),
            project=str(diesel_request.project.project_id),
            quantity=float(diesel_request.quantity),
            price=price_per_litre,
            total=total_cost,
            status=diesel_request.status.title(),
        )
    except SiteManager.DoesNotExist:
        return 404, {"message": "Site manager profile not found."}
    except VehicleEquipmentList.DoesNotExist:
        return 404, {"message": "Vehicle not found."}
    except Workflow.DoesNotExist:
        return 404, {"message": "Workflow not found."}

@diesel_router.post("/{request_id}/approve/", response=DieselRequestSchema)
def approve_diesel_request(request, request_id: int):
    # The transaction is no longer needed here since we only have one database write
    diesel_request = get_object_or_404(DieselRequest, id=request_id)
    
    if diesel_request.status != 'pending':
        return 400, {"message": "Request has already been processed."}

    diesel_request.status = 'approved'
    diesel_request.save()  # This will now trigger the model's save method to create the record and send the signal
    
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
    # If no price is set yet, you might want to handle that case
    if not latest_price:
        return {"price_per_litre": 0.0, "effective_date": date.today()}
    return latest_price