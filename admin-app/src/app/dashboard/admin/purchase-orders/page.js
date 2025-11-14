// frontend-app/src/app/dashboard/admin/maintain-purchase-orders/page.js
'use client';
import React, { useState } from 'react';
import useSWR, { mutate } from 'swr';
import { fetchPurchaseOrders, createPurchaseOrder, deletePurchaseOrder, updatePurchaseOrderStatus } from '@/lib/api/purchase_orders';
import { fetchProjects } from '@/lib/api/projects';
import { fetchSuppliers } from '@/lib/api/suppliers';
import { getWorkflows } from '@/lib/api/workflows'; // Need a function to fetch all workflows for dropdown
import LoadingScreen from '@/components/components/LoadingScreen';

// Helper function to format currency
const formatCurrency = (amount) => {
    const num = parseFloat(amount);
    return isNaN(num) ? 'R 0.00' : `R ${num.toFixed(2)}`;
};

export default function MaintainPurchaseOrdersPage() {
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false); // For approve/reject/delete

    const [selectedPO, setSelectedPO] = useState(null); // PO being viewed or actioned upon
    const [actionType, setActionType] = useState(''); // 'approve', 'reject', 'delete'
    const [feedback, setFeedback] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form state for creating a new PO
    const [newPO, setNewPO] = useState({
        project_id: '',
        supplier_id: '',
        workflow_id: '',
        notes: '',
        line_items: [{ description: '', quantity: '1.00', unit_price: '' }] // Start with one line item
    });

    // SWR Data Fetching
    const { data: purchaseOrders, error: poError, isLoading: poLoading } = useSWR('purchase_orders', fetchPurchaseOrders);
    const { data: projects, error: projectsError, isLoading: projectsLoading } = useSWR('projects', fetchProjects);
    const { data: suppliers, error: suppliersError, isLoading: suppliersLoading } = useSWR('suppliers', fetchSuppliers);
    const { data: workflows, error: workflowsError, isLoading: workflowsLoading } = useSWR('workflows', getWorkflows); // Fetch all workflows

    // --- Loading and Error States ---
    if (poLoading || projectsLoading || suppliersLoading || workflowsLoading) {
        return <LoadingScreen icon="bi-cart-check" message="Loading Purchase Orders..." />;
    }
    if (poError || projectsError || suppliersError || workflowsError) {
        console.error("PO Page Errors:", { poError, projectsError, suppliersError, workflowsError });
        return <div className="alert alert-danger mx-3">Failed to load required data. Please try refreshing.</div>;
    }

    // --- Form Handling for Create Modal ---
    const handleNewPOChange = (e) => {
        const { name, value } = e.target;
        setNewPO(prev => ({ ...prev, [name]: value }));
    };

    const handleLineItemChange = (index, e) => {
        const { name, value } = e.target;
        const updatedItems = newPO.line_items.map((item, i) =>
            i === index ? { ...item, [name]: value } : item
        );
        setNewPO(prev => ({ ...prev, line_items: updatedItems }));
    };

    const addLineItem = () => {
        setNewPO(prev => ({
            ...prev,
            line_items: [...prev.line_items, { description: '', quantity: '1.00', unit_price: '' }]
        }));
    };

    const removeLineItem = (index) => {
        if (newPO.line_items.length <= 1) return; // Keep at least one line
        setNewPO(prev => ({
            ...prev,
            line_items: prev.line_items.filter((_, i) => i !== index)
        }));
    };

    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        if (!newPO.project_id || !newPO.supplier_id || newPO.line_items.some(item => !item.description || !item.unit_price)) {
            setFeedback("Please fill in all required fields (Project, Supplier, Line Item Description & Price).");
            return;
        }
        setIsSubmitting(true);
        setFeedback('Creating Purchase Order...');
        try {
            const payload = {
                ...newPO,
                workflow_id: newPO.workflow_id || null, // Ensure null if empty
            };
            await createPurchaseOrder(payload);
            mutate('purchase_orders');
            setFeedback('Purchase Order created successfully!');
            setTimeout(() => { setShowCreateModal(false); resetNewPOForm(); }, 1500);
        } catch (error) {
            setFeedback(error.message || 'Failed to create PO.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const resetNewPOForm = () => {
        setNewPO({
            project_id: '', supplier_id: '', workflow_id: '', notes: '',
            line_items: [{ description: '', quantity: '1.00', unit_price: '' }]
        });
        setFeedback('');
    };

    // --- Action Confirmation Handling ---
    const openConfirmModal = (po, action) => {
        setSelectedPO(po);
        setActionType(action);
        setFeedback(''); // Clear feedback before opening
        setShowConfirmModal(true);
    };

    const handleConfirmAction = async () => {
        if (!selectedPO || !actionType) return;
        setIsSubmitting(true);
        setFeedback(`Processing ${actionType}...`);
        try {
            if (actionType === 'approve') {
                await updatePurchaseOrderStatus(selectedPO.id, 'approved');
                setFeedback('Purchase Order approved successfully!');
            } else if (actionType === 'reject') {
                await updatePurchaseOrderStatus(selectedPO.id, 'rejected');
                setFeedback('Purchase Order rejected successfully!');
            } else if (actionType === 'delete') {
                await deletePurchaseOrder(selectedPO.id);
                setFeedback('Purchase Order deleted successfully!');
            }
            mutate('purchase_orders');
            setTimeout(() => { setShowConfirmModal(false); setSelectedPO(null); setActionType(''); }, 1500);
        } catch (error) {
            setFeedback(error.message || `Failed to ${actionType} PO.`);
             // Keep modal open on error to show feedback
             setIsSubmitting(false);
        }
         // No finally block needed here if we only reset on success
    };

     // --- Detail Modal ---
     const openDetailModal = (po) => {
        setSelectedPO(po);
        setShowDetailModal(true);
    };

    // --- JSX ---
    return (
        <div className="container-fluid py-5">
            <h1 className="fw-bold mb-4 border-bottom pb-2 mt-2">Maintain Purchase Orders</h1>

            <div className="d-flex justify-content-end mb-3">
                <button className="btn btn-primary" onClick={() => { resetNewPOForm(); setShowCreateModal(true); }}>
                    <i className="bi bi-plus-circle me-2"></i> Create Purchase Order
                </button>
            </div>

            {/* --- PO List Table --- */}
            <div className="table-responsive rounded-4 border shadow-sm">
                <table className="table table-hover align-middle mb-0">
                    <thead className="table-secondary text-center">
                        <tr>
                            <th>PO ID</th>
                            <th>Date</th>
                            <th>Project</th>
                            <th>Supplier</th>
                            <th>Total Amount</th>
                            <th>Status</th>
                            <th>Requested By</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody className="text-center">
                        {purchaseOrders?.map(po => (
                            <tr key={po.id}>
                                <td>PO-{po.id}</td>
                                <td>{po.request_date}</td>
                                <td>{po.project_id}</td>
                                <td>{po.supplier_name}</td>
                                <td>{formatCurrency(po.total_amount)}</td>
                                <td>
                                    <span className={`badge ${
                                        po.status === 'approved' ? 'bg-success' :
                                        po.status === 'rejected' ? 'bg-danger' :
                                        po.status === 'completed' ? 'bg-secondary' :
                                        'bg-warning text-dark' // pending
                                    }`}>
                                        {po.status.toUpperCase()}
                                    </span>
                                </td>
                                 <td>{po.requested_by_username || '-'}</td>
                                <td>
                                    <button className="btn btn-sm btn-outline-info me-1" title="View Details" onClick={() => openDetailModal(po)}>
                                        <i className="bi bi-eye"></i>
                                    </button>
                                    {po.status === 'pending' && (
                                        <>
                                            <button className="btn btn-sm btn-outline-success me-1" title="Approve" onClick={() => openConfirmModal(po, 'approve')}>
                                                <i className="bi bi-check-lg"></i>
                                            </button>
                                            <button className="btn btn-sm btn-outline-warning me-1" title="Reject" onClick={() => openConfirmModal(po, 'reject')}>
                                                 <i className="bi bi-x-lg"></i>
                                            </button>
                                        </>
                                    )}
                                     {(po.status === 'pending' || po.status === 'rejected') && (
                                          <button className="btn btn-sm btn-outline-danger" title="Delete" onClick={() => openConfirmModal(po, 'delete')}>
                                            <i className="bi bi-trash"></i>
                                        </button>
                                     )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>


             {/* --- Modals --- */}

            {/* Create PO Modal */}
            {showCreateModal && (
                <div className="modal show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                    <div className="modal-dialog modal-dialog-centered modal-xl"> {/* Increased size */}
                        <div className="modal-content">
                            <form onSubmit={handleCreateSubmit}>
                                <div className="modal-header bg-primary text-white">
                                    <h5 className="modal-title">Create New Purchase Order</h5>
                                    <button type="button" className="btn-close btn-close-white" onClick={() => setShowCreateModal(false)}></button>
                                </div>
                                <div className="modal-body">
                                    {feedback && <div className={`alert ${feedback.includes('success') ? 'alert-success' : 'alert-danger'}`}>{feedback}</div>}
                                    <div className="row g-3">
                                        {/* Project Selection */}
                                        <div className="col-md-4">
                                            <label className="form-label">Project <span className="text-danger">*</span></label>
                                            <select className="form-select" name="project_id" value={newPO.project_id} onChange={handleNewPOChange} required>
                                                <option value="" disabled>-- Select Project --</option>
                                                {projects?.map(p => <option key={p.project_name} value={p.project_name}>{p.project_name}</option>)}
                                            </select>
                                        </div>
                                        {/* Supplier Selection */}
                                        <div className="col-md-4">
                                            <label className="form-label">Supplier <span className="text-danger">*</span></label>
                                            <select className="form-select" name="supplier_id" value={newPO.supplier_id} onChange={handleNewPOChange} required>
                                                <option value="" disabled>-- Select Supplier --</option>
                                                {suppliers?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                            </select>
                                        </div>
                                        {/* Workflow Selection (Optional) */}
                                        <div className="col-md-4">
                                            <label className="form-label">Workflow (Optional)</label>
                                            <select className="form-select" name="workflow_id" value={newPO.workflow_id} onChange={handleNewPOChange} disabled={!newPO.project_id}>
                                                <option value="">-- Select Workflow --</option>
                                                {/* Filter workflows based on selected project */}
                                                {workflows?.filter(w => w.project === newPO.project_id).map(w => <option key={w.id} value={w.id}>{w.workflow_name}</option>)}
                                            </select>
                                        </div>
                                         {/* Notes */}
                                         <div className="col-12">
                                             <label className="form-label">Notes</label>
                                             <textarea className="form-control" name="notes" value={newPO.notes} onChange={handleNewPOChange}></textarea>
                                         </div>
                                    </div>

                                    <hr className="my-4"/>
                                    <h6 className="mb-3">Line Items</h6>
                                    {/* Line Items */}
                                    {newPO.line_items.map((item, index) => (
                                        <div key={index} className="row g-2 mb-2 align-items-center">
                                            <div className="col-md-5">
                                                 {index === 0 && <label className="form-label d-none d-md-block">Description <span className="text-danger">*</span></label>}
                                                <input type="text" className="form-control" name="description" placeholder="Item Description" value={item.description} onChange={(e) => handleLineItemChange(index, e)} required />
                                            </div>
                                            <div className="col-md-2">
                                                {index === 0 && <label className="form-label d-none d-md-block">Quantity <span className="text-danger">*</span></label>}
                                                <input type="number" step="0.01" className="form-control" name="quantity" placeholder="1.00" value={item.quantity} onChange={(e) => handleLineItemChange(index, e)} required />
                                            </div>
                                            <div className="col-md-3">
                                                 {index === 0 && <label className="form-label d-none d-md-block">Unit Price (R) <span className="text-danger">*</span></label>}
                                                <input type="number" step="0.01" className="form-control" name="unit_price" placeholder="0.00" value={item.unit_price} onChange={(e) => handleLineItemChange(index, e)} required />
                                            </div>
                                            <div className="col-md-2 d-flex align-items-end">
                                                {newPO.line_items.length > 1 && (
                                                    <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => removeLineItem(index)} title="Remove Item">
                                                        <i className="bi bi-trash"></i>
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                    <button type="button" className="btn btn-outline-secondary btn-sm mt-2" onClick={addLineItem}>
                                        <i className="bi bi-plus-circle me-1"></i> Add Another Item
                                    </button>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Create PO'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Detail View Modal */}
            {showDetailModal && selectedPO && (
                <div className="modal show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content">
                             <div className="modal-header">
                                <h5 className="modal-title">Purchase Order Details: PO-{selectedPO.id}</h5>
                                <button type="button" className="btn-close" onClick={() => setShowDetailModal(false)}></button>
                            </div>
                            <div className="modal-body">
                                <div className="row mb-3">
                                    <div className="col-md-4"><strong>Project:</strong> {selectedPO.project_id}</div>
                                    <div className="col-md-4"><strong>Supplier:</strong> {selectedPO.supplier_name}</div>
                                    <div className="col-md-4"><strong>Status:</strong> <span className={`fw-bold text-${selectedPO.status === 'approved' ? 'success' : selectedPO.status === 'rejected' ? 'danger' : 'warning'}`}>{selectedPO.status.toUpperCase()}</span></div>
                                </div>
                                 <div className="row mb-3">
                                    <div className="col-md-4"><strong>Request Date:</strong> {selectedPO.request_date}</div>
                                    <div className="col-md-4"><strong>Requested By:</strong> {selectedPO.requested_by_username || '-'}</div>
                                    <div className="col-md-4"><strong>Workflow:</strong> {selectedPO.workflow_id || '-'}</div>
                                </div>
                                {selectedPO.notes && <div className="mb-3"><strong>Notes:</strong> {selectedPO.notes}</div>}

                                <h6 className="mt-4">Line Items</h6>
                                <table className="table table-sm table-bordered">
                                    <thead className='table-light'>
                                        <tr>
                                            <th>Description</th>
                                            <th className='text-end'>Quantity</th>
                                            <th className='text-end'>Unit Price</th>
                                            <th className='text-end'>Total Price</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {selectedPO.line_items.map(item => (
                                            <tr key={item.id}>
                                                <td>{item.description}</td>
                                                <td className='text-end'>{item.quantity}</td>
                                                <td className='text-end'>{formatCurrency(item.unit_price)}</td>
                                                <td className='text-end'>{formatCurrency(item.total_price)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr className="fw-bold table-secondary">
                                            <td colSpan="3" className="text-end">Grand Total:</td>
                                            <td className="text-end">{formatCurrency(selectedPO.total_amount)}</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirmation Modal (Approve/Reject/Delete) */}
            {showConfirmModal && selectedPO && (
                 <div className="modal show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className={`modal-header text-white bg-${actionType === 'approve' ? 'success' : 'danger'}`}>
                                <h5 className="modal-title">Confirm {actionType.charAt(0).toUpperCase() + actionType.slice(1)}</h5>
                                <button type="button" className="btn-close btn-close-white" onClick={() => setShowConfirmModal(false)}></button>
                            </div>
                            <div className="modal-body">
                                {feedback && <div className={`alert ${feedback.includes('success') ? 'alert-success' : 'alert-danger'}`}>{feedback}</div>}
                                {!feedback && (
                                     <p>Are you sure you want to <strong>{actionType}</strong> Purchase Order PO-{selectedPO.id}?</p>
                                )}
                                {actionType === 'delete' && !feedback && <p className="text-danger">This action cannot be undone.</p>}
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowConfirmModal(false)}>Cancel</button>
                                <button type="button" className={`btn btn-${actionType === 'approve' ? 'success' : 'danger'}`} onClick={handleConfirmAction} disabled={isSubmitting}>
                                     {isSubmitting ? 'Processing...' : `Confirm ${actionType.charAt(0).toUpperCase() + actionType.slice(1)}`}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </div> // End container-fluid
    );
}