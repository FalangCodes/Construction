// frontend-app/src/app/dashboard/my-requests/page.js

'use client';
import React from 'react';
import useSWR from 'swr';
import { fetchMyDieselRequests } from '@/lib/api/diesel';
import { fetchMyMaintenanceRequests } from '@/lib/api/maintenance';
import LoadingScreen from '@/components/components/LoadingScreen';
import './MyRequests.css'; // We will create this CSS file

// Helper to get a color class based on status
const getStatusClass = (status) => {
    switch (status?.toLowerCase()) {
        case 'approved':
            return 'status-approved';
        case 'rejected':
            return 'status-rejected';
        case 'pending':
        default:
            return 'status-pending';
    }
};

export default function MyRequestsPage() {
    // Fetch data for both types of requests
    const { data: dieselRequests, error: dieselError, isLoading: isDieselLoading } = useSWR('myDieselRequests', fetchMyDieselRequests);
    const { data: maintenanceRequests, error: maintenanceError, isLoading: isMaintenanceLoading } = useSWR('myMaintenanceRequests', fetchMyMaintenanceRequests);

    if (isDieselLoading || isMaintenanceLoading) {
        return <LoadingScreen icon="bi-card-list" message="Loading Your Requests..." />;
    }

    if (dieselError || maintenanceError) {
        return <div className="container mt-4 alert alert-danger">Failed to load requests. Please try again.</div>;
    }

    return (
        <div className="container-fluid mt-4 my-requests-page">
            <h1 className="fw-bold mb-4 Requests-heading ">My Submitted Requests</h1>

            {/* --- DIESEL REQUESTS TABLE --- */}
            <div className="card shadow-sm mb-4">
                <div className="card-header">
                    <h4 className="mb-0">Diesel Requests</h4>
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-hover table-bordered align-middle">
                            <thead className="table-secondary">
                                <tr>
                                    <th>Date</th>
                                    <th>Project</th>
                                    <th>Vehicle</th>
                                    <th>Quantity (L)</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dieselRequests?.length > 0 ? (
                                    dieselRequests.map(req => (
                                        <tr key={req.id}>
                                            <td>{new Date(req.date).toLocaleDateString()}</td>
                                            <td>{req.project}</td>
                                            <td>{req.vehicle}</td>
                                            <td>{req.quantity.toFixed(2)}</td>
                                            <td>
                                                <span className={`badge ${getStatusClass(req.status)}`}>
                                                    {req.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="5" className="text-center">You have not submitted any diesel requests.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* --- MAINTENANCE REQUESTS TABLE --- */}
            <div className="card shadow-sm">
                <div className="card-header">
                    <h4 className="mb-0">Maintenance Requests</h4>
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle table-bordered">
                            <thead className="table-secondary">
                                <tr>
                                    <th>Date</th>
                                    <th>Project</th>
                                    <th>Vehicle</th>
                                    <th>Type</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {maintenanceRequests?.length > 0 ? (
                                    maintenanceRequests.map(req => (
                                        <tr key={req.id}>
                                            <td>{new Date(req.maintenance_date).toLocaleDateString()}</td>
                                            <td>{req.project_name}</td>
                                            <td>{req.vehicle || 'N/A'}</td>
                                            <td>{req.maintenance_type}</td>
                                            <td>
                                                <span className={`badge ${getStatusClass(req.maintenance_status)}`}>
                                                    {req.maintenance_status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="5" className="text-center">You have not submitted any maintenance requests.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}