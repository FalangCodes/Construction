# backend-app/api/routers/tenders.py
from ninja import Router, File, UploadedFile, Form
from typing import List
from datetime import date
from ..models import Tender
from ..schemas.tenders import TenderCreateSchema, TenderOutSchema
from ..security import GlobalAuth
from django.shortcuts import get_object_or_404

# PUBLIC: Anyone can see this
public_tenders_router = Router(tags=["Tenders (Public)"])

@public_tenders_router.get("/active", response=List[TenderOutSchema])
def list_active_tenders(request):
    today = date.today()
    # Filter: Closing Date must be greater than or equal to Today
    return Tender.objects.filter(closing_date__gte=today).order_by('closing_date')

# ADMIN: Only staff can use this
admin_tenders_router = Router(tags=["Tenders (Admin)"], auth=GlobalAuth())

@admin_tenders_router.post("/", response=TenderOutSchema)
def create_tender(request, payload: TenderCreateSchema = Form(...), document: UploadedFile = File(...)):
    return Tender.objects.create(
        title=payload.title,
        description=payload.description,
        closing_date=payload.closing_date,
        document=document
    )

@admin_tenders_router.delete("/{tender_id}")
def delete_tender(request, tender_id: int):
    tender = get_object_or_404(Tender, id=tender_id)
    tender.delete()
    return {"success": True}