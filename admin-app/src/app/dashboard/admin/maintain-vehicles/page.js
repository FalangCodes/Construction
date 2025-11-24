// frontend-app/src/app/dashboard/admin/maintain-vehicles/page.js
'use client';
import React, { useState } from 'react';
import useSWR, { mutate } from 'swr';
import { fetchVehicles, createVehicle, updateVehicle, deleteVehicle, fetchVehicleTypes, createVehicleEquipment } from '@/lib/api/vehicles';
import { fetchProjects } from '@/lib/api/projects';
import LoadingScreen from '@/components/components/LoadingScreen';

// Helper to format dates
const formatDate = (dateString) => dateString ? new Date(dateString).toLocaleDateString('en-ZA') : '-';
const formatInputDate = (dateString) => dateString ? new Date(dateString).toISOString().split('T')[0] : '';
const formatCurrency = (amount) => amount ? `R ${parseFloat(amount).toFixed(2)}` : '-';

export default function MaintainVehiclesPage() {
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    const [selectedVehicle, setSelectedVehicle] = useState(null); // Vehicle being viewed, edited or deleted
    const [formData, setFormData] = useState({}); // For create/edit forms
    const [feedback, setFeedback] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [showTypeModal, setShowTypeModal] = useState(false); // NEW
    const [newTypeName, setNewTypeName] = useState(""); // NEW

    // SWR Data Fetching
    const { data: vehicles, error: vehiclesError, isLoading: vehiclesLoading } = useSWR('vehicles', fetchVehicles);
    const { data: vehicleTypes, error: typesError, isLoading: typesLoading } = useSWR('vehicle_types', fetchVehicleTypes);
    const { data: projects, error: projectsError, isLoading: projectsLoading } = useSWR('projects', fetchProjects);

    // --- Loading and Error States ---
    if (vehiclesLoading || typesLoading || projectsLoading) {
        return <LoadingScreen icon="bi-truck" message="Loading Vehicle Data..." />;
    }
    if (vehiclesError || typesError || projectsError) {
        console.error("Vehicle Page Errors:", { vehiclesError, typesError, projectsError });
        return <div className="alert alert-danger mx-3">Failed to load required data. Please try refreshing.</div>;
    }

    // --- Form Handling ---
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const resetForm = () => {
        setFormData({
            vehicle_equipment_id: '', vehicle_equipment_type_id: '', assigned_project_id: '',
            make: '', model: '', year: '', purchase_date: '', initial_cost: '',
            next_service_due_date: '', is_operational: true, notes: '',
            clear_assigned_project: false
        });
        setFeedback('');
        setIsSubmitting(false);
    };

    // --- Modal Openers ---
    const openCreateModal = () => {
        resetForm();
        setShowCreateModal(true);
    };

    const openEditModal = (vehicle) => {
        setSelectedVehicle(vehicle);
        setFormData({
            ...vehicle,
            // Format dates for input fields
            purchase_date: formatInputDate(vehicle.purchase_date),
            next_service_due_date: formatInputDate(vehicle.next_service_due_date),
            // Ensure boolean for checkbox
            is_operational: vehicle.is_operational === true,
             // Use project_name for the value
            assigned_project_id: vehicle.assigned_project_id || '',
            clear_assigned_project: false // Reset this flag
        });
        setFeedback('');
        setShowEditModal(true);
    };

     const openDetailModal = (vehicle) => {
        setSelectedVehicle(vehicle);
        setShowDetailModal(true);
    };

    const openDeleteModal = (vehicle) => {
        setSelectedVehicle(vehicle);
        setFeedback('');
        setShowDeleteModal(true);
    };

    // --- CRUD Actions ---
    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        
        // Basic validation
        if (!formData.vehicle_equipment_id || !formData.vehicle_equipment_type_id) {
            setFeedback("Vehicle ID and Type are required.");
            return;
        }

        setIsSubmitting(true);
        setFeedback('Creating vehicle...');
        
        try {
            // --- THE FIX IS HERE ---
            // We manually construct the payload to ensure types match the Backend Schema
            const payload = {
                ...formData,
                
                // 1. Force Type ID to be an Integer (Backend expects int, not string)
                vehicle_equipment_type_id: parseInt(formData.vehicle_equipment_type_id, 10),
                
                // 2. Handle Numbers: If empty, send null. If present, parse them.
                year: formData.year ? parseInt(formData.year, 10) : null,
                initial_cost: formData.initial_cost ? parseFloat(formData.initial_cost) : null,
                
                // 3. Handle Dropdowns: Send null if "Unassigned" (empty string) is selected
                assigned_project_id: formData.assigned_project_id || null,

                // 4. Handle Dates: HTML date inputs give "" when empty. Backend needs null.
                purchase_date: formData.purchase_date || null,
                next_service_due_date: formData.next_service_due_date || null,
            };

            await createVehicle(payload);
            
            // Success handling
            mutate('vehicles');
            setFeedback('Vehicle created successfully!');
            setTimeout(() => { setShowCreateModal(false); }, 1500);

        } catch (error) {
            console.error("Creation Error:", error);
            setFeedback(error.message || 'Failed to create vehicle.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // ... inside the component
    const handleCreateTypeSubmit = async (e) => {
        e.preventDefault();
        if (!newTypeName.trim()) return;

        setIsSubmitting(true);
        try {
            await createVehicleEquipment(newTypeName);
            mutate('vehicle_types'); // Refresh the SWR cache immediately
            setFeedback('New type added successfully!');
            setNewTypeName("");
            setTimeout(() => {
                setShowTypeModal(false);
                setFeedback(''); // Clear feedback after closing
            }, 1500);
        } catch (error) {
            setFeedback(error.message || 'Failed to create type.');
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const handleEditSubmit = async (e) => {
        e.preventDefault();
        if (!selectedVehicle) return;
        setIsSubmitting(true);
        setFeedback('Updating vehicle...');
        try {
            // --- FIX START: Sanitize payload types ---
            const payload = {
                // 1. Explicitly map fields instead of spreading everything
                // This prevents sending extra fields like 'vehicle_equipment_type_name' which might confuse strict schemas
                
                make: formData.make,
                model: formData.model,
                notes: formData.notes,
                is_operational: formData.is_operational,

                // 2. Parse Numbers
                vehicle_equipment_type_id: parseInt(formData.vehicle_equipment_type_id, 10),
                year: formData.year ? parseInt(formData.year, 10) : null,
                initial_cost: formData.initial_cost ? parseFloat(formData.initial_cost) : null,

                // 3. Handle Project Assignment
                assigned_project_id: formData.clear_assigned_project ? null : (formData.assigned_project_id || null),

                // 4. Handle Dates: Convert empty strings "" to null
                purchase_date: formData.purchase_date || null,
                next_service_due_date: formData.next_service_due_date || null,
            };
            // --- FIX END ---

            await updateVehicle(selectedVehicle.vehicle_equipment_id, payload);
            mutate('vehicles'); 
            mutate(`vehicle_${selectedVehicle.vehicle_equipment_id}`);
            setFeedback('Vehicle updated successfully!');
            setTimeout(() => { setShowEditModal(false); setSelectedVehicle(null); }, 1500);
        } catch (error) {
            console.error("Update Error:", error);
            setFeedback(error.message || 'Failed to update vehicle.');
        } finally {
            setIsSubmitting(false);
        }
    };

     const handleDeleteConfirm = async () => {
        if (!selectedVehicle) return;
        setIsSubmitting(true);
        setFeedback('Deleting...');
        try {
            await deleteVehicle(selectedVehicle.vehicle_equipment_id);
            mutate('vehicles');
            setFeedback('Vehicle deleted successfully!');
            setTimeout(() => { setShowDeleteModal(false); setSelectedVehicle(null); }, 1500);
        } catch (error) {
            setFeedback(error.message || 'Failed to delete vehicle.');
            setIsSubmitting(false); // Keep modal open on error
        }
        // No finally if only resetting on success
    };


    // --- Render Helper for Modals ---
    const renderVehicleFormFields = () => (
        <div className="row g-3">
            <div className="col-md-6">
                <label className="form-label">Vehicle/Equipment ID <span className="text-danger">*</span></label>
                <input type="text" className="form-control" name="vehicle_equipment_id" value={formData.vehicle_equipment_id || ''} onChange={handleInputChange} required disabled={!!selectedVehicle} /> {/* Disable ID field when editing */}
            </div>
             <div className="col-md-6">
                <label className="form-label">Type <span className="text-danger">*</span></label>
                <select className="form-select" name="vehicle_equipment_type_id" value={formData.vehicle_equipment_type_id || ''} onChange={handleInputChange} required>
                    <option value="" disabled>-- Select Type --</option>
                    {vehicleTypes?.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}
                </select>
            </div>
             <div className="col-md-6">
                <label className="form-label">Make</label>
                <input type="text" className="form-control" name="make" value={formData.make || ''} onChange={handleInputChange} />
            </div>
             <div className="col-md-6">
                <label className="form-label">Model</label>
                <input type="text" className="form-control" name="model" value={formData.model || ''} onChange={handleInputChange} />
            </div>
            <div className="col-md-4">
                <label className="form-label">Year</label>
                <input type="number" className="form-control" name="year" value={formData.year || ''} onChange={handleInputChange} />
            </div>
            <div className="col-md-4">
                <label className="form-label">Purchase Date</label>
                <input type="date" className="form-control" name="purchase_date" value={formData.purchase_date || ''} onChange={handleInputChange} />
            </div>
             <div className="col-md-4">
                <label className="form-label">Initial Cost (R)</label>
                <input type="number" step="0.01" className="form-control" name="initial_cost" value={formData.initial_cost || ''} onChange={handleInputChange} placeholder="0.00"/>
            </div>
             <div className="col-md-6">
                <label className="form-label">Next Service Due</label>
                <input type="date" className="form-control" name="next_service_due_date" value={formData.next_service_due_date || ''} onChange={handleInputChange} />
            </div>
             <div className="col-md-6">
                 <label className="form-label">Assign to Project</label>
                 <select
                     className="form-select"
                     name="assigned_project_id"
                     value={formData.assigned_project_id || ''}
                     onChange={handleInputChange}
                     disabled={formData.clear_assigned_project} // Disable if clearing
                 >
                     <option value="">-- Unassigned --</option>
                     {projects?.map(p => <option key={p.project_name} value={p.project_name}>{p.project_name}</option>)}
                 </select>
                 {selectedVehicle && ( // Only show clear option when editing
                    <div className="form-check mt-1">
                        <input
                            className="form-check-input"
                            type="checkbox"
                            name="clear_assigned_project"
                            id="clear_assigned_project"
                            checked={formData.clear_assigned_project || false}
                            onChange={handleInputChange}
                         />
                        <label className="form-check-label" htmlFor="clear_assigned_project">
                            Set as Unassigned
                        </label>
                    </div>
                 )}
            </div>
            <div className="col-12">
                <label className="form-label">Notes</label>
                <textarea className="form-control" name="notes" value={formData.notes || ''} onChange={handleInputChange}></textarea>
            </div>
            <div className="col-12">
                 <div className="form-check form-switch">
                    <input className="form-check-input" type="checkbox" role="switch" id="is_operational" name="is_operational" checked={formData.is_operational || false} onChange={handleInputChange} />
                    <label className="form-check-label" htmlFor="is_operational">Is Operational</label>
                </div>
            </div>
        </div>
    );

    // --- JSX ---
    return (
        <div className="container-fluid py-5">
            <h1 className="fw-bold mb-4 border-bottom pb-2 mt-2">Maintain Vehicles & Equipment</h1>

            <div className="d-flex justify-content-end mb-3">
                <button className="btn btn-secondary me-2" onClick={() => setShowTypeModal(true)}>
                    <i className="bi bi-tags me-2"></i> Manage Types
                </button>
                <button className="btn btn-primary" onClick={openCreateModal}>
                    <i className="bi bi-plus-circle me-2"></i> Add Vehicle/Equipment
                </button>
            </div>

            {/* --- Vehicle List Table --- */}
             <div className="table-responsive rounded-4 border shadow-sm">
                <table className="table table-hover align-middle mb-0">
                    <thead className="table-secondary text-center">
                        <tr>
                            <th>ID</th>
                            <th>Type</th>
                            <th>Make/Model</th>
                            <th>Assigned Project</th>
                            <th>Operational</th>
                            <th>Next Service</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody className="text-center">
                         {vehicles?.map(v => (
                            <tr key={v.vehicle_equipment_id}>
                                <td>{v.vehicle_equipment_id}</td>
                                <td>{v.vehicle_equipment_type_name}</td>
                                <td>{v.make || '-'} {v.model || ''}</td>
                                <td>{v.assigned_project_id || 'Unassigned'}</td>
                                <td>{v.is_operational ? <i className="bi bi-check-circle-fill text-success"></i> : <i className="bi bi-x-circle-fill text-danger"></i>}</td>
                                <td>{formatDate(v.next_service_due_date)}</td>
                                <td>
                                     <button className="btn btn-sm btn-outline-info me-1" title="View Details" onClick={() => openDetailModal(v)}>
                                        <i className="bi bi-eye"></i>
                                    </button>
                                     <button className="btn btn-sm btn-outline-primary me-1" title="Edit" onClick={() => openEditModal(v)}>
                                        <i className="bi bi-pencil-square"></i>
                                    </button>
                                    <button className="btn btn-sm btn-outline-danger" title="Delete" onClick={() => openDeleteModal(v)}>
                                        <i className="bi bi-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>


            {/* Create Type Modal */}
            {showTypeModal && (
                <div className="modal show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <form onSubmit={handleCreateTypeSubmit}>
                                <div className="modal-header bg-secondary text-white">
                                    <h5 className="modal-title">Add New Vehicle Type</h5>
                                    <button type="button" className="btn-close btn-close-white" onClick={() => setShowTypeModal(false)}></button>
                                </div>
                                <div className="modal-body">
                                    {feedback && (
                                        <div className={`alert ${feedback.includes('success') ? 'alert-success' : 'alert-danger'} mb-3`}>
                                            {feedback}
                                        </div>
                                    )}
                                    <div className="mb-3">
                                        <label className="form-label">Type Name</label>
                                        <input 
                                            type="text" 
                                            className="form-control" 
                                            placeholder="e.g., Excavator, Trailer, Sedan" 
                                            value={newTypeName} 
                                            onChange={(e) => setNewTypeName(e.target.value)} 
                                            required 
                                        />
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-light" onClick={() => setShowTypeModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-dark" disabled={isSubmitting}>
                                        {isSubmitting ? 'Saving...' : 'Add Type'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Create Modal */}
            {showCreateModal && (
                <div className="modal show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content">
                            <form onSubmit={handleCreateSubmit}>
                                <div className="modal-header bg-primary text-white">
                                    <h5 className="modal-title">Add New Vehicle/Equipment</h5>
                                    <button type="button" className="btn-close btn-close-white" onClick={() => setShowCreateModal(false)}></button>
                                </div>
                                <div className="modal-body">
                                    {feedback && <div className={`alert ${feedback.includes('success') ? 'alert-success' : 'alert-danger'}`}>{feedback}</div>}
                                    {renderVehicleFormFields()}
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Add Vehicle'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Modal */}
            {showEditModal && selectedVehicle && (
                <div className="modal show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content">
                            <form onSubmit={handleEditSubmit}>
                                 <div className="modal-header bg-primary text-white">
                                    <h5 className="modal-title">Edit: {selectedVehicle.vehicle_equipment_id}</h5>
                                    <button type="button" className="btn-close btn-close-white" onClick={() => setShowEditModal(false)}></button>
                                </div>
                                <div className="modal-body">
                                    {feedback && <div className={`alert ${feedback.includes('success') ? 'alert-success' : 'alert-danger'}`}>{feedback}</div>}
                                    {renderVehicleFormFields()}
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save Changes'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

             {/* Detail Modal */}
            {showDetailModal && selectedVehicle && (
                <div className="modal show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
                    <div className="modal-dialog modal-dialog-centered modal-xl"> {/* Make modal wider */}
                        <div className="modal-content">
                             <div className="modal-header">
                                <h5 className="modal-title">Details: {selectedVehicle.vehicle_equipment_id} ({selectedVehicle.make} {selectedVehicle.model})</h5>
                                <button type="button" className="btn-close" onClick={() => setShowDetailModal(false)}></button>
                            </div>
                            <div className="modal-body">
                                <div className="row mb-3">
                                    <div className="col-md-3"><strong>Type:</strong> {selectedVehicle.vehicle_equipment_type_name}</div>
                                    <div className="col-md-3"><strong>Year:</strong> {selectedVehicle.year || '-'}</div>
                                    <div className="col-md-3"><strong>Purchase Date:</strong> {formatDate(selectedVehicle.purchase_date)}</div>
                                    <div className="col-md-3"><strong>Initial Cost:</strong> {formatCurrency(selectedVehicle.initial_cost)}</div>
                                </div>
                                <div className="row mb-3">
                                    <div className="col-md-3"><strong>Assigned Project:</strong> {selectedVehicle.assigned_project_id || 'Unassigned'}</div>
                                    <div className="col-md-3"><strong>Operational:</strong> {selectedVehicle.is_operational ? 'Yes' : 'No'}</div>
                                    <div className="col-md-3"><strong>Last Service:</strong> {formatDate(selectedVehicle.last_service_date)}</div>
                                    <div className="col-md-3"><strong>Next Service Due:</strong> {formatDate(selectedVehicle.next_service_due_date)}</div>
                                </div>
                                {selectedVehicle.notes && <div className="mb-3"><strong>Notes:</strong><p>{selectedVehicle.notes}</p></div>}

                                <h6 className="mt-4">Service History</h6>
                                {selectedVehicle.service_history && selectedVehicle.service_history.length > 0 ? (
                                    <div className="table-responsive" style={{maxHeight: '300px', overflowY: 'auto'}}>
                                        <table className="table table-sm table-bordered table-striped">
                                            <thead className='table-light'>
                                                <tr>
                                                    <th>Date</th>
                                                    <th>Description</th>
                                                    <th className='text-end'>Cost</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {selectedVehicle.service_history.map(sr => (
                                                    <tr key={sr.id}>
                                                        <td>{formatDate(sr.service_date)}</td>
                                                        <td>{sr.description}</td>
                                                        <td className='text-end'>{formatCurrency(sr.cost)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <p className="text-muted">No service history recorded.</p>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}


            {/* Delete Confirmation Modal */}
            {showDeleteModal && selectedVehicle && (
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
                                     <p>Are you sure you want to delete <strong>{selectedVehicle.vehicle_equipment_id} ({selectedVehicle.make} {selectedVehicle.model})</strong>? This action cannot be undone.</p>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowDeleteModal(false)}>Cancel</button>
                                <button type="button" className="btn btn-danger" onClick={handleDeleteConfirm} disabled={isSubmitting}>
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