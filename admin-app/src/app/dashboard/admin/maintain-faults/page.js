'use client';
import React, { useState, useEffect } from 'react';
import useSWR, { mutate } from 'swr';
import { fetchFaults, escalateFault, deleteFault } from '@/lib/api/faults'; 
import { fetchProjects } from '@/lib/api/projects';
import { fetchVehicles } from '@/lib/api/vehicles';

export default function MaintainFaultsPage() {
  const { data: faults, error, isLoading } = useSWR('faults', fetchFaults);
  const [selectedFault, setSelectedFault] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const { data: projects } = useSWR('projects', fetchProjects);
  const [deleteConfirmationNumber, setDeleteConfirmationNumber] = useState(null);    
  const [userInput, setUserInput] = useState('');
  const [deleteFeedback, setDeleteFeedback] = useState('');

  const [maintenanceData, setMaintenanceData] = useState({
    urgency_type: 'Medium',
    maintenance_cost: '',
    maintenance_type: '',
    project_id: '',
    vehicle_id: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [vehiclesForProject, setVehiclesForProject] = useState([]);
  const [isVehiclesLoading, setIsVehiclesLoading] = useState(false);
  
  useEffect(() => {
      const getVehiclesForSelectedProject = async () => {
        // If no project is selected in the form, clear the vehicle list
        if (!maintenanceData.project_id) {
          setVehiclesForProject([]);
          return;
        }

        setIsVehiclesLoading(true);
        try {
          // Fetch vehicles specifically for the selected project
          const vehicles = await fetchVehicles(maintenanceData.project_id);
          setVehiclesForProject(vehicles);
        } catch (error) {
          setFeedbackMessage(`Error fetching vehicles: ${error.message}`);
          setVehiclesForProject([]); // Clear the list on error
        } finally {
          setIsVehiclesLoading(false);
        }
      };

      getVehiclesForSelectedProject();
    }, [maintenanceData.project_id]);

  const handleMaintenanceClick = (fault) => {
    setSelectedFault(fault);
    setFeedbackMessage('');
    setMaintenanceData({
      urgency_type: 'Medium',
      maintenance_cost: '',
      maintenance_type: '',
      project_id: '',
      vehicle_id: '',
    });
    setShowMaintenanceModal(true);
  };

  const handleDeleteClick = (fault) => {
    setSelectedFault(fault);
    const randomNumber = Math.floor(1000 + Math.random() * 9000);
    setDeleteConfirmationNumber(randomNumber);
    setUserInput("");
    setDeleteFeedback("");
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (userInput !== String(deleteConfirmationNumber)) {
      setDeleteFeedback('The number you entered does not match.');
      return;
    }

    if (!selectedFault) return;

    setIsSubmitting(true);
    setDeleteFeedback('Deleting...');

    try {
      await deleteFault(selectedFault.id);
      setDeleteFeedback('Fault deleted successfully!');
      mutate('faults'); 
      setTimeout(() => {
        setShowDeleteModal(false);
      }, 2000);
    } catch (error) {
      setDeleteFeedback(`Error: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setMaintenanceData(prev => ({ ...prev, [name]: value }));
  };

  const confirmAddToMaintenance = async (e) => {
    e.preventDefault();
    if (!maintenanceData.project_id || !maintenanceData.vehicle_id) {
      setFeedbackMessage('Please select a project and a vehicle.');
      return;
    }
    if (!selectedFault) return;
    setIsSubmitting(true);
    try {
      await escalateFault(selectedFault.id, maintenanceData);
      setFeedbackMessage('Successfully created maintenance request!');
      mutate('faults'); 
      setTimeout(() => {
        setShowMaintenanceModal(false);
      }, 2000);
    } catch (error) {
      setFeedbackMessage(`Error: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

 if (isLoading) {
  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center"
      style={{ height: "80vh" }}
    >
      <div
        className="spinner-border text-primary mb-3"
        role="status"
        style={{ width: "4rem", height: "4rem" }}
      >
        <span className="visually-hidden">Loading...</span>
      </div>
      <span style={{ fontSize: "2rem" }}>🚧</span>
      <p className="mt-2 fw-bold">Hard hats on, Under construction...</p>
    </div>
  );
} 


  if (error) return <div>Error: {error.message}</div>;

  return (
    <div className="container-fluid mt-5">
      <h1 style={{ borderBottom: "2px solid #dee2e6", paddingBottom: "10px", marginTop:"70px" }}>Maintain Faults</h1>
<div className="table-responsive mt-5">
  <table 
    className="table table-bordered shadow-sm" 
    style={{ borderRadius: "12px", overflow: "hidden" }}
  >
    <thead className="table-secondary text-center">
      <tr>
        <th>Date</th>
        <th>Manager</th>
        <th>Fault Type</th>
        <th>Location</th>
        <th>Description</th>
        <th>Actions</th>
      </tr>
    </thead>
    <tbody className="text-center align-middle">
      {faults.map((fault) => (
        <tr key={fault.id}>
          <td>{fault.fault_date}</td>
          <td>{fault.manager}</td>
          <td>{fault.fault_type}</td>
          <td>{fault.site_location}</td>
          <td>{fault.description}</td>
          <td>
            {fault.is_escalated ? (
              <span className="fw-bold text-success">Added to Maintenance</span>
            ) : (
              <div className="d-flex justify-content-center gap-2">
                <button
                  className="btn btn-sm btn-warning d-inline-flex align-items-center shadow-sm text-white fw-bold"
                  onClick={() => handleMaintenanceClick(fault)}
                >
                  <i className="bi bi-wrench-adjustable me-1 text-white fw-bold"></i>
                  Add to Maintenance
                </button>
                <button
                  className="btn btn-sm btn-danger d-inline-flex align-items-center shadow-sm text-white fw-bold"
                  onClick={() => handleDeleteClick(fault)}
                >
                  <i className="bi bi-trash me-1 text-white fw-bold"></i>
                  Delete
                </button>
              </div>
            )}
          </td>
        </tr>
      ))}
    </tbody>
  </table>
</div>


      {/* --- Maintenance Modal --- */}
      {showMaintenanceModal && selectedFault && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <form onSubmit={confirmAddToMaintenance}>
                <div className="modal-header bg-warning text-white">
                  <h5 className="modal-title">Add to Maintenance</h5>
                  <button
                    type="button"
                    className="btn-close btn-close-white"
                    onClick={() => setShowMaintenanceModal(false)}
                  ></button>
                </div>
                <div className="modal-body">
                  {feedbackMessage ? (
                    <div className="text-dark fw-bold">{feedbackMessage}</div>
                  ) : (
                    <>
                      <p><strong>Fault Description:</strong> {selectedFault.description}</p>
                      <hr />
                      <div className="mb-3">
                        <label htmlFor="project_id" className="form-label">Project</label>
                        <select
                          className="form-select"
                          id="project_id"
                          name="project_id"
                          value={maintenanceData.project_id}
                          onChange={handleFormChange}
                          required
                        >
                          <option value="" disabled>-- Select a Project --</option>
                          {projects?.map((p) => (
                            <option key={p.project_id} value={p.project_id}>{p.project_id}</option>
                          ))}
                        </select>
                      </div>
                      <div className="mb-3">
                        <label htmlFor="vehicle_id" className="form-label">Vehicle/Equipment</label>
                        <select
                          className="form-select"
                          id="vehicle_id"
                          name="vehicle_id"
                          value={maintenanceData.vehicle_id}
                          onChange={handleFormChange}
                          disabled={!maintenanceData.project_id || isVehiclesLoading} // Disable until project is selected
                          required
                        >
                          <option value="" disabled>-- Select a Vehicle --</option>
                          {isVehiclesLoading ? (
                            <option disabled>Loading vehicles...</option>
                          ) : (
                            // This now uses the new, filtered list of vehicles
                            vehiclesForProject.map((v) => (
                              <option key={v.vehicle_equipment_id} value={v.vehicle_equipment_id}>
                                {v.vehicle_equipment_type} ({v.vehicle_equipment_id})
                              </option>
                            ))
                          )}
                        </select>
                      </div>
                      <div className="mb-3">
                        <label htmlFor="maintenance_type" className="form-label">Maintenance Type</label>
                        <input
                          type="text"
                          className="form-control"
                          id="maintenance_type"
                          name="maintenance_type"
                          value={maintenanceData.maintenance_type}
                          onChange={handleFormChange}
                          required
                        />
                      </div>
                      <div className="mb-3">
                        <label htmlFor="urgency_type" className="form-label">Urgency</label>
                        <select
                          className="form-select"
                          id="urgency_type"
                          name="urgency_type"
                          value={maintenanceData.urgency_type}
                          onChange={handleFormChange}
                          required
                        >
                          <option value="Low">Low</option>
                          <option value="Medium">Medium</option>
                          <option value="High">High</option>
                        </select>
                      </div>
                      <div className="mb-3">
                        <label htmlFor="maintenance_cost" className="form-label">Estimated Cost (R)</label>
                        <input
                          type="number"
                          step="0.01"
                          className="form-control"
                          id="maintenance_cost"
                          name="maintenance_cost"
                          value={maintenanceData.maintenance_cost}
                          onChange={handleFormChange}
                          required
                        />
                      </div>
                    </>
                  )}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowMaintenanceModal(false)}>
                    Cancel
                  </button>
                  {!feedbackMessage && (
                    <button type="submit" className="btn btn-warning text-white" disabled={isSubmitting}>
                      {isSubmitting ? "Submitting..." : "Add fault"}
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && selectedFault && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header bg-danger text-white">
                <h5 className="modal-title">Confirm Deletion</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowDeleteModal(false)}></button>
              </div>
              <div className="modal-body">
                {deleteFeedback ? (
                  <div className="alert alert-info">{deleteFeedback}</div>
                ) : (
                  <>
                    <p>This action is irreversible. To confirm deletion, please type the following number:</p>
                    <h3 className="text-center my-3">{deleteConfirmationNumber}</h3>
                    <input
                      type="text"
                      className="form-control"
                      value={userInput}
                      onChange={(e) => setUserInput(e.target.value)}
                      placeholder="Enter the number to confirm"
                    />
                  </>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowDeleteModal(false)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={confirmDelete}
                  disabled={userInput !== String(deleteConfirmationNumber) || isSubmitting}
                >
                  {isSubmitting ? "Deleting..." : "Confirm Delete"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
    </div>
  );
}