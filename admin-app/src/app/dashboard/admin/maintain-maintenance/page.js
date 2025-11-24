'use client';
import React, { useState } from 'react';
import useSWR, { mutate } from 'swr';
import { fetchMaintenanceLogs, approveMaintenanceRequest, rejectMaintenanceRequest } from "@/lib/api/maintenance";

export default function MaintainMaintenancePage() {
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const { data: maintenanceLogs, error: maintenanceError, isLoading: maintenanceLoading } = useSWR('maintenance', fetchMaintenanceLogs);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");

  if (maintenanceLoading)  {return (
    <div className="d-flex flex-column align-items-center justify-content-center" style={{ height: "80vh" }}>
      <div className="spinner-border text-primary mb-3" role="status" style={{ width: "4rem", height: "4rem" }}>
        <span className="visually-hidden">Loading...</span>
      </div>
      <span style={{ fontSize: "2rem" }}>🚧</span>
      <p className="mt-2 fw-bold">Hard hats on, Under construction...</p>
    </div>
  );
}

  if (maintenanceError) return <div>Error loading maintenance logs.</div>;
  

  const handleApproveClick = (request) => {
    setSelectedRequest(request);
    setShowApproveModal(true);
  };

  const handleRejectClick = (request) => {
    setSelectedRequest(request);
    setShowRejectModal(true);
  };

const confirmApprove = async () => {
    if (!selectedRequest) return;
    setIsSubmitting(true);
    try {
      await approveMaintenanceRequest(selectedRequest.id);
      setFeedbackMessage("Request approved and finance record created successfully!");
      mutate('maintenance'); // Re-fetch data
    } catch (error) {
      setFeedbackMessage(`Error: ${error.message}`);
    } finally {
      setIsSubmitting(false);
      // Close modal after a delay or keep it open to show message
      setTimeout(() => {
        setShowApproveModal(false);
        setFeedbackMessage("");
      }, 2000);
    }
  };

  const confirmReject = async () => {
    if (!selectedRequest) return;
    setIsSubmitting(true);
    try {
      await rejectMaintenanceRequest(selectedRequest.id);
      setFeedbackMessage("Request has been rejected.");
      mutate('maintenance'); // Re-fetch data
    } catch (error) {
      setFeedbackMessage(`Error: ${error.message}`);
    } finally {
      setIsSubmitting(false);
      setTimeout(() => {
        setShowRejectModal(false);
        setFeedbackMessage("");
      }, 2000);
    }
  };

  // Toggle row for project description
  const toggleRow = (id) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  const getStatusColor = (status) => {
    if (!status) return '#6c757d';
    const normalized = status.toLowerCase();
    const colors = {
      pending: '#f0ad4e',   
      approved: '#28a745',  
      rejected: '#dc3545',  
    };
    return colors[normalized] || '#6c757d'; 
  };

  const getUrgencyColor = (urgency) => {
    if (!urgency) return '#6c757d';
    const normalized = urgency.toLowerCase();
    const colors = {
      low: '#198754',  
      medium: '#ffc107',
      high: '#d64756ff',  
      critical: '#df1b2eff', 
    };
    return colors[normalized] || '#6c757d'; 
  };

  return (
    <div className="container-fluid py-5">
      <div className="mb-4">
        <h1 className='fw-bold' style={{ borderBottom: '2px solid #dee2e6', paddingBottom: '10px',marginTop:"30px" }}>
          Maintain Maintenance Requests
        </h1>
      </div>

      <div
        className="table-responsive shadow-sm rounded-4"
        style={{
          border: '1px solid #dee2e6',
          background: 'linear-gradient(to bottom right, #ffffff, #f9fafb)',
        }}
      >
        <table className="table table-bordered align-middle mb-0">
          <thead className="table-secondary text-center">
            <tr>
              <th>Date</th>
              <th>User</th>
              <th>Type</th>
              <th>Location</th>
              <th>Urgency</th>
              <th>Status</th>
              <th>Cost</th>
              <th>Vehicle/ Equipment</th>
              <th>Project</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody className="text-center">
            {maintenanceLogs.map((request) => (
              <React.Fragment key={request.id}>
                <tr
                  onClick={() => toggleRow(request.id)}
                  style={{ cursor: 'pointer' }}
                  className={expandedRow === request.id ? 'table-active' : ''}
                >
                  <td>
                    {new Date(request.maintenance_date).toLocaleDateString('en-ZA')}
                    <br />
                    <small className="text-muted">
                        {new Date(request.maintenance_date).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}
                    </small>
                  </td>
                  <td>{request.manager_name}</td>
                  <td>{request.maintenance_type}</td>
                  <td>{request.site_location}</td>
                  <td className="fw-semibold" style={{ color: getUrgencyColor(request.urgency_type) }}>
                    {request.urgency_type}
                  </td>
                  <td className="fw-semibold" style={{ color: getStatusColor(request.maintenance_status) }}>
                    {request.maintenance_status}
                  </td>
                  <td>R {request.maintenance_cost.toFixed(2)}</td>
                  <td>{request.vehicle}</td>
                  <td>{request.project_name}</td>
                  <td>
                    {request.maintenance_status?.toLowerCase() === 'pending' ? (
                      <div className="d-flex justify-content-center gap-2">
                        <button
                          className="btn btn-sm btn-success d-inline-flex align-items-center shadow-sm"
                          style={{ fontSize: '0.85rem', gap: '6px', padding: '4px 10px' }}
                          onClick={(e) => { e.stopPropagation(); handleApproveClick(request); }}
                        >
                          <i className="bi bi-check-circle" style={{ fontSize: '1rem' }}></i>
                          Approve
                        </button>
                        <button
                          className="btn btn-sm btn-danger d-inline-flex align-items-center shadow-sm"
                          style={{ fontSize: '0.85rem', gap: '6px', padding: '4px 10px' }}
                          onClick={(e) => { e.stopPropagation(); handleRejectClick(request); }}
                        >
                          <i className="bi bi-x-circle" style={{ fontSize: '1rem' }}></i>
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-muted text-xs">No actions available</span>
                    )}
                  </td>
                </tr>
                {expandedRow === request.id && (
                  <tr className="table-light">
                    <td colSpan="10" className="p-3 text-start">
                      <strong>Maintenance Description:</strong>
                      <p style={{ marginTop: '0.5rem', color: '#495057' }}>
                        {request.description || 'No description available for this project.'}
                      </p>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {/* Approve Confirmation Modal */}
      <div className={`modal fade ${showApproveModal ? 'show d-block' : ''}`} tabIndex="-1" style={{ backgroundColor: showApproveModal ? 'rgba(0,0,0,0.5)' : 'transparent' }}>
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header bg-success text-white">
              <h5 className="modal-title">Confirm Approval</h5>
              <button type="button" className="btn-close btn-close-white" onClick={() => setShowApproveModal(false)}></button>
            </div>
            <div className="modal-body">
              {feedbackMessage ? (
                <div className="alert alert-success">{feedbackMessage}</div>
              ) : (
                <></>
              )}
              <p>Are you sure you want to approve this maintenance request?</p>
              <div className="row">
                
                <div className="col-md-6">
                  <p><strong>Date:</strong> {new Date(selectedRequest?.maintenance_date).toLocaleDateString('en-ZA')}</p>
                  <p><strong>User:</strong> {selectedRequest?.manager_name}</p>
                  <p><strong>Type:</strong> {selectedRequest?.maintenance_type}</p>
                  <p><strong>Location:</strong> {selectedRequest?.site_location}</p>
                </div>
                <div className="col-md-6">
                  <p><strong>Urgency:</strong> <span style={{ color: getUrgencyColor(selectedRequest?.urgency_type) }}>{selectedRequest?.urgency_type}</span></p>
                  <p><strong>Vehicle:</strong> {selectedRequest?.vehicle}</p>
                  <p><strong>Project:</strong> {selectedRequest?.project_name}</p>
                  <p><strong>Cost:</strong> R{selectedRequest?.maintenance_cost}</p>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>
                {feedbackMessage ? 'Close' : 'Cancel'}
              </button>
              <button type="button" className="btn btn-success" onClick={confirmApprove}>
                {isSubmitting ? 'Approving...' : 'Confirm Approval'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Reject Confirmation Modal */}
      <div className={`modal fade ${showRejectModal ? 'show d-block' : ''}`} tabIndex="-1" style={{ backgroundColor: showRejectModal ? 'rgba(0,0,0,0.5)' : 'transparent' }}>
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header bg-danger text-white">
              <h5 className="modal-title">Confirm Rejection</h5>
              <button type="button" className="btn-close btn-close-white" onClick={() => setShowRejectModal(false)}></button>
            </div>
            <div className="modal-body">
              {feedbackMessage ? (
                <div className="alert alert-success">{feedbackMessage}</div>
              ) : (
                <></>
              )}
              <p>Are you sure you want to reject this maintenance request?</p>
              <div className="row">
                <div className="col-md-6">
                  <p><strong>Date:</strong> {selectedRequest?.maintenance_date}</p>
                  <p><strong>User:</strong> {selectedRequest?.manager_name}</p>
                  <p><strong>Type:</strong> {selectedRequest?.maintenance_type}</p>
                  <p><strong>Location:</strong> {selectedRequest?.site_location}</p>
                </div>
                <div className="col-md-6">
                  <p><strong>Urgency:</strong> <span style={{ color: getUrgencyColor(selectedRequest?.urgency_type) }}>{selectedRequest?.urgency_type}</span></p>
                  <p><strong>Vehicle:</strong> {selectedRequest?.vehicle}</p>
                  <p><strong>Project:</strong> {selectedRequest?.project_name}</p>
                  <p><strong>Cost:</strong> R{selectedRequest?.maintenance_cost}</p>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-danger" onClick={confirmReject}>
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
