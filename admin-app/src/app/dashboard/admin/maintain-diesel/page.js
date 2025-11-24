// frontend-app/src/app/dashboard/admin/maintain-diesel/page.js
"use client";
import React, { useState, useMemo } from "react";
import useSWR, { mutate } from "swr";
import { fetchDieselRequests, approveDieselRequest, rejectDieselRequest, fetchLatestDieselPrice } from "@/lib/api/diesel";
import LoadingScreen from '@/components/components/LoadingScreen';
import './maintain-diesel.css'; 
import "../maintain-finance/finance.css"

export default function MaintainDieselPage() {
    const { data: dieselRequests, error: requestsError, isLoading: requestsLoading } = useSWR("dieselRequests", fetchDieselRequests);
    const { data: dieselPriceData, error: priceError, isLoading: priceLoading } = useSWR("dieselPrice", fetchLatestDieselPrice);

    const [selectedRequest, setSelectedRequest] = useState(null);
    const [modalAction, setModalAction] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [feedbackMessage, setFeedbackMessage] = useState("");
    const [searchTerm, setSearchTerm] = useState(""); // --- NEW: State for the search term

    // --- NEW: Memoized filtering and grouping logic ---
    const groupedAndFilteredRequests = useMemo(() => {
        if (!dieselRequests) return {};

        // 1. Filter the requests based on the search term
        const filtered = dieselRequests.filter(req =>
            req.project.toLowerCase().includes(searchTerm.toLowerCase()) ||
            req.vehicle.toLowerCase().includes(searchTerm.toLowerCase()) ||
            req.status.toLowerCase().includes(searchTerm.toLowerCase())
        );

        // 2. Group the filtered requests by month
        const grouped = filtered.reduce((acc, req) => {
            const month = new Date(req.date).toLocaleString('default', { month: 'long', year: 'numeric' });
            if (!acc[month]) {
                acc[month] = [];
            }
            acc[month].push(req);
            return acc;
        }, {});

        return grouped;
    }, [dieselRequests, searchTerm]);


    const handleActionClick = (request, action) => {
        setSelectedRequest(request);
        setModalAction(action);
        setFeedbackMessage("");
    };

    const handleCloseModal = () => {
        setSelectedRequest(null);
        setModalAction(null);
    };

    const handleConfirmAction = async () => {
        if (!selectedRequest || !modalAction) return;
        setIsSubmitting(true);
        try {
            if (modalAction === 'approve') {
                await approveDieselRequest(selectedRequest.id);
                setFeedbackMessage("Request approved and finance record created successfully!");
            } else if (modalAction === 'reject') {
                await rejectDieselRequest(selectedRequest.id);
                setFeedbackMessage("Request has been rejected.");
            }
            mutate("dieselRequests");
        } catch (error) {
            console.error(`Error ${modalAction}ing request:`, error);
            setFeedbackMessage(`Error: ${error.message}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (requestsLoading || priceLoading) {
        return <LoadingScreen icon="bi-fuel-pump" message="Preparing Diesel Requests.." />;
    }

    if (requestsError) return <div>Error fetching requests: {requestsError.message}</div>;
    if (priceError) return <div>Error fetching diesel price: {priceError.message}</div>;

    const latestPrice = dieselPriceData?.price_per_litre || 0;
    const priceDate = dieselPriceData?.effective_date || 'N/A';
    const monthOrder = Object.keys(groupedAndFilteredRequests).sort((a, b) => new Date(b) - new Date(a));

    return (
        <div className="container-fluid mt-5">
            <h1 className="mb-4" style={{ borderBottom: "2px solid #dee2e6", paddingBottom: "10px", marginTop: "70px" }}>Maintain Diesel Requests</h1>
            
            {/* --- MODIFIED: Header section with search --- */}
            <div className="card shadow-sm border-0 mb-4" style={{ backgroundColor: "rgba(255, 255, 255, 0.5)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}>
                <div className="card-body d-flex justify-content-between align-items-center">
                    <div className="d-flex align-items-center">
                        <div className="rounded-circle bg-light p-3 me-3 d-flex align-items-center justify-content-center">
                            <i className="bi bi-fuel-pump-fill text-primary fs-4"></i>
                        </div>
                        <div>
                            <h6 className="text-muted mb-1">Current Diesel Price</h6>
                            <h4 className="mb-1 text-success fw-bold">R {latestPrice.toFixed(2)} <small className="fs-6 text-dark">per litre</small></h4>
                            <small className="text-secondary">Last updated: <span className="fw-semibold">{priceDate}</span></small>
                        </div>
                    </div>
                    {/* --- NEW: Search input field --- */}
                    <div className="">
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Search..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* --- NEW: Rendering logic for grouped requests --- */}
            {monthOrder.length > 0 ? (
                monthOrder.map(month => (
                    <div key={month} className="mb-5">
                        <h2 className="h4 mb-3" style={{ borderLeft: '4px solid rgb(52, 97, 128)', color: "#238affff", paddingLeft: '10px' }}>{month}</h2>
                        <div className="table-responsive shadow-sm rounded-4 border">
                            <table className="table table-bordered table-hover align-middle mb-0">
                                <thead className="table-secondary">
                                    <tr>
                                        <th>Date</th>
                                        <th>Project</th>
                                        <th>Vehicle/Machine</th>
                                        <th>Litres Requested</th>
                                        <th>Total Cost</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {groupedAndFilteredRequests[month].map((request) => {
                                        const displayCost = (request.status === 'Approved' && request.total_cost_at_approval)
                                        ? request.total_cost_at_approval
                                        : request.quantity * latestPrice;
                                        return (
                                            <tr key={request.id}>
                                                <td>{new Date(request.date).toLocaleDateString('en-ZA')}
                                                    <br />
                                                    <small className="text-muted">
                                                        {new Date(request.date).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}
                                                    </small></td>
                                                <td>{request.project}</td>
                                                <td>{request.vehicle}</td>
                                                <td>{request.quantity}</td>
                                                <td>R {displayCost.toFixed(2)}</td>
                                                <td>
                                                    <span className={`fw-semibold ${request.status === 'Approved' ? 'text-success' : request.status === 'Rejected' ? 'text-danger' : 'text-warning'}`}>
                                                        {request.status}
                                                    </span>
                                                </td>
                                                <td>
                                                    {request.status === 'Pending' ? (
                                                        <>
                                                            <button className="btn btn-success btn-sm me-2" onClick={() => handleActionClick(request, 'approve')} title="Approve Request">
                                                                <i className="bi bi-check-circle me-1"></i> Approve
                                                            </button>
                                                            <button className="btn btn-danger btn-sm" onClick={() => handleActionClick(request, 'reject')} title="Reject Request">
                                                                <i className="bi bi-x-circle me-1"></i> Reject
                                                             </button>
                                                        </>
                                                    ) : (
                                                        <span className="text-muted">No actions available</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ))
            ) : (
                <div className="text-center py-5">
                    <p className="text-muted">No diesel requests match your search.</p>
                </div>
            )}


            {/* Confirmation Modal (no changes needed here) */}
            {selectedRequest && modalAction && (
                <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className={`modal-header ${modalAction === 'reject' ? 'bg-danger' : 'bg-success'}`}>
                                <h5 className="modal-title text-white">
                                    Confirm {modalAction.charAt(0).toUpperCase() + modalAction.slice(1)}
                                </h5>
                                <button type="button" className="btn-close" onClick={handleCloseModal} aria-label="Close"></button>
                            </div>
                            <div className="modal-body">
                                {feedbackMessage ? (
                                    <p>{feedbackMessage}</p>
                                ) : (
                                    <p>
                                        Are you sure you want to {modalAction} this request for{" "}
                                        <strong>{selectedRequest.quantity} litres</strong> for project{" "}
                                        <strong>{selectedRequest.project}</strong>?
                                    </p>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>Close</button>
                                {!feedbackMessage && (
                                    <button
                                        type="button"
                                        className={`btn btn-${modalAction === 'approve' ? 'success' : 'danger'}`}
                                        onClick={handleConfirmAction}
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting ? 'Submitting...' : `Confirm ${modalAction.charAt(0).toUpperCase() + modalAction.slice(1)}`}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}