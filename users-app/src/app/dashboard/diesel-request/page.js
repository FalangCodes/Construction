// frontend-app/src/app/dashboard/diesel-request/page.js

'use client';

import React, { useState, useEffect } from 'react';
import { createDieselRequest } from '@/lib/api/diesel';
import { fetchMyProject } from '@/lib/api/projects';
import { fetchVehicles } from '@/lib/api/vehicles'; // This fetches ALL vehicles now
import { fetchProjectWorkflows } from '@/lib/api/workflows';
import styles from './DieselRequest.css';
import LoadingScreen from '@/components/components/LoadingScreen';

const DieselRequestPage = () => {
    const [myProject, setMyProject] = useState(null);
    const [vehicles, setVehicles] = useState([]);
    const [workflows, setWorkflows] = useState([]);
    const [selectedVehicle, setSelectedVehicle] = useState('');
    const [selectedWorkflow, setSelectedWorkflow] = useState('');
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
                    // Fetch all vehicles and project workflows
                    const [allVehicles, workflowsData] = await Promise.all([
                        fetchVehicles(), // No arguments
                        fetchProjectWorkflows(projectData.project_name)
                    ]);
                    
                    // Filter vehicles for this project
                    const projectVehicles = allVehicles.filter(v => v.assigned_project_name === projectData.project_name);
                    setVehicles(projectVehicles);
                    
                    setWorkflows(workflowsData);
                }
            } catch (err) {
                console.error("Load Error:", err);
                setError('Failed to load project information. Please try again later.');
            } finally {
                setLoading(false);
            }
        };
        loadInitialData();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        console.group("📝 Form Submit: Diesel Request");
        
        setSubmitted(true);
        setError('');
        setSuccess('');

        // Log current state
        console.log("Current State:", {
            myProject,
            selectedVehicle,
            selectedWorkflow,
            quantity
        });

        if (!myProject || !selectedVehicle || !quantity || !selectedWorkflow) {
            console.warn("⚠️ Validation Failed: Missing required fields");
            console.groupEnd();
            setError('Please fill in all required fields, including the workflow.');
            return;
        }

        const quantityNum = parseFloat(quantity);
        console.log("Parsed Quantity:", quantityNum);

        if (isNaN(quantityNum) || quantityNum <= 0) {
            console.warn("⚠️ Validation Failed: Invalid quantity");
            console.groupEnd();
            setError('Please enter a valid, positive quantity.');
            return;
        }

        // Prepare the payload
        const requestData = {
            vehicle_id: selectedVehicle,     // Should be string ID like "TRUCK-001"
            workflow_id: parseInt(selectedWorkflow), // Should be integer ID
            quantity: quantityNum,
        };

        console.log("Payload prepared for API:", requestData);

        try {
            await createDieselRequest(requestData);
            console.log("🎉 Submission Successful");
            setSuccess('Diesel request submitted successfully!');
            setSelectedVehicle('');
            setSelectedWorkflow('');
            setQuantity('');
            setSubmitted(false);
        } catch (err) {
            console.error("❌ Caught Error in Component:", err);
            setError(err.message || 'An error occurred while submitting the request.');
        } finally {
            console.groupEnd();
            setLoading(false); // Ensure loading is false if you used it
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
                    <input type="text" id="project" value={myProject.project_name} className="form-control" disabled />
                </div>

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
                                {/* Handle new schema field names if needed, e.g. vehicle_equipment_type_name */}
                                {vehicle.vehicle_equipment_type_name || vehicle.vehicle_equipment_type} ({vehicle.vehicle_equipment_id})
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