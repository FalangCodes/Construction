# backend-app/api/routers/suppliers.py
from ninja import Router
from typing import List
from django.shortcuts import get_object_or_404
from ..models import Supplier
from ..schemas.suppliers import SupplierSchema, SupplierCreateSchema, SupplierUpdateSchema
from ..schemas.site_managers import MessageSchema # Re-use for simple messages
from ..security import GlobalAuth # Assuming you want admin-only access

suppliers_router = Router(tags=["Suppliers"], auth=GlobalAuth())

@suppliers_router.get("", response=List[SupplierSchema])
def list_suppliers(request):
    """Lists all suppliers."""
    return Supplier.objects.all()

@suppliers_router.post("", response={201: SupplierSchema})
def create_supplier(request, payload: SupplierCreateSchema):
    """Creates a new supplier."""
    try:
        supplier = Supplier.objects.create(**payload.dict())
        return 201, supplier
    except Exception as e:
        # Catch potential unique constraint errors etc.
        return 400, {"message": f"Could not create supplier: {e}"}

@suppliers_router.get("/{supplier_id}", response=SupplierSchema)
def get_supplier(request, supplier_id: int):
    """Retrieves details of a specific supplier."""
    supplier = get_object_or_404(Supplier, id=supplier_id)
    return supplier

@suppliers_router.put("/{supplier_id}", response=SupplierSchema)
def update_supplier(request, supplier_id: int, payload: SupplierUpdateSchema):
    """Updates an existing supplier."""
    supplier = get_object_or_404(Supplier, id=supplier_id)
    # Update fields provided in the payload
    for attr, value in payload.dict(exclude_unset=True).items():
        setattr(supplier, attr, value)
    supplier.save()
    return supplier

@suppliers_router.delete("/{supplier_id}", response={204: None})
def delete_supplier(request, supplier_id: int):
    """Deletes a supplier."""
    supplier = get_object_or_404(Supplier, id=supplier_id)
    try:
        supplier.delete()
        return 204
    except Exception as e:
        # Handle potential protected errors if invoices/POs exist
        return 400, {"message": f"Could not delete supplier, possibly due to related records: {e}"}