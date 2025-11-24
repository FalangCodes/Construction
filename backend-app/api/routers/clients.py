from ninja import Router
from typing import List
from ..models import Client
from ..schemas.clients import ClientSchema, ClientCreateSchema
from ..security import GlobalAuth

clients_router = Router(tags=["Clients"], auth=GlobalAuth())

@clients_router.get("/", response=List[ClientSchema])
def list_clients(request):
    return Client.objects.all().order_by('company_name')

@clients_router.post("/", response=ClientSchema)
def create_client(request, payload: ClientCreateSchema):
    # FIX: Extract data and ensure 'address' is an empty string if None
    data = payload.dict()
    if data.get('address') is None:
        data['address'] = ""
        
    client = Client.objects.create(**data)
    return client