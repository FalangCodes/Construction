# backend-app/api/routers/purchase_orders.py
from ninja import Router, File, UploadedFile
from typing import List, Optional
from django.shortcuts import get_object_or_404
from django.db import transaction # Import transaction
from datetime import date
from decimal import Decimal # Import Decimal

# Import Models
from ..models import (
    PurchaseOrder, POLineItem, Project, Supplier, Workflow, SiteManager
)
# Import Schemas
from ..schemas.purchase_orders import (
    PurchaseOrderSchema, PurchaseOrderCreateSchema,
    POLineItemSchema, POLineItemCreateSchema, PurchaseOrderStatusUpdateSchema
)
from ..schemas.site_managers import MessageSchema # Re-use for simple messages
from ..security import GlobalAuth # Use appropriate auth

purchase_orders_router = Router(tags=["Purchase Orders"], auth=GlobalAuth())

@purchase_orders_router.post("", response={201: PurchaseOrderSchema})
@transaction.atomic # Ensure all operations succeed or fail together
def create_purchase_order(request, payload: PurchaseOrderCreateSchema):
    """Creates a new Purchase Order and its associated line items."""
    # Validate related objects
    project = get_object_or_404(Project, project_name=payload.project_id) # Use project_name
    supplier = get_object_or_404(Supplier, id=payload.supplier_id)
    workflow = None
    if payload.workflow_id:
        workflow = get_object_or_404(Workflow, id=payload.workflow_id, project=project) # Ensure workflow belongs to project

    if not payload.line_items:
         return 400, {"message": "Purchase Order must have at least one line item."}

    # Create the main PO object
    po = PurchaseOrder.objects.create(
        project=project,
        supplier=supplier,
        workflow=workflow,
        request_date=payload.request_date or date.today(),
        notes=payload.notes or "",
        requested_by=request.user, # Assign the logged-in user
        status='pending' # Initial status
    )

    # Create line items and calculate total
    calculated_total = Decimal('0.00')
    for item_data in payload.line_items:
        line_item = POLineItem.objects.create(
            purchase_order=po,
            description=item_data.description,
            quantity=item_data.quantity,
            unit_price=item_data.unit_price
        )
        calculated_total += line_item.total_price

    # Note: total_amount is a @property now, no need to save it directly on PO model.
    # po.total_amount = calculated_total
    # po.save() # No need to save again unless other fields change

    # We need to fetch the PO again to include calculated total and line items in response
    po_with_details = PurchaseOrder.objects.prefetch_related('line_items').get(id=po.id)
    return 201, po_with_details

@purchase_orders_router.get("", response=List[PurchaseOrderSchema])
def list_purchase_orders(request, project_name: Optional[str] = None, status: Optional[str] = None):
    """Lists Purchase Orders, optionally filtered by project or status."""
    filters = {}
    if project_name:
        filters['project__project_name'] = project_name # Filter by project_name
    if status:
        filters['status'] = status

    # Filter based on user role (similar to other list endpoints)
    try:
        site_manager = SiteManager.objects.get(user=request.user)
        if site_manager.project:
            filters['project'] = site_manager.project # Filter by manager's project
            pos = PurchaseOrder.objects.filter(**filters).select_related(
                'project', 'supplier', 'requested_by'
            ).prefetch_related('line_items').order_by('-request_date')
        else:
             pos = PurchaseOrder.objects.none() # Manager with no project sees nothing
    except SiteManager.DoesNotExist:
         # Admin sees all (or filtered subset)
         pos = PurchaseOrder.objects.filter(**filters).select_related(
            'project', 'supplier', 'requested_by'
         ).prefetch_related('line_items').order_by('-request_date')

    return pos

@purchase_orders_router.get("/{po_id}", response=PurchaseOrderSchema)
def get_purchase_order(request, po_id: int):
    """Retrieves details of a specific Purchase Order."""
    po = get_object_or_404(
        PurchaseOrder.objects.select_related('project', 'supplier', 'requested_by').prefetch_related('line_items'),
        id=po_id
    )
    # Add role-based access check if needed (e.g., manager can only see POs for their project)
    return po

@purchase_orders_router.patch("/{po_id}/status", response=PurchaseOrderSchema)
@transaction.atomic
def update_purchase_order_status(request, po_id: int, payload: PurchaseOrderStatusUpdateSchema):
    """Approves or Rejects a Purchase Order."""
    po = get_object_or_404(PurchaseOrder, id=po_id)
    new_status = payload.status.lower() # Ensure lowercase

    if po.status != 'pending':
        return 400, {"message": f"Purchase Order already processed (status: {po.status})."}

    if new_status not in ['approved', 'rejected']:
        return 400, {"message": "Invalid status. Must be 'approved' or 'rejected'."}

    po.status = new_status

    # --- Logic on Approval (Optional: Update Spending Commitments) ---
    # Decide if approving a PO should *immediately* impact total_spending
    # or if spending is only recorded when the Invoice is paid.
    # For now, let's assume PO approval doesn't directly hit total_spending,
    # but links to the Invoice which *does*. Add logic here later if needed.
    # Example:
    # if new_status == 'approved':
    #     # Placeholder: Add amount to a 'committed_spending' field if you add one
    #     pass

    po.save(update_fields=['status'])

    # Refetch details for the response
    po_with_details = PurchaseOrder.objects.select_related(
        'project', 'supplier', 'requested_by'
    ).prefetch_related('line_items').get(id=po.id)
    return po_with_details


@purchase_orders_router.delete("/{po_id}", response={204: None})
def delete_purchase_order(request, po_id: int):
    """Deletes a Purchase Order (only if status is 'pending' or 'rejected')."""
    po = get_object_or_404(PurchaseOrder, id=po_id)

    if po.status == 'approved' or po.status == 'completed':
         return 400, {"message": "Cannot delete an approved or completed Purchase Order."}

    po.delete()
    return 204

@purchase_orders_router.post("/{po_id}/confirm-delivery", response={200: PurchaseOrderSchema, 400: MessageSchema})
def confirm_po_delivery(request, po_id: int, delivery_note: UploadedFile = File(...)):
    """
    Site Manager confirms goods received and uploads the Delivery Note.
    """
    po = get_object_or_404(PurchaseOrder, id=po_id)
    
    if po.status != 'approved':
        return 400, {"message": "PO must be 'Approved' before you can confirm delivery."}

    # Save the file
    po.delivery_note = delivery_note
    
    # Mark as completed (Ready for Invoicing)
    po.status = 'completed'
    po.save()
    
    # We need to refetch to ensure the schema resolves the new URL correctly
    return 200, PurchaseOrder.objects.get(id=po.id)