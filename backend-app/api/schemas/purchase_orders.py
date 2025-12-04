# backend-app/api/schemas/purchase_orders.py
from ninja import Schema
from typing import Optional, List
from datetime import date
from decimal import Decimal # Import Decimal

# Schema for a single line item within a PO (Input for creation)
class POLineItemCreateSchema(Schema):
    description: str
    quantity: Decimal = Decimal('1.00') # Use Decimal, default to 1
    unit_price: Decimal

# Schema for displaying a single line item (Output)
class POLineItemSchema(Schema):
    id: int
    description: str
    quantity: Decimal
    unit_price: Decimal
    total_price: Decimal # This will be calculated

# Schema for creating a new Purchase Order
class PurchaseOrderCreateSchema(Schema):
    project_id: str # The project identifier (project_name in your case)
    supplier_id: int
    workflow_id: Optional[int] = None
    request_date: Optional[date] = None # Defaults to today on the server if not provided
    notes: Optional[str] = None
    # Expect a list of line items matching the input schema
    line_items: List[POLineItemCreateSchema]

# Schema for displaying a Purchase Order (Output)
class PurchaseOrderSchema(Schema):
    id: int
    project_id: str # Changed to project_name
    workflow_id: Optional[int] = None
    supplier_id: int
    delivery_note_url: Optional[str] = None
    supplier_name: str # Add supplier name
    request_date: date
    total_amount: Decimal # Calculated total
    status: str
    requested_by_id: Optional[int] = None
    requested_by_username: Optional[str] = None # Add username
    notes: Optional[str] = None
    # Include the list of detailed line items
    line_items: List[POLineItemSchema]

    @staticmethod
    def resolve_project_id(obj):
        return obj.project.project_name if obj.project else "N/A" # Use project_name

    @staticmethod
    def resolve_supplier_name(obj):
        return obj.supplier.name if obj.supplier else "N/A"

    @staticmethod
    def resolve_requested_by_username(obj):
        return obj.requested_by.username if obj.requested_by else "N/A"
    
    @staticmethod
    def resolve_delivery_note_url(obj):
        if obj.delivery_note:
            return obj.delivery_note.url
        return None

# Schema specifically for updating the status (approve/reject)
class PurchaseOrderStatusUpdateSchema(Schema):
    status: str # Expect 'approved' or 'rejected'