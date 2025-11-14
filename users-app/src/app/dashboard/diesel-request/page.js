// frontend-app/src/app/dashboard/diesel-request/page.js

'use client';

import React, { useState, useEffect } from 'react';
import { createDieselRequest } from '@/lib/api/diesel';
import { fetchMyProject } from '@/lib/api/projects';
import { fetchVehicles } from '@/lib/api/vehicles';
// --- 1. IMPORT THE NEW WORKFLOWS FUNCTION ---
import { fetchProjectWorkflows } from '@/lib/api/workflows';
import styles from './DieselRequest.css';
import LoadingScreen from '@/components/components/LoadingScreen';

const DieselRequestPage = () => {
    // --- 2. ADD NEW STATE FOR WORKFLOWS ---
    const [myProject, setMyProject] = useState(null);
    const [vehicles, setVehicles] = useState([]);
    const [workflows, setWorkflows] = useState([]); // New state for workflows
    const [selectedVehicle, setSelectedVehicle] = useState('');
    const [selectedWorkflow, setSelectedWorkflow] = useState(''); // New state for selected workflow
    const [quantity, setQuantity] = useState('');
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
                    // Fetch both vehicles and workflows at the same time
                    const [vehiclesData, workflowsData] = await Promise.all([
                        fetchVehicles(projectData.project_id),
                        fetchProjectWorkflows(projectData.project_id)
                    ]);
                    setVehicles(vehiclesData);
                    setWorkflows(workflowsData); // Set the workflows
                }
            } catch (err) {
                setError('Failed to load project information. Please try again later.');
            } finally {
                setLoading(false);
            }
        };
        loadInitialData();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitted(true);
        setError('');
        setSuccess('');

        // --- 3. UPDATE VALIDATION AND SUBMISSION LOGIC ---
        if (!myProject || !selectedVehicle || !quantity || !selectedWorkflow) {
            setError('Please fill in all required fields, including the workflow.');
            return;
        }

        const quantityNum = parseFloat(quantity);
        if (isNaN(quantityNum) || quantityNum <= 0) {
            setError('Please enter a valid, positive quantity.');
            return;
        }

        const requestData = {
            vehicle_id: selectedVehicle,
            workflow_id: parseInt(selectedWorkflow), // Add workflow_id to the request
            quantity: quantityNum,
        };

        try {
            await createDieselRequest(requestData);
            setSuccess('Diesel request submitted successfully!');
            setSelectedVehicle('');
            setSelectedWorkflow(''); // Reset workflow dropdown
            setQuantity('');
            setSubmitted(false);
        } catch (err) {
            setError(err.message || 'An error occurred while submitting the request.');
        }
    };

    if (loading) {
        return <LoadingScreen icon="bi-fuel-pump" message="Preparing Diesel Request Form..." />;
    }
    
    if (!myProject) {
        return (
            <div className="diesel-request-container">
                <h2>Request Diesel</h2>
                <div className="alert alert-warning">
                    You are not assigned to a project, so you cannot create diesel requests.
                </div>
            </div>
        );
    }

    return (
        <div className="diesel-request-container">
            <h2>Request Diesel</h2>
            <form onSubmit={handleSubmit} className="diesel-request-form" noValidate>

                <div className="form-group">
                    <label htmlFor="project">Project: </label>
                    <input type="text" id="project" value={myProject.project_id} className="form-control" disabled />
                </div>

                {/* --- 4. ADD THE NEW WORKFLOW DROPDOWN --- */}
                <div className="form-group">
                    <label htmlFor="workflow">Workflow: </label>
                    <select
                        id="workflow"
                        value={selectedWorkflow}
                        onChange={(e) => setSelectedWorkflow(e.target.value)}
                        className={submitted && !selectedWorkflow ? "invalid-field" : ""}
                        required
                    >
                        <option value="">Select a workflow</option>
                        {workflows.map((wf) => (
                            <option key={wf.id} value={wf.id}>
                                {wf.workflow_name}
                            </option>
                        ))}
                    </select>
                    {submitted && !selectedWorkflow && (
                        <div className="error-message">Workflow is required.</div>
                    )}
                </div>

                <div className="form-group">
                    <label htmlFor="vehicle">Vehicle / Equipment: </label>
                    <select
                        id="vehicle"
                        value={selectedVehicle}
                        onChange={(e) => setSelectedVehicle(e.target.value)}
                        className={submitted && !selectedVehicle ? "invalid-field" : ""}
                        required
                    >
                        <option value="">Select a vehicle or equipment</option>
                        {vehicles.map((vehicle) => (
                            <option key={vehicle.vehicle_equipment_id} value={vehicle.vehicle_equipment_id}>
                                {vehicle.vehicle_equipment_type} ({vehicle.vehicle_equipment_id})
                            </option>
                        ))}
                    </select>
                    {submitted && !selectedVehicle && (
                        <div className="error-message">Vehicle / Equipment is required.</div>
                    )}
                </div>

                <div className="form-group">
                    <label htmlFor="quantity">Quantity (Liters): </label>
                    <input
                        type="number"
                        id="quantity"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        placeholder="e.g., 150.5"
                        step="0.01"
                        min="0"
                        className={submitted && (!quantity || parseFloat(quantity) <= 0) ? "invalid-field" : ""}
                        required
                    />
                    {submitted && (!quantity || parseFloat(quantity) <= 0) && (
                        <div className="error-message">Quantity is required and must be greater than 0.</div>
                    )}
                </div>

                {error && <p className="error">{error}</p>}
                {success && <p className="success">{success}</p>}

                <button type="submit">Submit Request</button>
            </form>
        </div>
    );
};

export default DieselRequestPage;