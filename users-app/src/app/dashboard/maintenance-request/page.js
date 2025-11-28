// frontend-app/src/app/dashboard/maintenance-request/page.js
'use client';

import React, { useState, useEffect } from 'react';
import { createMaintenanceRequest } from '@/lib/api/maintenance';
import { fetchMyProject } from '@/lib/api/projects';
import { fetchVehicles } from '@/lib/api/vehicles';
import { fetchProjectWorkflows } from '@/lib/api/workflows'; // Import workflow fetcher
import LoadingScreen from '@/components/components/LoadingScreen';
import './MaintenanceRequest.css';

const MaintenanceRequestPage = () => {
    const [vehicles, setVehicles] = useState([]);
    const [workflows, setWorkflows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false); // Added submission state

    const [formData, setFormData] = useState({
        vehicle_id: '',
        workflow_id: '', // Added workflow
        maintenance_type: '',
        urgency_type: 'Normal', // Default
        description: '',
        site_location: '',
        maintenance_cost: '', // This is the QUOTE amount
        is_breakdown: false,  // New Toggle
    });

    useEffect(() => {
        const loadData = async () => {
            try {
                const project = await fetchMyProject();
                if (project) {
                    setFormData(prev => ({ ...prev, site_location: project.location }));
                    
                    // Fetch vehicles and workflows in parallel
                    const [allVehicles, projectWorkflows] = await Promise.all([
                        fetchVehicles(),
                        fetchProjectWorkflows(project.project_name)
                    ]);

                    // Filter vehicles for this project
                    const myVehicles = allVehicles.filter(v => v.assigned_project_id === project.project_name);
                    setVehicles(myVehicles);
                    setWorkflows(projectWorkflows);
                }
            } catch (err) {
                console.error(err);
                setError('Failed to load project data.');
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setIsSubmitting(true);

        // Validation
        if (!formData.vehicle_id || !formData.maintenance_type || !formData.maintenance_cost) {
            setError('Please fill in all required fields (Vehicle, Type, Cost).');
            setIsSubmitting(false);
            return;
        }

        try {
            await createMaintenanceRequest({
                ...formData,
                workflow_id: formData.workflow_id ? parseInt(formData.workflow_id) : null,
                maintenance_cost: parseFloat(formData.maintenance_cost)
            });
            
            setSuccess('Maintenance request submitted successfully!');
            // Reset form but keep location
            setFormData(prev => ({
                vehicle_id: '',
                workflow_id: '',
                maintenance_type: '',
                urgency_type: 'Normal',
                description: '',
                site_location: prev.site_location,
                maintenance_cost: '',
                is_breakdown: false
            }));
        } catch (err) {
            setError(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <LoadingScreen icon="bi-tools" message="Loading Form..." />;

    return (
        <div className="maintenance-request-container">
            <h1 className="fw-bold mb-4">Request Maintenance</h1>
            
            <div className="card shadow-sm">
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        
                        {/* Vehicle Selection */}
                        <div className="mb-3">
                            <label className="form-label fw-bold">Vehicle / Equipment</label>
                            <select 
                                className="form-select"
                                value={formData.vehicle_id}
                                onChange={(e) => setFormData({...formData, vehicle_id: e.target.value})}
                                required
                            >
                                <option value="">Select Asset...</option>
                                {vehicles.map(v => (
                                    <option key={v.vehicle_equipment_id} value={v.vehicle_equipment_id}>
                                        {v.vehicle_equipment_type} - {v.make} {v.model} ({v.vehicle_equipment_id})
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Breakdown Toggle - The Important Bit */}
                        <div className="mb-4 p-3 border rounded bg-light">
                            <div className="form-check form-switch">
                                <input 
                                    className="form-check-input" 
                                    type="checkbox" 
                                    id="breakdownSwitch"
                                    checked={formData.is_breakdown}
                                    onChange={(e) => setFormData({...formData, is_breakdown: e.target.checked})}
                                />
                                <label className="form-check-label fw-bold" htmlFor="breakdownSwitch">
                                    Is the vehicle currently broken down (Not Operational)?
                                </label>
                            </div>
                            {formData.is_breakdown && (
                                <div className="alert alert-warning mt-2 mb-0 py-2 small">
                                    <i className="bi bi-exclamation-triangle-fill me-2"></i>
                                    <strong>Warning:</strong> Submitting this will immediately mark the vehicle as <strong>Non-Operational</strong> in the system.
                                </div>
                            )}
                        </div>

                        <div className="row">
                            <div className="col-md-6 mb-3">
                                <label className="form-label">Maintenance Type</label>
                                <input 
                                    type="text" 
                                    className="form-control" 
                                    placeholder="e.g. Service, Tyre Replacement, Hydraulic Fix"
                                    value={formData.maintenance_type}
                                    onChange={(e) => setFormData({...formData, maintenance_type: e.target.value})}
                                    required 
                                />
                            </div>
                            <div className="col-md-6 mb-3">
                                <label className="form-label">Workflow (Optional)</label>
                                <select 
                                    className="form-select"
                                    value={formData.workflow_id}
                                    onChange={(e) => setFormData({...formData, workflow_id: e.target.value})}
                                >
                                    <option value="">Select Workflow...</option>
                                    {workflows.map(wf => (
                                        <option key={wf.id} value={wf.id}>{wf.workflow_name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Cost & Urgency */}
                        <div className="row">
                            <div className="col-md-6 mb-3">
                                <label className="form-label fw-bold">Quoted Cost (R)</label>
                                <div className="input-group">
                                    <span className="input-group-text">R</span>
                                    <input 
                                        type="number" 
                                        step="0.01"
                                        className="form-control" 
                                        placeholder="0.00"
                                        value={formData.maintenance_cost}
                                        onChange={(e) => setFormData({...formData, maintenance_cost: e.target.value})}
                                        required 
                                    />
                                </div>
                                <div className="form-text">Enter the exact amount from the mechanic's quote.</div>
                            </div>
                            <div className="col-md-6 mb-3">
                                <label className="form-label">Urgency</label>
                                <select 
                                    className="form-select"
                                    value={formData.urgency_type}
                                    onChange={(e) => setFormData({...formData, urgency_type: e.target.value})}
                                >
                                    <option value="Normal">Normal</option>
                                    <option value="High">High</option>
                                    <option value="Critical">Critical</option>
                                </select>
                            </div>
                        </div>

                        <div className="mb-3">
                            <label className="form-label">Description of Fault/Work</label>
                            <textarea 
                                className="form-control" 
                                rows="3"
                                value={formData.description}
                                onChange={(e) => setFormData({...formData, description: e.target.value})}
                                required
                            ></textarea>
                        </div>

                        {error && <div className="alert alert-danger">{error}</div>}
                        {success && <div className="alert alert-success">{success}</div>}

                        <button type="submit" className="btn btn-primary w-100" disabled={isSubmitting}>
                            {isSubmitting ? 'Submitting...' : 'Submit Request'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default MaintenanceRequestPage;