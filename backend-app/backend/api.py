# backend-app/api/api.py
from ninja_extra import NinjaExtraAPI
from ninja_jwt.controller import NinjaJWTDefaultController
from api.routers.auth import AuthController

from api.routers import (
    projects,
    site_managers,
    finance,
    diesel_requests,
    faults,
    maintenance,
    users,
    workflows,
)

api = NinjaExtraAPI()

# Register controllers
api.register_controllers(NinjaJWTDefaultController)  # default JWT endpoints
api.register_controllers(AuthController)  # our custom cookie-based login

# Register all routers
api.add_router("/projects/", projects.project_router)
api.add_router("/managers/", site_managers.SiteManager_router)
api.add_router("/finance/", finance.finance_router)
api.add_router("/diesel-requests/", diesel_requests.diesel_router)
api.add_router("/faults/", faults.faults_router)
api.add_router("/maintenance/", maintenance.maintenance_router)
api.add_router("/users/", users.users_router)
api.add_router("/workflows/", workflows.workflow_router)