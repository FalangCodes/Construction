# backend-app/api/routers/invoices.py
from ninja import Router, File, UploadedFile
from typing import List, Optional
from django.shortcuts import get_object_or_404
from ..models import Invoice, Supplier, Project, PurchaseOrder
# --- IMPORT THE NEW PAYMENT SCHEMA ---
from ..schemas.invoices import (
    InvoiceSchema, InvoiceCreateSchema, InvoiceUpdateSchema, InvoicePaymentSchema
)
from ..schemas.site_managers import MessageSchema
from ..security import GlobalAuth
from decimal import Decimal
from datetime import date # Import date

invoices_router = Router(tags=["Invoices"], auth=GlobalAuth())

# --- (list_invoices and create_invoice remain the same as the corrected version) ---
@invoices_router.get("", response=List[InvoiceSchema])
def list_invoices(request, project_name: Optional[str] = None, supplier_id: Optional[int] = None, status: Optional[str] = None):
    filters = {}
    if project_name:
        filters['project__project_name'] = project_name
    if supplier_id:
        filters['supplier_id'] = supplier_id
    if status:
        filters['status'] = status
    invoices = Invoice.objects.filter(**filters).select_related('supplier', 'project').order_by('-invoice_date')
    return invoices

@invoices_router.post("", response={201: InvoiceSchema, 400: MessageSchema, 404: MessageSchema})
def create_invoice(request, payload: InvoiceCreateSchema):
    try:
        data = payload.dict(exclude_unset=True)
        data['supplier'] = get_object_or_404(Supplier, id=payload.supplier_id)
        data.pop('supplier_id', None)
        if payload.project_name:
            data['project'] = get_object_or_404(Project, project_name=payload.project_name)
        data.pop('project_name', None)
        if payload.purchase_order_id:
            data['purchase_order'] = get_object_or_404(PurchaseOrder, id=payload.purchase_order_id)
        data.pop('purchase_order_id', None)
        data.pop('status', None)
        invoice = Invoice.objects.create(**data)
        return 201, invoice
    except (Project.DoesNotExist, Supplier.DoesNotExist, PurchaseOrder.DoesNotExist) as e:
        return 404, {"message": f"Could not find related object: {e}"}
    except Exception as e:
        return 400, {"message": f"Could not create invoice: {e}"}

@invoices_router.get("/{invoice_id}", response={200: InvoiceSchema, 404: MessageSchema})
def get_invoice(request, invoice_id: int):
    invoice = get_object_or_404(Invoice.objects.select_related('supplier', 'project'), id=invoice_id)
    return invoice

# --- UPDATED: This endpoint now ONLY updates details ---
@invoices_router.put("/{invoice_id}", response={200: InvoiceSchema, 400: MessageSchema, 404: MessageSchema, 500: MessageSchema})
def update_invoice(request, invoice_id: int, payload: InvoiceUpdateSchema):
    """Updates an invoice's DETAILS (e.g., invoice number, dates, total, status to 'disputed')."""
    try:
        invoice = get_object_or_404(Invoice, id=invoice_id)
        update_data = payload.dict(exclude_unset=True)

        if 'supplier_id' in update_data:
            invoice.supplier = get_object_or_404(Supplier, id=update_data.pop('supplier_id'))
        if 'project_name' in update_data:
            project_name = update_data.pop('project_name')
            invoice.project = get_object_or_404(Project, project_name=project_name) if project_name else None
        if 'purchase_order_id' in update_data:
            po_id = update_data.pop('purchase_order_id')
            invoice.purchase_order = get_object_or_404(PurchaseOrder, id=po_id) if po_id else None
            
        # Special check for status: only allow setting to 'disputed' or 'unpaid' via this endpoint
        if 'status' in update_data:
            if update_data['status'].lower() in ['disputed', 'unpaid']:
                invoice.status = update_data.pop('status').lower()
            else:
                # Silently ignore other status changes (like 'paid')
                update_data.pop('status', None) 
                
        # Do not allow payment fields to be updated here
        update_data.pop('amount_paid', None)
        update_data.pop('payment_date', None)

        for attr, value in update_data.items():
            setattr(invoice, attr, value)

        invoice.save() # This triggers the simplified save() logic
        return 200, invoice
            
    except (Project.DoesNotExist, Supplier.DoesNotExist, PurchaseOrder.DoesNotExist) as e404:
         return 404, {"message": f"Could not find related object: {e404}"}
    except Exception as e:
        return 500, {"message": f"Could not update invoice: {e}"}

# --- NEW: Endpoint for recording a payment ---
@invoices_router.post("/{invoice_id}/pay", response={200: InvoiceSchema, 400: MessageSchema, 404: MessageSchema})
def record_invoice_payment(request, invoice_id: int, payload: InvoicePaymentSchema):
    """Records a new payment against an invoice."""
    try:
        invoice = get_object_or_404(Invoice, id=invoice_id)
        payment_date = payload.payment_date or date.today()
        
        # Call the new model method
        updated_invoice = invoice.record_payment(
            payment_amount=payload.new_payment_amount,
            payment_date=payment_date
        )
        return 200, updated_invoice
        
    except Invoice.DoesNotExist:
        return 404, {"message": "Invoice not found."}
    except ValueError as ve: # Catch errors from our model method
        return 400, {"message": str(ve)}
    except Exception as e:
        return 500, {"message": f"An error occurred: {e}"}


@invoices_router.delete("/{invoice_id}", response={204: None, 404: MessageSchema})
def delete_invoice(request, invoice_id: int):
    # ... (function remains the same) ...
    invoice = get_object_or_404(Invoice, id=invoice_id)
    invoice.delete()
    return 204

@invoices_router.post("/{invoice_id}/upload-file", response={200: InvoiceSchema, 400: MessageSchema, 404: MessageSchema})
def upload_invoice_file(request, invoice_id: int, file: UploadedFile = File(...)):
    # ... (function remains the same) ...
    invoice = get_object_or_404(Invoice, id=invoice_id)
    if not file.name:
         return 400, {"message": "No file provided."}
    invoice.invoice_file = file
    invoice.save(update_fields=['invoice_file'])
    return 200, invoice