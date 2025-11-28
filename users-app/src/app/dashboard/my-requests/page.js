// frontend-app/src/app/dashboard/my-requests/page.js

'use client';
import React, { useState } from 'react';
import useSWR, { mutate } from 'swr';
import { fetchMyDieselRequests, confirmDieselFill } from '@/lib/api/diesel';
import { fetchMyMaintenanceRequests, confirmMaintenanceCompletion } from '@/lib/api/maintenance'; 
import LoadingScreen from '@/components/components/LoadingScreen';
import './MyRequests.css'; 

const getStatusClass = (status) => {
    switch (status?.toLowerCase()) {
        case 'approved': return 'status-approved';
        case 'completed': return 'status-completed';
        case 'rejected': return 'status-rejected';
        case 'pending': default: return 'status-pending';
    }
};

export default function MyRequestsPage() {
    const { data: dieselRequests, error: dieselError, isLoading: isDieselLoading } = useSWR('myDieselRequests', fetchMyDieselRequests);
    const { data: maintenanceRequests, error: maintenanceError, isLoading: isMaintenanceLoading } = useSWR('myMaintenanceRequests', fetchMyMaintenanceRequests);

    // --- STATE FOR DIESEL MODAL ---
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        actual_quantity: '',
        filled_at_odometer: '',
        is_full_tank: true
    });

    // --- STATE FOR MAINTENANCE MODAL ---
    const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(false);
    const [selectedMaintenance, setSelectedMaintenance] = useState(null);
    const [isMaintenanceSubmitting, setIsMaintenanceSubmitting] = useState(false);
    // NEW: Feedback state for the modal
    const [modalFeedback, setModalFeedback] = useState({ type: '', message: '' });

    // --- DIESEL HANDLERS (Unchanged) ---
    const handleOpenConfirmModal = (req) => {
        setSelectedRequest(req);
        setFormData({
            actual_quantity: req.quantity, 
            filled_at_odometer: '',
            is_full_tank: true
        });
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedRequest(null);
        setIsSubmitting(false);
    };

    const handleSubmitConfirm = async (e) => {
        e.preventDefault();
        if (!selectedRequest) return;

        setIsSubmitting(true);
        try {
            await confirmDieselFill(selectedRequest.id, {
                actual_quantity: parseFloat(formData.actual_quantity),
                filled_at_odometer: parseFloat(formData.filled_at_odometer),
                is_full_tank: formData.is_full_tank
            });
            alert("Fill confirmed successfully!"); // You can replace this with a modal too later if you want
            mutate('myDieselRequests'); 
            handleCloseModal();
        } catch (error) {
            alert(error.message);
        } finally {
            setIsSubmitting(false);
        }
    };
    
    // --- MAINTENANCE HANDLERS ---
    const openMaintenanceModal = (req) => {
        setSelectedMaintenance(req);
        setModalFeedback({ type: '', message: '' }); // Reset feedback
        setMaintenanceModalOpen(true);
    };

    const closeMaintenanceModal = () => {
        setMaintenanceModalOpen(false);
        setSelectedMaintenance(null);
        setIsMaintenanceSubmitting(false);
        setModalFeedback({ type: '', message: '' });
    };

    const handleConfirmMaintenance = async () => {
        if (!selectedMaintenance) return;
        
        setIsMaintenanceSubmitting(true);
        setModalFeedback({ type: '', message: '' }); // Clear previous errors

        try {
            await confirmMaintenanceCompletion(selectedMaintenance.id);
            
            // Show success message IN THE MODAL
            setModalFeedback({ 
                type: 'success', 
                message: 'Maintenance successfully marked as complete. Vehicle status updated to Operational.' 
            });
            
            mutate('myMaintenanceRequests'); // Refresh the table behind the modal
            
            // Optional: Close automatically after 2 seconds, or let user click Close
            // setTimeout(closeMaintenanceModal, 2000); 

        } catch (e) {
            // Show error message IN THE MODAL
            setModalFeedback({ 
                type: 'error', 
                message: e.message || 'An error occurred while processing the request.' 
            });
        } finally {
            setIsMaintenanceSubmitting(false);
        }
    };

    if (isDieselLoading || isMaintenanceLoading) {
        return <LoadingScreen icon="bi-card-list" message="Loading Your Requests..." />;
    }

    if (dieselError || maintenanceError) {
        return <div className="container mt-4 alert alert-danger">Failed to load requests. Please try again.</div>;
    }

    return (
        <div className="container-fluid mt-4 my-requests-page">
            <h1 className="fw-bold mb-4 Requests-heading">My Submitted Requests</h1>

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
                                    <th>Vehicle</th>
                                    <th>Est. Qty (L)</th>
                                    <th>Actual (L)</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dieselRequests?.length > 0 ? (
                                    dieselRequests.map(req => (
                                        <tr key={req.id}>
                                            <td>{new Date(req.date).toLocaleDateString()}</td>
                                            <td>{req.vehicle}</td>
                                            <td>{req.quantity.toFixed(2)}</td>
                                            <td>{req.actual_quantity ? req.actual_quantity.toFixed(2) : '-'}</td>
                                            <td>
                                                <span className={`badge ${getStatusClass(req.status)}`}>
                                                    {req.status}
                                                </span>
                                            </td>
                                            <td>
                                                {req.status?.toLowerCase() === 'approved' && (
                                                    <button 
                                                        className="btn btn-sm btn-success"
                                                        onClick={() => handleOpenConfirmModal(req)}
                                                    >
                                                        <i className="bi bi-fuel-pump-fill me-1"></i> Confirm Fill
                                                    </button>
                                                )}
                                                {req.status?.toLowerCase() === 'completed' && (
                                                    <span className="text-success small">
                                                        <i className="bi bi-check-circle-fill"></i> Logged
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan="6" className="text-center">No diesel requests found.</td></tr>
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
                                    <th>Vehicle</th>
                                    <th>Type</th>
                                    <th>Cost (R)</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {maintenanceRequests?.length > 0 ? (
                                    maintenanceRequests.map(req => (
                                        <tr key={req.id}>
                                            <td>{new Date(req.maintenance_date).toLocaleDateString()}</td>
                                            <td>
                                                {req.vehicle || 'N/A'}
                                                {req.is_breakdown && <span className="badge bg-danger ms-2">Breakdown</span>}
                                            </td>
                                            <td>{req.maintenance_type}</td>
                                            <td>{req.maintenance_cost ? req.maintenance_cost.toFixed(2) : '0.00'}</td>
                                            <td>
                                                <span className={`badge ${getStatusClass(req.maintenance_status)}`}>
                                                    {req.maintenance_status}
                                                </span>
                                            </td>
                                            <td>
                                                {req.maintenance_status?.toLowerCase() === 'approved' && (
                                                    <button 
                                                        className="btn btn-sm btn-primary"
                                                        onClick={() => openMaintenanceModal(req)} 
                                                    >
                                                        <i className="bi bi-check-lg me-1"></i> Mark Done
                                                    </button>
                                                )}
                                                {req.maintenance_status?.toLowerCase() === 'completed' && (
                                                    <span className="text-success small">
                                                        <i className="bi bi-check-circle-fill"></i> Completed
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan="6" className="text-center">No maintenance requests found.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* --- CONFIRMATION MODAL FOR DIESEL --- */}
            {isModalOpen && (
                <>
                    <div className="modal-backdrop fade show"></div>
                    <div className={`modal fade show d-block`} tabIndex="-1">
                        <div className="modal-dialog">
                            <div className="modal-content">
                                <div className="modal-header bg-success text-white">
                                    <h5 className="modal-title">Confirm Diesel Refill</h5>
                                    <button type="button" className="btn-close btn-close-white" onClick={handleCloseModal}></button>
                                </div>
                                <form onSubmit={handleSubmitConfirm}>
                                    <div className="modal-body">
                                        <div className="mb-3">
                                            <label className="form-label fw-bold">Actual Litres Poured</label>
                                            <input 
                                                type="number" step="0.01" className="form-control" required
                                                value={formData.actual_quantity}
                                                onChange={e => setFormData({...formData, actual_quantity: e.target.value})}
                                            />
                                        </div>
                                        <div className="mb-3">
                                            <label className="form-label fw-bold">Current Odometer / Hour Meter</label>
                                            <input 
                                                type="number" step="0.1" className="form-control" required placeholder="e.g. 12500.5"
                                                value={formData.filled_at_odometer}
                                                onChange={e => setFormData({...formData, filled_at_odometer: e.target.value})}
                                            />
                                        </div>
                                        <div className="form-check mb-3">
                                            <input 
                                                className="form-check-input" type="checkbox" id="fullTankCheck"
                                                checked={formData.is_full_tank}
                                                onChange={e => setFormData({...formData, is_full_tank: e.target.checked})}
                                            />
                                            <label className="form-check-label" htmlFor="fullTankCheck">Tank filled to FULL</label>
                                        </div>
                                    </div>
                                    <div className="modal-footer">
                                        <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>Cancel</button>
                                        <button type="submit" className="btn btn-success" disabled={isSubmitting}>
                                            {isSubmitting ? 'Saving...' : 'Confirm Fill'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {/* --- MAINTENANCE CONFIRMATION MODAL WITH FEEDBACK --- */}
            {maintenanceModalOpen && selectedMaintenance && (
                <>
                    <div className="modal-backdrop fade show"></div>
                    <div className="modal fade show d-block" tabIndex="-1">
                        <div className="modal-dialog modal-dialog-centered">
                            <div className="modal-content">
                                <div className={`modal-header text-white ${modalFeedback.type === 'success' ? 'bg-success' : 'bg-primary'}`}>
                                    <h5 className="modal-title">
                                        {modalFeedback.type === 'success' ? (
                                            <>
                                                <i className="bi bi-check-circle-fill me-2"></i>
                                                Maintenance Complete
                                            </>
                                        ) : (
                                            <>
                                                <i className="bi bi-tools me-2"></i>
                                                Confirm Completion
                                            </>
                                        )}
                                    </h5>
                                    <button type="button" className="btn-close btn-close-white" onClick={closeMaintenanceModal}></button>
                                </div>
                                
                                <div className="modal-body">
                                    {/* --- FEEDBACK SECTION --- */}
                                    {modalFeedback.message ? (
                                        <div className={`alert ${modalFeedback.type === 'success' ? 'alert-success' : 'alert-danger'} border-0`}>
                                            <h5 className="alert-heading">{modalFeedback.type === 'success' ? 'Success!' : 'Error'}</h5>
                                            <p className="mb-0">{modalFeedback.message}</p>
                                        </div>
                                    ) : (
                                        /* --- CONFIRMATION CONTENT (Only show if no feedback yet) --- */
                                        <>
                                            <div className="alert alert-info border-0 d-flex align-items-center">
                                                <i className="bi bi-info-circle-fill fs-4 me-3"></i>
                                                <div>
                                                    <strong>Review Action:</strong><br/>
                                                    You are confirming that the maintenance for <strong>{selectedMaintenance.vehicle}</strong> is finished.
                                                </div>
                                            </div>

                                            <ul className="list-group list-group-flush mb-3">
                                                <li className="list-group-item d-flex justify-content-between align-items-center">
                                                    <span><i className="bi bi-cash-coin me-2 text-muted"></i>Final Cost Logged:</span>
                                                    <span className="fw-bold">R {selectedMaintenance.maintenance_cost?.toFixed(2)}</span>
                                                </li>
                                                <li className="list-group-item d-flex justify-content-between align-items-center">
                                                    <span><i className="bi bi-truck me-2 text-muted"></i>Vehicle Status:</span>
                                                    <span className="badge bg-success">Will become OPERATIONAL</span>
                                                </li>
                                            </ul>

                                            <p className="text-muted small mb-0">
                                                By clicking confirm, you certify that the work has been inspected and the vehicle is safe to use.
                                            </p>
                                        </>
                                    )}
                                </div>

                                <div className="modal-footer">
                                    {modalFeedback.type === 'success' ? (
                                        /* Show only Close button on Success */
                                        <button type="button" className="btn btn-secondary" onClick={closeMaintenanceModal}>
                                            Close
                                        </button>
                                    ) : (
                                        /* Show Actions otherwise */
                                        <>
                                            <button type="button" className="btn btn-secondary" onClick={closeMaintenanceModal}>
                                                Cancel
                                            </button>
                                            <button 
                                                type="button" 
                                                className="btn btn-primary" 
                                                onClick={handleConfirmMaintenance}
                                                disabled={isMaintenanceSubmitting}
                                            >
                                                {isMaintenanceSubmitting ? (
                                                    <>
                                                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                                        Processing...
                                                    </>
                                                ) : 'Confirm & Re-activate Vehicle'}
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}