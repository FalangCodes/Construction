'use client';

import React, { useState, useEffect } from 'react';
import { createMaintenanceRequest } from '@/lib/api/maintenance';
import { fetchMyProject } from '@/lib/api/projects';
import { fetchVehicles } from '@/lib/api/vehicles';
import { fetchProjectWorkflows } from '@/lib/api/workflows';
import LoadingScreen from '@/components/components/LoadingScreen';
import styles from './MaintenanceRequest.css';

const MaintenanceRequestPage = () => {
    // --- 2. ADD NEW STATE FOR WORKFLOWS ---
    const [myProject, setMyProject] = useState(null);
    const [vehicles, setVehicles] = useState([]);
    const [workflows, setWorkflows] = useState([]); // New state
    const [selectedVehicle, setSelectedVehicle] = useState('');
    const [selectedWorkflow, setSelectedWorkflow] = useState(''); // New state
    const [siteLocation, setSiteLocation] = useState('');
    const [description, setDescription] = useState('');
    const [urgency, setUrgency] = useState('');
    const [cost, setCost] = useState('');
    const [type, setType] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitted, setSubmitted] = useState(false);

    useEffect(() => {
        const loadInitialData = async () => {
            try {
                const projectData = await fetchMyProject();
                setMyProject(projectData);

                if (projectData) {
                    const [vehiclesData, workflowsData] = await Promise.all([
                        fetchVehicles(projectData.project_name),
                        fetchProjectWorkflows(projectData.project_name)
                    ]);
                    setVehicles(vehiclesData);
                    setWorkflows(workflowsData);
                }
            } catch (err) {
                setError('Failed to load project information. Please try again later.');
            } finally {
                setLoading(false);
            }
        };
        loadInitialData();
    }, []);

    const getValidationClass = (value, required = false) => {
        if (!submitted) return '';
        return required && !value ? 'is-invalid' : 'is-valid';
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitted(true);
        setError('');
        setSuccess('');

        // --- 3. UPDATE VALIDATION AND SUBMISSION LOGIC ---
        if (!myProject || !selectedWorkflow || !selectedVehicle || !siteLocation || !description || !urgency || !cost || !type) {
            setError('Please fill in all required fields, including the workflow.');
            return;
        }

        const costNum = parseFloat(cost);
        if (isNaN(costNum) || costNum < 0) {
            setError('Please enter a valid, non-negative cost.');
            return;
        }

        const requestData = {
            workflow_id: parseInt(selectedWorkflow), // Add workflow_id
            vehicle_id: selectedVehicle,
            site_location: siteLocation,
            description: description,
            urgency_type: urgency,
            maintenance_cost: costNum,
            maintenance_type: type,
        };

        try {
            await createMaintenanceRequest(requestData);
            setSuccess('Maintenance request submitted successfully!');
            setSelectedVehicle('');
            setSelectedWorkflow('');
            setSiteLocation('');
            setDescription('');
            setUrgency('');
            setCost('');
            setType('');
            setSubmitted(false);
        } catch (err) {
            setError(err.message || 'An error occurred while submitting the request.');
        }
    };

    if (loading) {
        return <LoadingScreen icon="bi-gear" message="Loading Maintenance Request page..." />;
    }

    if (!myProject) {
        return (
            <div className="maintenance-request-container">
                <h2>Create Maintenance Request</h2>
                <div className="alert alert-warning">
                    You are not assigned to a project, so you cannot create maintenance requests.
                </div>
            </div>
        );
    }


    return (
        <div className="maintenance-request-container">
            <h2>Create Maintenance Request</h2>
            <form onSubmit={handleSubmit} className="maintenance-request-form" noValidate>
                <div className="form-group">
                    <label htmlFor="project">Project</label>
                    <input type="text" id="project" value={myProject.project_name} className="form-control" disabled />
                </div>

                {/* --- 4. ADD THE NEW WORKFLOW DROPDOWN --- */}
                <div className="form-group">
                    <label htmlFor="workflow">Workflow</label>
                    <select
                        id="workflow"
                        value={selectedWorkflow}
                        onChange={(e) => setSelectedWorkflow(e.target.value)}
                        className={`form-control ${getValidationClass(selectedWorkflow, true)}`}
                        required
                    >
                        <option value="">Select a workflow</option>
                        {workflows.map((wf) => (
                            <option key={wf.id} value={wf.id}>
                                {wf.workflow_name}
                            </option>
                        ))}
                    </select>
                    {submitted && !selectedWorkflow && <div className="invalid-feedback">Workflow is required.</div>}
                </div>

                <div className="form-group">
                    <label htmlFor="vehicle">Vehicle / Equipment</label>
                    <select
                        id="vehicle"
                        value={selectedVehicle}
                        onChange={(e) => setSelectedVehicle(e.target.value)}
                        className={`form-control ${getValidationClass(selectedVehicle, true)}`}
                        required
                    >
                        <option value="">Select a vehicle or equipment</option>
                        {vehicles.map((vehicle) => (
                            <option key={vehicle.vehicle_equipment_id} value={vehicle.vehicle_equipment_id}>
                                {vehicle.vehicle_equipment_type_name || vehicle.vehicle_equipment_type} ({vehicle.vehicle_equipment_id})
                            </option>
                        ))}
                    </select>
                    {submitted && !selectedVehicle && <div className="invalid-feedback">Vehicle is required.</div>}
                </div>

                <div className="form-group">
                    <label htmlFor="type">Maintenance Type</label>
                    <input
                        type="text"
                        id="type"
                        value={type}
                        onChange={(e) => setType(e.target.value)}
                        className={getValidationClass(type, true)}
                        placeholder="e.g., Engine Repair, Tire Replacement"
                        required
                    />
                    {submitted && !type && <div className="invalid-feedback">Maintenance type is required.</div>}
                </div>

                <div className="form-group">
                    <label htmlFor="urgency">Urgency</label>
                    <select
                        id="urgency"
                        value={urgency}
                        onChange={(e) => setUrgency(e.target.value)}
                        className={getValidationClass(urgency, true)}
                        required
                    >
                        <option value="">Select urgency level</option>
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Critical">Critical</option>
                    </select>
                    {submitted && !urgency && <div className="invalid-feedback">Urgency is required.</div>}
                </div>

                <div className="form-group">
                    <label htmlFor="cost">Estimated Cost (R)</label>
                    <input
                        type="number"
                        id="cost"
                        value={cost}
                        onChange={(e) => setCost(e.target.value)}
                        className={getValidationClass(cost, true)}
                        placeholder="e.g., 1500.00"
                        required
                        step="0.01"
                        min="0"
                    />
                    {submitted && (!cost || parseFloat(cost) < 0) && (
                        <div className="invalid-feedback">Please enter a valid, non-negative cost.</div>
                    )}
                </div>

                <div className="form-group">
                    <label htmlFor="siteLocation">Location on Site</label>
                    <input
                        type="text"
                        id="siteLocation"
                        value={siteLocation}
                        onChange={(e) => setSiteLocation(e.target.value)}
                        className={getValidationClass(siteLocation, true)}
                        placeholder="e.g., Workshop, Gate 2"
                        required
                    />
                    {submitted && !siteLocation && <div className="invalid-feedback">Site location is required.</div>}
                </div>

                <div className="form-group">
                    <label htmlFor="description">Description of Issue</label>
                    <textarea
                        id="description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className={getValidationClass(description, true)}
                        rows="4"
                        required
                    ></textarea>
                    {submitted && !description && <div className="invalid-feedback">Description is required.</div>}
                </div>

                {error && <p className="error">{error}</p>}
                {success && <p className="success">{success}</p>}

                <button type="submit">Submit Request</button>
            </form>
        </div>
    );
};

export default MaintenanceRequestPage;
