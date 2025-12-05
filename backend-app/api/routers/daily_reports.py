from ninja import Router
from typing import List
from ..security import GlobalAuth
from ..models import DailyReport, Project, Employee, Workflow
from ..schemas.daily_reports import ManagerReportGroupSchema, DailyReportDetailSchema, DailyReportCreateSchema
from django.shortcuts import get_object_or_404  
from django.contrib.auth.models import User
from itertools import groupby

daily_reports_router = Router(tags=["Daily Reports"], auth=GlobalAuth())

@daily_reports_router.post("/")
def create_daily_report(request, payload: DailyReportCreateSchema):
    try:
        manager = get_object_or_404(Employee, user=request.user)
        if not manager.assigned_project:
            return 400, {"success": False, "error": "You are not assigned to a project."}

        workflow = get_object_or_404(Workflow, id=payload.workflow_id)

        if workflow.project != manager.assigned_project:
            return 400, {"success": False, "error": "Selected workflow does not belong to your project."}

        # Create the daily report instance
        DailyReport.objects.create(
            manager=manager,
            project=manager.project,
            workflow=workflow,
            report_date=payload.report_date,
            diesel_requested=payload.diesel_requested,
            problems_encountered=payload.problems_encountered,
            milestones=payload.milestones,
            is_completed=payload.is_completed,
        )

        # --- NEW LOGIC ---
        # If the 'is_completed' checkbox is ticked, update the workflow status.
        if payload.is_completed:
            workflow.status = 'completed'
            workflow.save()
        # --- END OF NEW LOGIC ---

        return {"success": True}
    except Employee.DoesNotExist:
        return 404, {"success": False, "error": "Site manager profile not found."}
    except Workflow.DoesNotExist:
        return 404, {"success": False, "error": "Workflow not found."}
    except Exception as e:
        return 500, {"success": False, "error": str(e)}

# --- THIS IS THE UPDATED FUNCTION ---
@daily_reports_router.get("/grouped-by-manager", response=List[ManagerReportGroupSchema])
def get_reports_grouped_by_manager(request):
    try:
        # Check if the user is a SiteManager
        employee = Employee.objects.get(user=request.user)
        if employee.assigned_project:
            # If so, only fetch reports for their assigned project
            reports_qs = DailyReport.objects.filter(project=employee.assigned_project).select_related(
                "manager__user", "project", "workflow"
            ).order_by("manager__user__username")
        else:
            # No project, so no reports
            reports_qs = DailyReport.objects.none()
            
    except Employee.DoesNotExist:
        # If the user is not a SiteManager (e.g., an admin), fetch all reports
        reports_qs = DailyReport.objects.select_related(
            "manager__user", "project", "workflow"
        ).order_by("manager__user__username")

    # The rest of the grouping logic remains the same
    grouped_reports = groupby(reports_qs, key=lambda report: report.manager.user)
    
    response_data = []
    for user, reports_iterator in grouped_reports:
        reports_list = list(reports_iterator)
        
        # This try-except handles cases where a user might exist but not have an Employee profile
        try:
            manager_profile = Employee.objects.get(user=user)
            manager_name = f"{manager_profile.first_name} {manager_profile.last_name}"
        except Employee.DoesNotExist:
            manager_name = user.username # Fallback to username

        manager_group = ManagerReportGroupSchema(
            manager_id=user.id,
            manager_name=manager_name,
            report_count=len(reports_list),
            reports=[
                DailyReportDetailSchema(
                    id=report.id,
                    project_name=report.project.project_name,
                    report_date=report.report_date,
                    workflow_name=report.workflow.workflow_name,
                    diesel_requested=float(report.diesel_requested),
                    problems_encountered=report.problems_encountered,
                    milestones=report.milestones
                ) for report in reports_list
            ]
        )
        response_data.append(manager_group)

    return response_data
