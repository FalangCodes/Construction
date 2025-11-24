'use client';
import { useState, useEffect } from 'react';
import useSWR, { mutate } from 'swr';

const fetcher = (url) => fetch(url).then((res) => {
    if (!res.ok) throw new Error('Failed to fetch data');
    return res.json();
});

export default function MaintainQuotesPage() {
    const { data: quotes, error: quotesError } = useSWR('/api/quotes', fetcher);
    const { data: managers, error: managersError } = useSWR('/api/managers', fetcher);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [feedback, setFeedback] = useState({ message: '', type: '' });
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [quoteToApprove, setQuoteToApprove] = useState(null);
    const [projectFormData, setProjectFormData] = useState({});

    // --- New state for confirm delete modal ---
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [quoteToDelete, setQuoteToDelete] = useState(null);

    useEffect(() => {
        if (feedback.message) {
            const timer = setTimeout(() => setFeedback({ message: '', type: '' }), 5000);
            return () => clearTimeout(timer);
        }
    }, [feedback]);

    const handleOpenApproveModal = (quote) => {
        setQuoteToApprove(quote);
        setProjectFormData({
            project_name: `PROJ-${quote.full_name.split(' ')[0].toUpperCase()}-${new Date().getFullYear()}`,
            location: quote.site_location || '',
        });
        setShowApproveModal(true);
    };

    const handleCloseApproveModal = () => {
        setShowApproveModal(false);
        setQuoteToApprove(null);
        setProjectFormData({});
    };

    const handleOpenDeleteModal = (quote) => {
        setQuoteToDelete(quote);
        setShowDeleteModal(true);
    };

    const handleCloseDeleteModal = () => {
        setQuoteToDelete(null);
        setShowDeleteModal(false);
    };

    const handleDecline = async (quoteId) => {
        setIsSubmitting(true);
        try {
            await fetch(`/api/quotes/${quoteId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'declined' }),
            });
            mutate('/api/quotes');
            setFeedback({ message: 'Quote has been declined.', type: 'success' });
        } catch (error) {
            setFeedback({ message: `Failed to decline quote: ${error.message}`, type: 'error' });
        } finally {
            setIsSubmitting(false);
            handleCloseDeleteModal(); // close modal after decline
        }
    };

    const handleModalInputChange = (e) => {
        const { name, value } = e.target;
        setProjectFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleCreateProjectSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setFeedback({ message: '', type: '' });

        try {
            const newProjectPayload = {
                project_name: projectFormData.project_name,
                manager: projectFormData.manager,
                location: projectFormData.location,
                budget: parseFloat(projectFormData.budget),
                initiation_date: new Date().toISOString().split('T')[0],
                end_date: projectFormData.end_date,
                total_spending: 0.0,
            };

            const projectRes = await fetch('/api/projects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newProjectPayload),
            });
            if (!projectRes.ok) throw new Error('Failed to create project.');

            const quoteRes = await fetch(`/api/quotes/${quoteToApprove.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'approved' }),
            });
            if (!quoteRes.ok) throw new Error('Project created, but failed to update quote status.');

            handleCloseApproveModal();
            mutate('/api/quotes');
            setFeedback({ message: 'Project created and quote approved successfully!', type: 'success' });

        } catch (error) {
            setFeedback({ message: `Operation failed: ${error.message}`, type: 'error' });
        } finally {
            setIsSubmitting(false);
        }
    };

    const getStatusBadge = (status) => {
        switch (status?.toLowerCase()) {
            case 'pending': return 'text-warning fw-semibold fs-6';
            case 'approved': return 'text-success fw-semibold fs-6';
            case 'declined': return 'text-danger fw-semibold fs-6';
            default: return 'text-secondary fw-semibold fs-6';
        }
    };

    if (quotesError || managersError) {
        return (
            <div className="container-fluid mt-5">
                <h1 className="fw-bold" style={{ borderBottom: "2px solid #dee2e6", paddingBottom: "10px", marginTop: "70px" }}>
                    Maintain Quotations
                </h1>
                <div className="alert alert-danger mt-3">Failed to load page data. Please ensure you are logged in and refresh the page.</div>
            </div>
        );
    }
    if (!quotes || !managers) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ height: "80vh" }}>
                <div className="spinner-border text-primary mb-3" role="status" style={{ width: "3rem", height: "3rem", marginRight: "2rem" }}>
                    <span className="visually-hidden">Loading...</span>
                </div>
                <p className="mt-2 fw-bold">constructing...</p>
            </div>
        );
    }

    return (
        <div className="container-fluid mt-5">
            <h1 className="fw-bold" style={{ borderBottom: "2px solid #dee2e6", paddingBottom: "10px", marginTop: "70px" }}>
                Maintain Quotations
            </h1>

            {feedback.message && (
                <div className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-danger'} mt-3`} role="alert">
                    {feedback.message}
                </div>
            )}

            <div className="table-responsive shadow-sm rounded-4 border mt-4">
                <table className="table table-bordered align-middle mb-0">
                    <thead className="table-secondary">
                        <tr>
                            <th>Client Name</th>
                            <th>Email</th>
                            <th>Project Type</th>
                            <th>Site Location</th>
                            <th>Project Description</th>
                            <th>Submitted On</th>
                            <th>Status</th>
                            <th style={{ width: "1%" }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {quotes.length > 0 ? quotes.map(quote => (
                            <tr key={quote.id}>
                                <td>{quote.full_name}</td>
                                <td>{quote.email}</td>
                                <td>{quote.project_type}</td>
                                <td>{quote.site_location}</td>
                                <td style={{ maxWidth: "300px", whiteSpace: "normal", wordWrap: "break-word" }}>
                                    {quote.project_description}
                                </td>

                                <td>{new Date(quote.submission_date).toLocaleDateString()}</td>
                                <td>
                                    <span className={`badge ${getStatusBadge(quote.status)}`}>
                                        {quote.status}
                                    </span>
                                </td>
                                <td className='text-nowrap'>
                                    {quote.status === 'pending' ? (
                                        <>
                                            <button
                                                className="btn btn-success btn-sm me-2"
                                                onClick={() => handleOpenApproveModal(quote)}
                                                disabled={isSubmitting}
                                            >
                                                <i className="bi bi-check-circle me-2"></i> Approve
                                            </button>
                                            <button
                                                className="btn btn-danger btn-sm"
                                                onClick={() => handleOpenDeleteModal(quote)}
                                                disabled={isSubmitting}
                                            >
                                                <i className="bi bi-trash me-2"></i> Decline
                                            </button>
                                        </>
                                    ) : (
                                    <span className="text-muted">No actions available</span>
                                    ) }
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan="6" className="text-center py-4">No quote submissions yet.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* --- Approve Modal --- */}
            {showApproveModal && quoteToApprove && (
                <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                    <div className="modal-dialog modal-lg modal-dialog-centered">
                        <div className="modal-content">
                            <form onSubmit={handleCreateProjectSubmit}>
                                <div className="modal-header bg-success">
                                    <h5 className="modal-title">Approve Quote & Create Project</h5>
                                    <button type="button" className="btn-close" onClick={handleCloseApproveModal}></button>
                                </div>
                                <div className="modal-body">
                                    <p>You are creating a project for the quote requested by <strong>{quoteToApprove.full_name}</strong>.</p>
                                    <div className="row g-3">
                                        <div className="col-md-6">
                                            <label className="form-label">Project Name</label>
                                            <input type="text" className="form-control" name="project_name" value={projectFormData.project_name || ''} onChange={handleModalInputChange} required />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Location</label>
                                            <input type="text" className="form-control" name="location" value={projectFormData.location || ''} onChange={handleModalInputChange} required />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Assign Manager</label>
                                            <select className="form-select" name="manager" onChange={handleModalInputChange} required>
                                                <option value="">-- Select a Manager --</option>
                                                {managers.map(m => <option key={m.manager_id} value={m.manager_id}>{m.manager_name} {m.manager_surname}</option>)}
                                            </select>
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Budget (R)</label>
                                            <input type="number" step="0.01" className="form-control" name="budget" onChange={handleModalInputChange} required />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Project Deadline</label>
                                            <input type="date" className="form-control" name="end_date" onChange={handleModalInputChange} required />
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondary" onClick={handleCloseApproveModal}>Cancel</button>
                                    <button type="submit" className="btn btn-success" disabled={isSubmitting}>
                                        {isSubmitting ? "Creating Project..." : "Create Project & Approve Quote"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
            {/* --- Confirm Delete Modal --- */}
            {showDeleteModal && quoteToDelete && (
                <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header bg-danger">
                                <h5 className="modal-title text-light">Confirm Decline</h5>
                                <button type="button" className="btn-close" onClick={handleCloseDeleteModal}></button>
                            </div>
                            <div className="modal-body">
                                <p>Are you sure you want to decline the quote submitted by <strong>{quoteToDelete.full_name}</strong>?</p>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={handleCloseDeleteModal}>Cancel</button>
                                <button
                                    type="button"
                                    className="btn btn-danger"
                                    onClick={() => handleDecline(quoteToDelete.id)}
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting ? "Declining..." : "Yes, Decline"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
