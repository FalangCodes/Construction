'use client';
import React, { useState } from 'react';
import useSWR, { mutate } from 'swr';
// --- IMPORT NEW PAYMENT FUNCTION ---
import { fetchSuppliers, createSupplier, deleteSupplier, updateSupplier } from '@/lib/api/suppliers';
import { fetchInvoices, createInvoice, deleteInvoice, updateInvoice, recordInvoicePayment } from '@/lib/api/invoices';
import { fetchProjects } from '@/lib/api/projects';
import LoadingScreen from '@/components/components/LoadingScreen';

export default function MaintainSuppliersInvoicesPage() {
    const [activeView, setActiveView] = useState('suppliers');
    const [showCreateSupplierModal, setShowCreateSupplierModal] = useState(false);
    const [showCreateInvoiceModal, setShowCreateInvoiceModal] = useState(false);
    const [showEditSupplierModal, setShowEditSupplierModal] = useState(false);
    const [showEditInvoiceModal, setShowEditInvoiceModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    // --- NEW MODAL STATE ---
    const [showPaymentModal, setShowPaymentModal] = useState(false);

    const [selectedItem, setSelectedItem] = useState(null);
    const [newSupplier, setNewSupplier] = useState({ name: '', category: 'materials', contact_person: '', email: '', phone: '', address: '', bank_account_number: '', bank_name: '' });
    // --- Removed status from newInvoice state ---
    const [newInvoice, setNewInvoice] = useState({ supplier_id: '', project_name: '', invoice_number: '', invoice_date: '', due_date: '', total_amount: '', purchase_order_id: '' });
    const [editData, setEditData] = useState({});
    // --- NEW STATE for payment amount ---
    const [newPayment, setNewPayment] = useState({ new_payment_amount: '', payment_date: new Date().toISOString().split('T')[0] });

    const [feedback, setFeedback] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // SWR Data Fetching
    const { data: suppliers, error: suppliersError, isLoading: suppliersLoading } = useSWR('suppliers', fetchSuppliers);
    const { data: invoices, error: invoicesError, isLoading: invoicesLoading } = useSWR('invoices', fetchInvoices);
    const { data: projects, error: projectsError, isLoading: projectsLoading } = useSWR('projects', fetchProjects);

    if (suppliersLoading || invoicesLoading || projectsLoading) {
        return <LoadingScreen icon="bi-people" message="Loading Suppliers & Invoices..." />;
    }
    if (suppliersError || invoicesError || projectsError) {
        return <div className="alert alert-danger mx-3">Failed to load data. Please try refreshing.</div>;
    }

    // --- Helper Functions ---
    const handleInputChange = (e, setStateFunc) => {
        const { name, value } = e.target;
        setStateFunc(prev => ({ ...prev, [name]: value }));
    };

    const resetForms = () => {
        setNewSupplier({ name: '', category: 'materials', contact_person: '', email: '', phone: '', address: '', bank_account_number: '', bank_name: '' });
        setNewInvoice({ supplier_id: '', project_name: '', invoice_number: '', invoice_date: '', due_date: '', total_amount: '', purchase_order_id: '' });
        setEditData({});
        setNewPayment({ new_payment_amount: '', payment_date: new Date().toISOString().split('T')[0] });
        setFeedback('');
        setSelectedItem(null);
        setIsSubmitting(false);
    };

    const formatCurrency = (amount) => {
        const num = parseFloat(amount);
        if (isNaN(num)) return 'R 0.00';
        return `R ${num.toFixed(2)}`;
    }

    // --- CRUD Handlers ---
    const handleCreateSupplier = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setFeedback('Creating supplier...');
        try {
            await createSupplier(newSupplier);
            mutate('suppliers');
            setFeedback('Supplier created successfully!');
            setTimeout(() => { setShowCreateSupplierModal(false); resetForms(); }, 1500);
        } catch (error) {
            setFeedback(error.message || 'Failed to create supplier.');
            setIsSubmitting(false); // Only set on error
        }
    };

    const handleCreateInvoice = async (e) => {
        e.preventDefault();
        if (!newInvoice.supplier_id) {
            setFeedback("Please select a supplier.");
            return;
        }
        setIsSubmitting(true);
        setFeedback('Creating invoice...');
        try {
            const payload = {
                ...newInvoice,
                project_name: newInvoice.project_name || null, // Use project_name key
                purchase_order_id: newInvoice.purchase_order_id || null,
                total_amount: parseFloat(newInvoice.total_amount)
            };
            // Remove status, backend handles it
            delete payload.status; 
            
            await createInvoice(payload);
            mutate('invoices');
            setFeedback('Invoice created successfully!');
            setTimeout(() => { setShowCreateInvoiceModal(false); resetForms(); }, 1500);
        } catch (error) {
            setFeedback(error.message || 'Failed to create invoice.');
            setIsSubmitting(false); // Only set on error
        }
    };

    const handleEditSupplier = async (e) => {
        e.preventDefault();
        if (!selectedItem) return;
        setIsSubmitting(true);
        setFeedback('Updating supplier...');
        try {
            await updateSupplier(selectedItem.id, editData);
            mutate('suppliers');
            setFeedback('Supplier updated successfully!');
            setTimeout(() => { setShowEditSupplierModal(false); resetForms(); }, 1500);
        } catch (error) {
            setFeedback(error.message || 'Failed to update supplier.');
            setIsSubmitting(false); // Only set on error
        }
    };

    // --- REFACTORED: This only updates invoice DETAILS now ---
    const handleEditInvoice = async (e) => {
        e.preventDefault();
        if (!selectedItem) return;
        setIsSubmitting(true);
        setFeedback('Updating invoice details...');
        try {
            // Payload includes ONLY non-payment fields
            const payload = {
                supplier_id: editData.supplier_id,
                project_name: editData.project_name || null, // Use project_name key
                invoice_number: editData.invoice_number,
                invoice_date: editData.invoice_date,
                due_date: editData.due_date,
                total_amount: parseFloat(editData.total_amount),
                purchase_order_id: editData.purchase_order_id || null,
            };
            
            await updateInvoice(selectedItem.id, payload);
            mutate('invoices');
            setFeedback('Invoice details updated successfully!');
            setTimeout(() => { setShowEditInvoiceModal(false); resetForms(); }, 1500);
        } catch (error) {
            setFeedback(error.message || 'Failed to update invoice.');
            setIsSubmitting(false); // Only set on error
        }
    };

    // --- NEW: Handle for submitting a new payment ---
    const handlePaymentSubmit = async (e) => {
        e.preventDefault();
        if (!selectedItem || !newPayment.new_payment_amount) {
            setFeedback("Please enter a payment amount.");
            return;
        }
        
        const paymentAmount = parseFloat(newPayment.new_payment_amount);
        if (paymentAmount <= 0) {
             setFeedback("Payment amount must be greater than zero.");
             return;
        }

        setIsSubmitting(true);
        setFeedback('Recording payment...');
        try {
            const payload = {
                new_payment_amount: paymentAmount,
                payment_date: newPayment.payment_date || new Date().toISOString().split('T')[0]
            };
            
            await recordInvoicePayment(selectedItem.id, payload);
            
            mutate('invoices'); // Refresh invoices
            mutate('projects'); // Refresh projects (spending updated)
            
            setFeedback('Payment recorded successfully! Status updated.');
            setTimeout(() => { setShowPaymentModal(false); resetForms(); }, 2000);
        } catch (error) {
            setFeedback(error.message || 'Failed to record payment.');
            setIsSubmitting(false); // Only set on error
        }
    };

    const handleDispute = async (invoiceId) => {
        if (!confirm("Are you sure you want to mark this invoice as 'disputed'?")) return;
        
        setIsSubmitting(true);
        try {
            await updateInvoice(invoiceId, { status: 'disputed' });
            mutate('invoices');
            setFeedback('Invoice status updated to "Disputed".');
        } catch (error) {
            setFeedback(error.message || 'Failed to update status.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!selectedItem) return;
        setIsSubmitting(true);
        setFeedback('Deleting...');
        try {
            if (activeView === 'suppliers') {
                await deleteSupplier(selectedItem.id);
                mutate('suppliers');
                setFeedback('Supplier deleted successfully!');
            } else {
                await deleteInvoice(selectedItem.id);
                mutate('invoices');
                setFeedback('Invoice deleted successfully!');
            }
            setTimeout(() => { setShowDeleteModal(false); resetForms(); }, 1500);
        } catch (error) {
            setFeedback(error.message || 'Failed to delete item.');
            setIsSubmitting(false);
        }
    };

    // --- Modal Opening Handlers ---
    const openEditSupplierModal = (supplier) => {
        setSelectedItem(supplier);
        setEditData({ ...supplier });
        setFeedback('');
        setShowEditSupplierModal(true);
    };

    const formatInputDate = (dateString) => {
        if (!dateString) return '';
        try {
            return new Date(dateString).toISOString().split('T')[0];
        } catch (error) {
            console.error("Error formatting date:", dateString, error);
            return ''; // Return empty string on error
        }
    };

    const openEditInvoiceModal = (invoice) => {
        setSelectedItem(invoice);
        const formattedInvoice = {
            ...invoice,
            project_name: invoice.project_name || '', // Use project_name
            invoice_date: formatInputDate(invoice.invoice_date),
            due_date: formatInputDate(invoice.due_date),
        };
        // Remove payment fields from edit form
        delete formattedInvoice.amount_paid;
        delete formattedInvoice.payment_date;
        
        setEditData(formattedInvoice);
        setFeedback('');
        setShowEditInvoiceModal(true);
    };

    // --- NEW: Open Payment Modal ---
    const openPaymentModal = (invoice) => {
        setSelectedItem(invoice);
        setNewPayment({ new_payment_amount: '', payment_date: new Date().toISOString().split('T')[0] });
        setFeedback('');
        setShowPaymentModal(true);
    };

    const openDeleteModal = (item) => {
        setSelectedItem(item);
        setFeedback('');
        setShowDeleteModal(true);
    };

    // --- JSX ---
    return (
        <div className="container-fluid py-5">
            <h1 className="fw-bold mb-4 border-bottom pb-2 mt-2">Maintain Suppliers & Invoices</h1>

            {/* --- View Toggle and Add Buttons --- */}
            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3">
                <div className="btn-group">
                    <button
                        className={`btn ${activeView === 'suppliers' ? 'btn-primary' : 'btn-outline-primary'}`}
                        onClick={() => setActiveView('suppliers')}
                    >
                       <i className="bi bi-person-lines-fill me-1"></i> Suppliers
                    </button>
                    <button
                        className={`btn ${activeView === 'invoices' ? 'btn-primary' : 'btn-outline-primary'}`}
                        onClick={() => setActiveView('invoices')}
                    >
                       <i className="bi bi-receipt me-1"></i> Invoices
                    </button>
                </div>
                {activeView === 'suppliers' ? (
                    <button className="btn btn-primary" onClick={() => { setFeedback(''); setShowCreateSupplierModal(true); }}>
                        <i className="bi bi-plus-circle me-2"></i> Add Supplier
                    </button>
                ) : (
                    <button className="btn btn-primary" onClick={() => { setFeedback(''); setShowCreateInvoiceModal(true); }}>
                        <i className="bi bi-plus-circle me-1"></i> Add Invoice
                    </button>
                )}
            </div>

             {/* --- Display Table based on Active View --- */}
            {activeView === 'suppliers' ? (
                <div className="table-responsive rounded-4 border shadow-sm">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="table-secondary text-center">
                            <tr>
                                <th>Name</th>
                                <th>Category</th>
                                <th>Contact Person</th>
                                <th>Email</th>
                                <th>Phone</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody className="text-center">
                            {suppliers?.map(supplier => (
                                <tr key={supplier.id}>
                                    <td>{supplier.name}</td>
                                    <td>{supplier.category}</td>
                                    <td>{supplier.contact_person || '-'}</td>
                                    <td>{supplier.email || '-'}</td>
                                    <td>{supplier.phone || '-'}</td>
                                    <td>
                                        <button className="btn btn-sm btn-outline-primary me-2" onClick={() => openEditSupplierModal(supplier)}>
                                            <i className="bi bi-pencil-square me-1"></i> Edit
                                        </button>
                                        <button className="btn btn-sm btn-outline-danger" onClick={() => openDeleteModal(supplier)}>
                                            <i className="bi bi-trash me-1"></i> Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                 <div className="table-responsive rounded-4 border shadow-sm">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="table-secondary text-center">
                            <tr>
                                <th>Invoice #</th>
                                <th>Supplier</th>
                                <th>Project</th>
                                <th>Inv Date</th>
                                <th>Due Date</th>
                                <th>Total</th>
                                <th>Paid</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                         <tbody className="text-center">
                            {invoices?.map(invoice => (
                                <tr key={invoice.id}>
                                    <td>{invoice.invoice_number}</td>
                                    <td>{invoice.supplier_name}</td>
                                    <td>{invoice.project_name || '-'}</td>
                                    <td>{invoice.invoice_date}</td>
                                    <td>{invoice.due_date}</td>
                                    <td>{formatCurrency(invoice.total_amount)}</td>
                                    <td>{formatCurrency(invoice.amount_paid)}</td>
                                    <td>
                                        <span className={`badge ${
                                            invoice.status === 'paid' ? 'bg-success' :
                                            invoice.status === 'overdue' ? 'bg-danger' :
                                            invoice.status === 'disputed' ? 'bg-warning text-dark' :
                                            'bg-secondary'
                                        }`}>
                                            {invoice.status.replace('_', ' ').toUpperCase()}
                                        </span>
                                    </td>
                                    <td className='text-nowrap'>
                                        <button 
                                            className="btn btn-sm btn-outline-success me-1" 
                                            title="Record Payment"
                                            onClick={() => openPaymentModal(invoice)}
                                            disabled={invoice.status === 'paid'}
                                        >
                                            <i className="bi bi-cash-coin"></i>
                                        </button>
                                        <button 
                                            className="btn btn-sm btn-outline-primary me-1" 
                                            title="Edit Details"
                                            onClick={() => openEditInvoiceModal(invoice)}
                                        >
                                            <i className="bi bi-pencil-square"></i>
                                        </button>
                                        {invoice.status !== 'disputed' && (
                                            <button 
                                                className="btn btn-sm btn-outline-warning me-1" 
                                                title="Mark as Disputed"
                                                onClick={() => handleDispute(invoice.id)}
                                            >
                                                <i className="bi bi-exclamation-triangle"></i>
                                            </button>
                                        )}
                                        <button 
                                            className="btn btn-sm btn-outline-danger" 
                                            title="Delete"
                                            onClick={() => openDeleteModal(invoice)}
                                        >
                                            <i className="bi bi-trash"></i>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}


            {/* --- Modals --- */}

            {/* Create Supplier Modal */}
            {showCreateSupplierModal && (
                <div className="modal show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content">
                            <form onSubmit={handleCreateSupplier}>
                                <div className="modal-header bg-primary text-white">
                                    <h5 className="modal-title">Add New Supplier</h5>
                                    <button type="button" className="btn-close btn-close-white" onClick={() => setShowCreateSupplierModal(false)}></button>
                                </div>
                                <div className="modal-body">
                                    {feedback && <div className={`alert ${feedback.includes('success') ? 'alert-success' : 'alert-danger'}`}>{feedback}</div>}
                                    <div className="row">
                                        {/* Form fields for newSupplier */}
                                         <div className="col-md-6 mb-3">
                                            <label className="form-label">Supplier Name <span className="text-danger">*</span></label>
                                            <input type="text" className="form-control" name="name" value={newSupplier.name} onChange={(e) => handleInputChange(e, setNewSupplier)} required />
                                        </div>
                                         <div className="col-md-6 mb-3">
                                            <label className="form-label">Category <span className="text-danger">*</span></label>
                                            <select className="form-select" name="category" value={newSupplier.category} onChange={(e) => handleInputChange(e, setNewSupplier)} required>
                                                <option value="materials">Materials Supplier</option>
                                                <option value="subcontractor">Subcontractor</option>
                                                <option value="equipment">Equipment Rental</option>
                                                <option value="other">Other</option>
                                            </select>
                                        </div>
                                         <div className="col-md-6 mb-3">
                                            <label className="form-label">Contact Person</label>
                                            <input type="text" className="form-control" name="contact_person" value={newSupplier.contact_person} onChange={(e) => handleInputChange(e, setNewSupplier)} />
                                        </div>
                                         <div className="col-md-6 mb-3">
                                            <label className="form-label">Email</label>
                                            <input type="email" className="form-control" name="email" value={newSupplier.email} onChange={(e) => handleInputChange(e, setNewSupplier)} />
                                        </div>
                                         <div className="col-md-6 mb-3">
                                            <label className="form-label">Phone</label>
                                            <input type="tel" className="form-control" name="phone" value={newSupplier.phone} onChange={(e) => handleInputChange(e, setNewSupplier)} />
                                        </div>
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Bank Name</label>
                                            <input type="text" className="form-control" name="bank_name" value={newSupplier.bank_name} onChange={(e) => handleInputChange(e, setNewSupplier)} />
                                        </div>
                                        <div className="col-12 mb-3">
                                            <label className="form-label">Address</label>
                                            <textarea className="form-control" name="address" value={newSupplier.address} onChange={(e) => handleInputChange(e, setNewSupplier)}></textarea>
                                        </div>
                                         <div className="col-12 mb-3">
                                            <label className="form-label">Bank Account Number</label>
                                            <input type="text" className="form-control" name="bank_account_number" value={newSupplier.bank_account_number} onChange={(e) => handleInputChange(e, setNewSupplier)} />
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowCreateSupplierModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save Supplier'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Create Invoice Modal */}
            {showCreateInvoiceModal && (
                <div className="modal show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content">
                            <form onSubmit={handleCreateInvoice}>
                                <div className="modal-header bg-primary text-white">
                                    <h5 className="modal-title">Add New Invoice</h5>
                                    <button type="button" className="btn-close btn-close-white" onClick={() => setShowCreateInvoiceModal(false)}></button>
                                </div>
                                <div className="modal-body">
                                     {feedback && <div className={`alert ${feedback.includes('success') ? 'alert-success' : 'alert-danger'}`}>{feedback}</div>}
                                     <div className="row">
                                        {/* Form fields for newInvoice */}
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Supplier <span className="text-danger">*</span></label>
                                            <select className="form-select" name="supplier_id" value={newInvoice.supplier_id} onChange={(e) => handleInputChange(e, setNewInvoice)} required>
                                                <option value="" disabled>-- Select Supplier --</option>
                                                {suppliers?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                            </select>
                                        </div>
                                         <div className="col-md-6 mb-3">
                                            <label className="form-label">Invoice Number <span className="text-danger">*</span></label>
                                            <input type="text" className="form-control" name="invoice_number" value={newInvoice.invoice_number} onChange={(e) => handleInputChange(e, setNewInvoice)} required />
                                        </div>
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Invoice Date <span className="text-danger">*</span></label>
                                            <input type="date" className="form-control" name="invoice_date" value={newInvoice.invoice_date} onChange={(e) => handleInputChange(e, setNewInvoice)} required />
                                        </div>
                                         <div className="col-md-6 mb-3">
                                            <label className="form-label">Due Date <span className="text-danger">*</span></label>
                                            <input type="date" className="form-control" name="due_date" value={newInvoice.due_date} onChange={(e) => handleInputChange(e, setNewInvoice)} required />
                                        </div>
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Total Amount <span className="text-danger">*</span></label>
                                            <input type="number" step="0.01" className="form-control" name="total_amount" value={newInvoice.total_amount} onChange={(e) => handleInputChange(e, setNewInvoice)} required />
                                        </div>
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Assign to Project (Optional)</label>
                                            <select className="form-select" name="project_name" value={newInvoice.project_name} onChange={(e) => handleInputChange(e, setNewInvoice)}>
                                                <option value="">-- Select Project --</option>
                                                 {projects?.map(p => <option key={p.project_name} value={p.project_name}>{p.project_name}</option>)}
                                            </select>
                                        </div>
                                        {/* Add Purchase Order link if needed */}
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowCreateInvoiceModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save Invoice'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

             {/* Edit Supplier Modal */}
            {showEditSupplierModal && selectedItem && (
                 <div className="modal show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content">
                            <form onSubmit={handleEditSupplier}>
                                <div className="modal-header bg-primary text-white">
                                    <h5 className="modal-title">Edit Supplier: {selectedItem.name}</h5>
                                    <button type="button" className="btn-close btn-close-white" onClick={() => setShowEditSupplierModal(false)}></button>
                                </div>
                                <div className="modal-body">
                                     {feedback && <div className={`alert ${feedback.includes('success') ? 'alert-success' : 'alert-danger'}`}>{feedback}</div>}
                                     <div className="row">
                                        {/* Form fields pre-filled with editData */}
                                        <div className="col-md-6 mb-3"><label className="form-label">Supplier Name <span className="text-danger">*</span></label><input type="text" className="form-control" name="name" value={editData.name} onChange={(e) => handleInputChange(e, setEditData)} required /></div>
                                        <div className="col-md-6 mb-3"><label className="form-label">Category <span className="text-danger">*</span></label><select className="form-select" name="category" value={editData.category} onChange={(e) => handleInputChange(e, setEditData)} required><option value="materials">Materials Supplier</option><option value="subcontractor">Subcontractor</option><option value="equipment">Equipment Rental</option><option value="other">Other</option></select></div>
                                        <div className="col-md-6 mb-3"><label className="form-label">Contact Person</label><input type="text" className="form-control" name="contact_person" value={editData.contact_person || ''} onChange={(e) => handleInputChange(e, setEditData)} /></div>
                                        <div className="col-md-6 mb-3"><label className="form-label">Email</label><input type="email" className="form-control" name="email" value={editData.email || ''} onChange={(e) => handleInputChange(e, setEditData)} /></div>
                                        <div className="col-md-6 mb-3"><label className="form-label">Phone</label><input type="tel" className="form-control" name="phone" value={editData.phone || ''} onChange={(e) => handleInputChange(e, setEditData)} /></div>
                                        <div className="col-md-6 mb-3"><label className="form-label">Bank Name</label><input type="text" className="form-control" name="bank_name" value={editData.bank_name || ''} onChange={(e) => handleInputChange(e, setEditData)} /></div>
                                        <div className="col-12 mb-3"><label className="form-label">Address</label><textarea className="form-control" name="address" value={editData.address || ''} onChange={(e) => handleInputChange(e, setEditData)}></textarea></div>
                                        <div className="col-12 mb-3"><label className="form-label">Bank Account Number</label><input type="text" className="form-control" name="bank_account_number" value={editData.bank_account_number || ''} onChange={(e) => handleInputChange(e, setEditData)} /></div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowEditSupplierModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Updating...' : 'Update Supplier'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

             {/* Edit Invoice Modal */}
            {showEditInvoiceModal && selectedItem && (
                 <div className="modal show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content">
                            <form onSubmit={handleEditInvoice}>
                                <div className="modal-header bg-primary text-white">
                                    <h5 className="modal-title">Edit Invoice Details: {selectedItem.invoice_number}</h5>
                                    <button type="button" className="btn-close btn-close-white" onClick={() => setShowEditInvoiceModal(false)}></button>
                                </div>
                                <div className="modal-body">
                                     {feedback && <div className={`alert ${feedback.includes('success') ? 'alert-success' : 'alert-danger'}`}>{feedback}</div>}
                                      <div className="row">
                                        <div className="col-md-6 mb-3"><label className="form-label">Supplier <span className="text-danger">*</span></label><select className="form-select" name="supplier_id" value={editData.supplier_id} onChange={(e) => handleInputChange(e, setEditData)} required>{suppliers?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
                                        <div className="col-md-6 mb-3"><label className="form-label">Invoice Number <span className="text-danger">*</span></label><input type="text" className="form-control" name="invoice_number" value={editData.invoice_number} onChange={(e) => handleInputChange(e, setEditData)} required /></div>
                                        <div className="col-md-6 mb-3"><label className="form-label">Invoice Date <span className="text-danger">*</span></label><input type="date" className="form-control" name="invoice_date" value={editData.invoice_date} onChange={(e) => handleInputChange(e, setEditData)} required /></div>
                                        <div className="col-md-6 mb-3"><label className="form-label">Due Date <span className="text-danger">*</span></label><input type="date" className="form-control" name="due_date" value={editData.due_date} onChange={(e) => handleInputChange(e, setEditData)} required /></div>
                                        <div className="col-md-6 mb-3"><label className="form-label">Total Amount <span className="text-danger">*</span></label><input type="number" step="0.01" className="form-control" name="total_amount" value={editData.total_amount} onChange={(e) => handleInputChange(e, setEditData)} required /></div>
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Assign to Project (Optional)</label>
                                            {/* --- FIXED: Use project_name --- */}
                                            <select className="form-select" name="project_name" value={editData.project_name || ''} onChange={(e) => handleInputChange(e, setEditData)}>
                                                <option value="">-- Select Project --</option>
                                                {projects?.map(p => <option key={p.project_name} value={p.project_name}>{p.project_name}</option>)}
                                            </select>
                                        </div>
                                        {/* --- REMOVED Payment Fields (Amount Paid, Payment Date, Status) --- */}
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowEditInvoiceModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Updating...' : 'Update Details'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* --- NEW: Record Payment Modal --- */}
            {showPaymentModal && selectedItem && (
                 <div className="modal show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <form onSubmit={handlePaymentSubmit}>
                                <div className="modal-header bg-success text-white">
                                    <h5 className="modal-title">Record Payment for Invoice: {selectedItem.invoice_number}</h5>
                                    <button type="button" className="btn-close btn-close-white" onClick={() => setShowPaymentModal(false)}></button>
                                </div>
                                <div className="modal-body">
                                     {feedback && <div className={`alert ${feedback.includes('success') ? 'alert-success' : 'alert-danger'}`}>{feedback}</div>}
                                     <p>
                                        <strong>Total Due:</strong> {formatCurrency(selectedItem.total_amount)}
                                        <br/>
                                        <strong>Already Paid:</strong> {formatCurrency(selectedItem.amount_paid)}
                                        <br/>
                                        <strong className="text-danger">Remaining: {formatCurrency(selectedItem.total_amount - selectedItem.amount_paid)}</strong>
                                     </p>
                                     <hr/>
                                     <div className="mb-3">
                                        <label className="form-label">New Payment Amount (R) <span className="text-danger">*</span></label>
                                        <input 
                                            type="number" 
                                            step="0.01" 
                                            className="form-control" 
                                            name="new_payment_amount" 
                                            value={newPayment.new_payment_amount} 
                                            onChange={(e) => handleInputChange(e, setNewPayment)} 
                                            placeholder="0.00" 
                                            required 
                                        />
                                     </div>
                                      <div className="mb-3">
                                        <label className="form-label">Payment Date</label>
                                        <input 
                                            type="date" 
                                            className="form-control" 
                                            name="payment_date" 
                                            value={newPayment.payment_date} 
                                            onChange={(e) => handleInputChange(e, setNewPayment)} 
                                            required 
                                        />
                                     </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-success" disabled={isSubmitting}>{isSubmitting ? 'Recording...' : 'Record Payment'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Modal */}
             {showDeleteModal && selectedItem && (
                <div className="modal show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header bg-danger text-white">
                                <h5 className="modal-title">Confirm Deletion</h5>
                                <button type="button" className="btn-close btn-close-white" onClick={() => setShowDeleteModal(false)}></button>
                            </div>
                            <div className="modal-body">
                                {feedback && <div className={`alert ${feedback.includes('success') ? 'alert-success' : 'alert-danger'}`}>{feedback}</div>}
                                {!feedback && (
                                     <p>Are you sure you want to delete <strong>{activeView === 'suppliers' ? selectedItem.name : `Invoice #${selectedItem.invoice_number}`}</strong>? This action cannot be undone.</p>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowDeleteModal(false)}>Cancel</button>
                                <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={isSubmitting}>
                                     {isSubmitting ? 'Deleting...' : 'Confirm Delete'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </div> // End container-fluid
    );
}