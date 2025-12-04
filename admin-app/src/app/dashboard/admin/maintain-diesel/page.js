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

    // --- STATE ---
    const [activeTab, setActiveTab] = useState('requests'); // 'requests' or 'analytics'
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [modalAction, setModalAction] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [feedbackMessage, setFeedbackMessage] = useState("");
    const [searchTerm, setSearchTerm] = useState(""); 

    // --- ANALYTICS LOGIC (The "Brain" of the Spreadsheet) ---
    // --- ANALYTICS LOGIC (The "Brain" of the Spreadsheet) ---
    const fleetAnalytics = useMemo(() => {
        if (!dieselRequests) return [];

        // 1. Group requests by Vehicle Name
        const vehicleGroups = {};
        dieselRequests.forEach(req => {
            if (req.status.toLowerCase() !== 'completed') return; 
            
            const vName = req.vehicle; 
            if (!vehicleGroups[vName]) vehicleGroups[vName] = [];
            vehicleGroups[vName].push(req);
        });

        // 2. Calculate Efficiency per Vehicle
        const report = Object.keys(vehicleGroups).map(vehicleName => {
            // Sort by date ASC (Oldest first) to calculate history
            const fills = vehicleGroups[vehicleName].sort((a, b) => new Date(a.date) - new Date(b.date));
            
            let totalLitres = 0;
            let totalDistance = 0;
            let lastOdometer = null;

            fills.forEach((fill) => {
                // Ensure we treat null/undefined as 0, and parse strings to floats
                const currentOdo = fill.filled_at_odometer ? parseFloat(fill.filled_at_odometer) : 0;
                const litres = fill.actual_quantity ? parseFloat(fill.actual_quantity) : parseFloat(fill.quantity);

                // DEBUG: Check if we are getting odometer readings
                if (currentOdo === 0) console.warn(`⚠️ Warning: Request ID ${fill.id} for ${vehicleName} has 0 Odometer.`);

                // CALCULATION: Only calculate if we have a valid previous reading
                if (lastOdometer !== null && currentOdo > lastOdometer) {
                    const dist = currentOdo - lastOdometer;
                    totalDistance += dist;
                    
                    // CRITICAL FIX: Only add litres that correspond to this distance interval
                    totalLitres += litres; 
                }
                
                // Set baseline for next iteration
                if (currentOdo > 0) lastOdometer = currentOdo;
            });

            // Avoid division by zero
            const efficiency = (totalDistance > 0) ? (totalLitres / totalDistance) : 0;
            const avgRefillDays = fills.length > 1 
                ? (new Date(fills[fills.length-1].date) - new Date(fills[0].date)) / (1000 * 3600 * 24 * (fills.length - 1))
                : 0;

            return {
                vehicle: vehicleName,
                totalRefills: fills.length,
                totalLitres,
                totalDistance, 
                efficiency: efficiency.toFixed(2), 
                avgRefillDays: Math.ceil(avgRefillDays),
                lastRefill: fills[fills.length - 1].date
            };
        });

        return report;
    }, [dieselRequests]);


    // --- FILTERING LOGIC (For Tab 1) ---
    const groupedAndFilteredRequests = useMemo(() => {
        if (!dieselRequests) return {};

        const filtered = dieselRequests.filter(req =>
            req.project.toLowerCase().includes(searchTerm.toLowerCase()) ||
            req.vehicle.toLowerCase().includes(searchTerm.toLowerCase()) ||
            req.status.toLowerCase().includes(searchTerm.toLowerCase())
        );

        return filtered.reduce((acc, req) => {
            const month = new Date(req.date).toLocaleString('default', { month: 'long', year: 'numeric' });
            if (!acc[month]) acc[month] = [];
            acc[month].push(req);
            return acc;
        }, {});
    }, [dieselRequests, searchTerm]);


    // --- HANDLERS ---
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
                setFeedbackMessage("Request approved! Site Manager can now confirm fill.");
            } else if (modalAction === 'reject') {
                await rejectDieselRequest(selectedRequest.id);
                setFeedbackMessage("Request has been rejected.");
            }
            mutate("dieselRequests");
        } catch (error) {
            setFeedbackMessage(`Error: ${error.message}`);
        } finally {
            setIsSubmitting(false);
        }
    };
    
    // Add this helper at the top of your component or outside it
    const getDocLink = (url) => {
        if (!url) return null;
        if (url.startsWith('http')) return url; // S3 link
        // Local link -> prepend backend URL
        const API_HOST = process.env.NEXT_PUBLIC_API_BASE_URL?.replace('/api', '') || '';
        return `${API_HOST}${url}`;
    };
    if (requestsLoading || priceLoading) return <LoadingScreen icon="bi-fuel-pump" message="Loading Diesel Data..." />;
    if (requestsError) return <div>Error: {requestsError.message}</div>;

    const latestPrice = dieselPriceData?.price_per_litre || 0;
    const priceDate = dieselPriceData?.effective_date || 'N/A';
    const monthOrder = Object.keys(groupedAndFilteredRequests).sort((a, b) => new Date(b) - new Date(a));

    return (
        <div className="container-fluid mt-5">
            <h1 className="mb-4" style={{ borderBottom: "2px solid #dee2e6", paddingBottom: "10px", marginTop: "70px" }}>Maintain Diesel Requests</h1>
            
            {/* --- DASHBOARD HEADER --- */}
            <div className="card shadow-sm border-0 mb-4 bg-light">
                <div className="card-body d-flex justify-content-between align-items-center flex-wrap gap-3">
                    <div className="d-flex align-items-center">
                        <div className="rounded-circle bg-white p-3 me-3 shadow-sm">
                            <i className="bi bi-fuel-pump-fill text-primary fs-3"></i>
                        </div>
                        <div>
                            <h6 className="text-muted mb-0">Current Diesel Price</h6>
                            <h3 className="mb-0 text-success fw-bold">R {latestPrice.toFixed(2)}</h3>
                            <small className="text-secondary">Effective: {priceDate}</small>
                        </div>
                    </div>

                    {/* --- TABS --- */}
                    <ul className="nav nav-pills nav-fill bg-white p-1 rounded-pill shadow-sm" style={{minWidth: '300px'}}>
                        <li className="nav-item">
                            <button 
                                className={`nav-link rounded-pill ${activeTab === 'requests' ? 'active' : ''}`}
                                onClick={() => setActiveTab('requests')}
                            >
                                <i className="bi bi-list-check me-2"></i>Manage Requests
                            </button>
                        </li>
                        <li className="nav-item">
                            <button 
                                className={`nav-link rounded-pill ${activeTab === 'analytics' ? 'active' : ''}`}
                                onClick={() => setActiveTab('analytics')}
                            >
                                <i className="bi bi-graph-up-arrow me-2"></i>Fleet Analytics
                            </button>
                        </li>
                    </ul>

                    {/* --- SEARCH --- */}
                    {activeTab === 'requests' && (
                        <div className="input-group" style={{maxWidth: '250px'}}>
                            <span className="input-group-text bg-white border-end-0"><i className="bi bi-search"></i></span>
                            <input
                                type="text"
                                className="form-control border-start-0 ps-0"
                                placeholder="Search requests..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* ================= TAB 1: MANAGE REQUESTS ================= */}
            {activeTab === 'requests' && (
                <div className="fade-in">
                    {monthOrder.map(month => (
                        <div key={month} className="mb-5">
                            <h2 className="h4 mb-3" style={{ borderLeft: '4px solid rgb(52, 97, 128)', color: "#238affff", paddingLeft: '10px' }}>{month}</h2>
                            <div className="table-responsive shadow-sm rounded-4 border">
                                <table className="table table-bordered table-hover align-middle mb-0">
                                    <thead className="table-secondary">
                                        <tr>
                                            <th>Date</th>
                                            <th>Project</th>
                                            <th>Vehicle</th>
                                            <th>Slip</th> {/* NEW */}
                                            <th>Odometer</th> {/* NEW */}
                                            <th>Req (L)</th>
                                            <th>Actual (L)</th> {/* NEW */}
                                            <th>Cost</th>
                                            <th>Status</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {groupedAndFilteredRequests[month].map((request) => {
                                            const displayCost = (request.status === 'Approved' && request.total_cost_at_approval)
                                                ? request.total_cost_at_approval
                                                : request.quantity * latestPrice;
                                            
                                            const slipUrl = getDocLink(request.proof_of_fill_url);

                                            return (
                                                <tr key={request.id}>
                                                    <td>{new Date(request.date).toLocaleDateString('en-ZA')}</td>
                                                    <td>{request.project}</td>
                                                    <td>{request.vehicle}</td>
                                                    
                                                    {/* SLIP CELL */}
                                                    <td className="text-center">
                                                        {slipUrl ? (
                                                            <a href={slipUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-primary border-0">
                                                                <i className="bi bi-file-earmark-image-fill fs-5"></i>
                                                            </a>
                                                        ) : '-'}
                                                    </td>

                                                    {/* ODOMETER CELL */}
                                                    <td>{request.filled_at_odometer ? request.filled_at_odometer.toLocaleString() : '-'}</td>

                                                    <td>{request.quantity}</td>

                                                    {/* ACTUAL CELL */}
                                                    <td className="fw-bold text-primary">
                                                        {request.actual_quantity ? request.actual_quantity.toFixed(2) : '-'}
                                                    </td>

                                                    <td>R {displayCost.toFixed(2)}</td>
                                                    <td>
                                                            <span className={`badge rounded-pill ${
                                                                request.status === 'Approved' ? 'bg-success' : 
                                                                request.status === 'Rejected' ? 'bg-danger' : 
                                                                request.status === 'Completed' ? 'bg-primary' : 'bg-warning text-dark'
                                                            }`}>
                                                                {request.status}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            {request.status === 'Pending' ? (
                                                                <div className="btn-group">
                                                                    <button className="btn btn-sm btn-outline-success" onClick={() => handleActionClick(request, 'approve')}>
                                                                        <i className="bi bi-check-lg"></i>
                                                                    </button>
                                                                    <button className="btn btn-sm btn-outline-danger" onClick={() => handleActionClick(request, 'reject')}>
                                                                        <i className="bi bi-x-lg"></i>
                                                                    </button>
                                                                </div>
                                                            ) : (
                                                                <small className="text-muted">Processed</small>
                                                            )}
                                                        </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* ================= TAB 2: FLEET ANALYTICS ================= */}
            {activeTab === 'analytics' && (
                <div className="fade-in">
                    <div className="alert alert-info d-flex align-items-center">
                        <i className="bi bi-info-circle-fill fs-4 me-3"></i>
                        <div>
                            <strong>How this works:</strong> Efficiency (L/km or L/hr) is calculated based on confirmed "Full-to-Full" refills. 
                            Vehicles with incomplete data may show 0.00.
                        </div>
                    </div>

                    <div className="table-responsive shadow-sm rounded-3 border bg-white">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-dark text-white">
                                <tr>
                                    <th>Vehicle Name</th>
                                    <th>Total Refills</th>
                                    <th>Avg Refill Interval</th>
                                    <th>Total Fuel Used</th>
                                    <th>Est. Distance/Hours</th>
                                    <th>Efficiency Rating</th>
                                    <th>Last Refill</th>
                                </tr>
                            </thead>
                            <tbody>
                                {fleetAnalytics.length > 0 ? (
                                    fleetAnalytics.map((row, index) => (
                                        <tr key={index}>
                                            <td className="fw-bold text-primary">{row.vehicle}</td>
                                            <td>{row.totalRefills} times</td>
                                            <td>Every {row.avgRefillDays} days</td>
                                            <td>{row.totalLitres.toFixed(2)} L</td>
                                            <td>{row.totalDistance.toFixed(1)} <small className="text-muted">units</small></td>
                                            <td>
                                                {/* Color coding efficiency */}
                                                <span className={`badge ${row.efficiency > 30 ? 'bg-warning text-dark' : 'bg-success'}`}>
                                                    {row.efficiency} L/Unit
                                                </span>
                                            </td>
                                            <td>{new Date(row.lastRefill).toLocaleDateString()}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan="7" className="text-center py-4">Not enough completed data to generate report.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* CONFIRMATION MODAL */}
            {selectedRequest && modalAction && (
                <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className={`modal-header text-white ${modalAction === 'reject' ? 'bg-danger' : 'bg-success'}`}>
                                <h5 className="modal-title">Confirm {modalAction}</h5>
                                <button type="button" className="btn-close btn-close-white" onClick={handleCloseModal}></button>
                            </div>
                            <div className="modal-body">
                                {feedbackMessage ? <p className="fw-bold text-center">{feedbackMessage}</p> : (
                                    <p>Are you sure you want to <strong>{modalAction}</strong> the request for <strong>{selectedRequest.quantity}L</strong>?</p>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button className="btn btn-secondary" onClick={handleCloseModal}>Close</button>
                                {!feedbackMessage && (
                                    <button className={`btn btn-${modalAction === 'approve' ? 'success' : 'danger'}`} onClick={handleConfirmAction} disabled={isSubmitting}>
                                        {isSubmitting ? 'Processing...' : 'Confirm'}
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