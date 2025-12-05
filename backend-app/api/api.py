from ninja_extra import NinjaExtraAPI
from ninja_jwt.controller import NinjaJWTDefaultController
from .routers.auth import AuthController, AdminAuthController
from .routers.projects import project_router
from .routers.site_managers import SiteManager_router
from .routers.workflows import workflow_router
from .routers.daily_reports import daily_reports_router
from .routers.vehicles import vehicles_router
from .routers.diesel_requests import diesel_router 
from .routers.faults import faults_router
from .routers.maintenance import maintenance_router
from .routers.finance import finance_router
from .routers.monthly_reports import reports_router 
from .routers.quotes import quotes_router
from .routers.contact import contact_router
from .routers.profile import profile_router
from .routers.dashboard import dashboard_router
from .routers.suppliers import suppliers_router
from .routers.invoices import invoices_router 
from .routers.purchase_orders import purchase_orders_router
from .routers.attendance import attendance_router
from .routers.security import security_router
from .routers.clients import clients_router
from .routers.tenders import public_tenders_router, admin_tenders_router
from .routers.users import users_router


api = NinjaExtraAPI()
api.register_controllers(NinjaJWTDefaultController) 
api.register_controllers(AuthController) # Registers at /auth
api.register_controllers(AdminAuthController)

api.add_router("/projects", project_router)
api.add_router("/site-managers", SiteManager_router)
api.add_router("/workflows", workflow_router)
api.add_router("/daily-reports", daily_reports_router)
api.add_router("/vehicles", vehicles_router)
api.add_router("/diesel-requests", diesel_router)
api.add_router("/faults", faults_router)
api.add_router("/maintenance", maintenance_router)
api.add_router("/finance", finance_router)
api.add_router("/reports", reports_router)
api.add_router("/quotes", quotes_router)
api.add_router("/contact", contact_router)
api.add_router("/profile", profile_router)
api.add_router("/dashboard", dashboard_router)
api.add_router("/suppliers", suppliers_router)
api.add_router("/invoices", invoices_router)
api.add_router("/purchase-orders", purchase_orders_router)
api.add_router("/attendance", attendance_router)
api.add_router("/security", security_router)
api.add_router("/clients", clients_router)
api.add_router("/public/tenders", public_tenders_router)
api.add_router("/tenders", admin_tenders_router)
api.add_router("/users", users_router)