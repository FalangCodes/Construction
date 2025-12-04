'use client';
import React, { useState, useEffect } from 'react';
import { fetchMyProject } from '@/lib/api/projects';
import { fetchSuppliers } from '@/lib/api/suppliers';
import { createPurchaseOrder } from '@/lib/api/purchase_orders';
import { fetchProjectWorkflows } from '@/lib/api/workflows';
import LoadingScreen from '@/components/components/LoadingScreen';

export default function RequestPOPage() {
    const [project, setProject] = useState(null);
    const [suppliers, setSuppliers] = useState([]);
    const [workflows, setWorkflows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    
    // Form State
    const [formData, setFormData] = useState({
        supplier_id: '',
        workflow_id: '',
        notes: '',
        line_items: [{ description: '', quantity: '1', unit_price: '' }]
    });

    // Load Data
    useEffect(() => {
        const init = async () => {
            try {
                console.log("🚀 Starting Procurement Init...");
                
                const proj = await fetchMyProject();
                console.log("📦 Project Fetched:", proj);

                if (proj) {
                    setProject(proj);
                    
                    // Fetch in parallel
                    const [supps, wfs] = await Promise.all([
                        fetchSuppliers(), 
                        fetchProjectWorkflows(proj.project_name)
                    ]);

                    console.log("🚚 Suppliers:", supps);
                    console.log("twisted_rightwards_arrows Workflows:", wfs);

                    setSuppliers(supps || []);
                    setWorkflows(wfs || []);
                }
            } catch (e) {
                console.error("❌ Init Error:", e);
                alert("Failed to load data. Check console.");
            } finally {
                setLoading(false);
            }
        };
        init();
    }, []);

    // Handlers
    const handleItemChange = (index, field, value) => {
        const newItems = [...formData.line_items];
        newItems[index][field] = value;
        setFormData({ ...formData, line_items: newItems });
    };

    const addItem = () => {
        setFormData({
            ...formData,
            line_items: [...formData.line_items, { description: '', quantity: '1', unit_price: '' }]
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await createPurchaseOrder({
                project_id: project.project_name,
                supplier_id: parseInt(formData.supplier_id),
                workflow_id: formData.workflow_id ? parseInt(formData.workflow_id) : null,
                notes: formData.notes,
                line_items: formData.line_items.map(item => ({
                    description: item.description,
                    quantity: parseFloat(item.quantity),
                    unit_price: parseFloat(item.unit_price)
                }))
            });
            alert("Order Requested Successfully!");
            // Reset form
            setFormData({ 
                supplier_id: '', 
                workflow_id: '', 
                notes: '', 
                line_items: [{ description: '', quantity: '1', unit_price: '' }] 
            });
        } catch (err) {
            alert(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <LoadingScreen message="Loading Procurement..." />;
    if (!project) return <div className="alert alert-warning m-5" style={{marginTop: '100px'}}>No project assigned to your account.</div>;

    return (
        // --- LAYOUT FIX: ADDED marginTop: '90px' ---
        <div className="container-fluid" style={{ marginTop: '60px', paddingBottom: '50px' }}>
            <h2 className="fw-bold mb-4">Request Purchase Order</h2>
            
            <div className="card shadow-sm border-0">
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        {/* Header Details */}
                        <div className="row g-3 mb-4">
                            <div className="col-md-6">
                                <label className="form-label fw-bold">Supplier</label>
                                <select 
                                    className="form-select" 
                                    required
                                    value={formData.supplier_id}
                                    onChange={e => setFormData({...formData, supplier_id: e.target.value})}
                                >
                                    <option value="">-- Select Supplier --</option>
                                    {suppliers.length > 0 ? (
                                        suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)
                                    ) : (
                                        <option disabled>No suppliers found (Check Admin)</option>
                                    )}
                                </select>
                            </div>
                            <div className="col-md-6">
                                <label className="form-label fw-bold">Workflow (Optional)</label>
                                <select 
                                    className="form-select"
                                    value={formData.workflow_id}
                                    onChange={e => setFormData({...formData, workflow_id: e.target.value})}
                                >
                                    <option value="">-- General Project Cost --</option>
                                    {workflows.length > 0 ? (
                                        workflows.map(w => <option key={w.id} value={w.id}>{w.workflow_name}</option>)
                                    ) : (
                                        <option disabled>No workflows found</option>
                                    )}
                                </select>
                            </div>
                        </div>

                        {/* Line Items */}
                        <h5 className="mb-3 border-bottom pb-2">Items Required</h5>
                        {formData.line_items.map((item, i) => (
                            <div key={i} className="row g-2 mb-2">
                                <div className="col-md-6">
                                    <input 
                                        placeholder="Description (e.g. 50kg Cement Bags)" 
                                        className="form-control" 
                                        value={item.description}
                                        onChange={e => handleItemChange(i, 'description', e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="col-md-2">
                                    <input 
                                        type="number" 
                                        placeholder="Qty" 
                                        className="form-control" 
                                        value={item.quantity}
                                        onChange={e => handleItemChange(i, 'quantity', e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="col-md-3">
                                    <input 
                                        type="number" 
                                        placeholder="Est. Unit Price (R)" 
                                        className="form-control" 
                                        value={item.unit_price}
                                        onChange={e => handleItemChange(i, 'unit_price', e.target.value)}
                                        required
                                    />
                                </div>
                            </div>
                        ))}
                        
                        <button type="button" className="btn btn-sm btn-outline-secondary mt-2" onClick={addItem}>
                            <i className="bi bi-plus-lg"></i> Add Item
                        </button>

                        <div className="mt-4 pt-3 border-top d-flex justify-content-end">
                            <button type="submit" className="btn btn-primary btn-lg px-5" disabled={submitting}>
                                {submitting ? 'Submitting...' : 'Submit Requisition'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}