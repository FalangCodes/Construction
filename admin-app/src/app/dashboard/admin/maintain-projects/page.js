"use client";
import React, { useState, useEffect } from "react";
import { Edit, Trash2 } from "lucide-react";
import useSWR, { mutate } from "swr";
import "../admin.css";
import {
  fetchProjects,
  fetchManagers,
  createProject,
  patchProject,
  fetchWorkflows,
} from "@/lib/api/projects";
import { createWorkflow, updateWorkflow, deleteWorkflow } from "@/lib/api/workflows";
import { fetchClients, createClient } from "@/lib/api/clients"; // NEW IMPORT
import VehiclesTable from "@/components/components/VehiclesTable";
import styles from "../../projects/Projects.module.css";

export default function MaintainProjectsPage() {
  const { data: projects, error, isLoading } = useSWR("projects", fetchProjects);
  const { data: managers } = useSWR("managers", fetchManagers);
  const { data: clients } = useSWR("clients", fetchClients); // NEW DATA

  const [editingRow, setEditingRow] = useState(null);
  const [editedData, setEditedData] = useState({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [openProjectId, setOpenProjectId] = useState(null);
  const [workflows, setWorkflows] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState({ message: "", type: "" });
  const [showAddWorkflowModal, setShowAddWorkflowModal] = useState(false);
  const [currentProject, setCurrentProject] = useState(null);
  const [detailsView, setDetailsView] = useState("workflows");
  const [searchQuery, setSearchQuery] = useState("");

  // --- NEW: State for "Add Project" Modal ---
  const [isAddingClient, setIsAddingClient] = useState(false);
  const [newClientData, setNewClientData] = useState({
      company_name: '', contact_person_name: '', contact_email: '', contact_phone: ''
  });

  // --- NEW: State for workflow editing ---
  const [editingWorkflowId, setEditingWorkflowId] = useState(null);
  const [editedWorkflowData, setEditedWorkflowData] = useState({});

  // --- NEW: State for delete confirmation modal ---
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [workflowToDelete, setWorkflowToDelete] = useState(null);
  const [deleteConfirmationNumber, setDeleteConfirmationNumber] = useState('');
  const [userDeleteInput, setUserDeleteInput] = useState('');

  useEffect(() => {
    if (feedback.message) {
      const timer = setTimeout(() => {
        setFeedback({ message: "", type: "" });
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [feedback]);

  const handleEdit = (id) => {
    setEditingRow(id);
    const projectToEdit = projects.find((project) => project.project_name === id);
    setEditedData(projectToEdit);
  };

  const handleCancel = () => {
    setEditingRow(null);
    setEditedData({});
  };

  const handleChange = (e) => {
    setEditedData({ ...editedData, [e.target.name]: e.target.value });
  };

  const handleSave = async (id) => {
    setIsSaving(true);
    setFeedback({ message: "", type: "" });
    try {
      const payload = {
        manager_id: editedData.manager_id, // Send ID explicitly
        budget: parseFloat(editedData.budget),
      };
      await patchProject(id, payload);
      mutate("projects");
      setFeedback({ message: "Project updated successfully!", type: "success" });
      setEditingRow(null);
      setEditedData({});
    } catch (error) {
      console.error("Update error:", error);
      setFeedback({ message: "Failed to update project. Please try again.", type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  // --- UPDATED: New Project Handler ---
  async function handleNewProjectSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    const formData = new FormData(event.target);
    
    try {
        let finalClientId = formData.get("client_id");

        // 1. If adding a new client inline
        if (isAddingClient) {
             const clientPayload = {
                 company_name: newClientData.company_name,
                 contact_person_name: newClientData.contact_person_name,
                 contact_email: newClientData.contact_email,
                 contact_phone: newClientData.contact_phone
             };
             const clientRes = await createClient(clientPayload);
             finalClientId = clientRes.id;
             mutate("clients");
        }

        if (!finalClientId) throw new Error("Client is required.");

        // 2. Create Project
        const newProject = {
            project_name: formData.get("projectName"),
            client_id: parseInt(finalClientId),
            manager_id: formData.get("manager") || null,
            location: formData.get("location"),
            budget: parseFloat(formData.get("budget")),
            initiation_date: formData.get("initiation_date") || new Date().toISOString().split("T")[0],
            end_date: formData.get("end_date") || null,
            description: formData.get("description")
        };

        await createProject(newProject);
        setShowAddModal(false);
        mutate("projects");
        setFeedback({ message: "Project created successfully!", type: "success" });
        
        // Reset local state
        setIsAddingClient(false);
        setNewClientData({ company_name: '', contact_person_name: '', contact_email: '', contact_phone: '' });

    } catch (error) {
      console.error("Create error:", error);
      setFeedback({ message: error.message || "Failed to create project.", type: "error" });
    } finally {
        setIsSaving(false);
    }
  }

  const handleToggleDetails = async (projectId) => {
    if (openProjectId === projectId) {
      setOpenProjectId(null);
    } else {
      setOpenProjectId(projectId);
      setDetailsView("workflows");
      try {
        const fetchedWorkflows = await fetchWorkflows(projectId);
        setWorkflows(fetchedWorkflows);
      } catch (error) {
        console.error("Error fetching workflows:", error);
      }
    }
  };

  // ... (Keep existing Workflow Handlers: handleOpenAddWorkflowModal, handleNewWorkflowSubmit, handleWorkflowEdit, etc.) ...
  const handleOpenAddWorkflowModal = (project) => {
    setCurrentProject(project);
    setShowAddWorkflowModal(true);
  };

  const handleCloseAddWorkflowModal = () => {
    setCurrentProject(null);
    setShowAddWorkflowModal(false);
  };

  async function handleNewWorkflowSubmit(event) {
    event.preventDefault();
    if (!currentProject) return;
    setIsSaving(true);
    const formData = new FormData(event.target);
    const newWorkflowData = {
      workflow_name: formData.get("workflowName"),
      workflow_budget: parseFloat(formData.get("workflowBudget")),
      status: formData.get("status"),
      project_name: currentProject.project_name,
    };
    try {
      await createWorkflow(newWorkflowData);
      handleCloseAddWorkflowModal();
      const updatedWorkflows = await fetchWorkflows(currentProject.project_name);
      setWorkflows(updatedWorkflows);
      setFeedback({ message: "Workflow added successfully!", type: "success" });
    } catch (error) {
      setFeedback({ message: `Failed to add workflow: ${error.message}`, type: "error" });
    } finally {
      setIsSaving(false);
    }
  }

  const handleWorkflowEdit = (workflow) => {
    setEditingWorkflowId(workflow.id);
    setEditedWorkflowData(workflow);
  };

  const handleWorkflowCancel = () => {
    setEditingWorkflowId(null);
    setEditedWorkflowData({});
  };

  const handleWorkflowChange = (e) => {
    setEditedWorkflowData({ ...editedWorkflowData, [e.target.name]: e.target.value });
  };

  const handleWorkflowSave = async (workflowId) => {
    setIsSaving(true);
    try {
      const payload = {
        workflow_name: editedWorkflowData.workflow_name,
        workflow_budget: parseFloat(editedWorkflowData.workflow_budget),
        total_spending: parseFloat(editedWorkflowData.total_spending),
        status: editedWorkflowData.status,
      };
      await updateWorkflow(workflowId, payload);
      setEditingWorkflowId(null);
      const updatedWorkflows = await fetchWorkflows(openProjectId);
      setWorkflows(updatedWorkflows);
      setFeedback({ message: "Workflow updated successfully!", type: "success" });
    } catch (error) {
      setFeedback({ message: `Failed to update workflow: ${error.message}`, type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenDeleteModal = (workflow) => {
    setWorkflowToDelete(workflow);
    setDeleteConfirmationNumber(String(Math.floor(1000 + Math.random() * 9000)));
    setShowDeleteModal(true);
  };

  const handleCloseDeleteModal = () => {
    setWorkflowToDelete(null);
    setShowDeleteModal(false);
    setUserDeleteInput('');
  };

  const handleConfirmDelete = async () => {
    if (userDeleteInput !== deleteConfirmationNumber) {
      setFeedback({ message: "Confirmation number does not match.", type: "error" });
      return;
    }
    setIsSaving(true);
    try {
      await deleteWorkflow(workflowToDelete.id);
      handleCloseDeleteModal();
      const updatedWorkflows = await fetchWorkflows(openProjectId);
      setWorkflows(updatedWorkflows);
      setFeedback({ message: "Workflow deleted successfully.", type: "success" });
    } catch (error) {
      setFeedback({ message: `Failed to delete workflow: ${error.message}`, type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSearch = () => {
    console.log("Searching for:", searchQuery);
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "not_started": return "text-secondary fw-bold";
      case "in_progress": return "text-primary fw-bold";
      case "completed": return "text-success fw-bold";
      case "delayed": return "text-danger fw-bold";
      case "on_hold": return "text-warning fw-bold";
      default: return "text-dark fw-bold";
    }
  };

  // --- New Client Input Handler ---
  const handleClientInputChange = (e) => {
      setNewClientData({...newClientData, [e.target.name]: e.target.value});
  };

  if (isLoading) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center" style={{ height: "80vh" }}>
        <div className="spinner-border text-primary mb-3" role="status" style={{ width: "4rem", height: "4rem" }}><span className="visually-hidden">Loading...</span></div>
        <i className="bi bi-cone-striped text-warning" style={{ fontSize: "2rem" }}></i>
        <p className="mt-2 fw-bold">Constructing Projects...</p>
      </div>
    );
  }

  if (error) return <div>Error fetching data</div>;

  return (
    <div className="container-fluid mt-5 maintain-projects" aria-label="Maintain Projects Page">
      <div className="mb-5">
        <h1 className="fw-bold" style={{ borderBottom: "2px solid #dee2e6", paddingBottom: "10px", marginTop: "70px" }}>Maintain Projects</h1>
        <div className="row align-items-center justify-content-between" style={{ marginTop: "20px" }}>
          <div className="col-auto">
            <button
              className="btn btn-primary add-project-btn"
              onClick={() => setShowAddModal(true)}
              title="Add a new project"
            >
              <i className="bi bi-plus-circle me-2"></i>
              Add New Project
            </button>
          </div>

          <div className={`${styles.searchContainer} col-auto d-flex`}>
            <input
              type="text"
              placeholder="Search Project"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => { if (e.key === "Enter") handleSearch(); }}
              className={styles.searchInput}
            />
          </div>
        </div>
      </div>

      {/* --- Projects Table --- */}
      <div className="table-responsive shadow-sm rounded-4 border mt-3" role="region" aria-label="Projects Table" style={{ marginBottom: "20px" }}>
        {feedback.message && (<div className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-danger'}`} role="alert">{feedback.message}</div>)}
        <table className="table table-bordered align-middle mb-0">
          <thead className="table-secondary">
            <tr>
              <th>Project Name</th>
              <th>Client</th>
              <th>Start Date</th>
              <th>Deadline</th>
              <th>Location</th>
              <th>Budget(R)</th>
              <th>Spending(R)</th>
              <th style={{ whiteSpace: "nowrap", width: "1%" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(() => {
              const filteredProjects = projects?.filter(project =>
                project.project_name.toLowerCase().includes(searchQuery.toLowerCase())
              ) || [];

              if (filteredProjects.length === 0 && searchQuery) {
                return (
                  <tr>
                    <td colSpan="8" className="text-center py-5">
                      <div className="d-flex flex-column align-items-center">
                        <i className="bi bi-search" style={{ fontSize: '3rem', color: '#999' }}></i>
                        <h5 className="mt-3">No projects found</h5>
                        <p className="text-muted">Try searching with a different project name</p>
                        <button onClick={() => setSearchQuery("")} className="btn btn-primary btn-sm">Clear Search</button>
                      </div>
                    </td>
                  </tr>
                );
              }
              return filteredProjects.map((project) => (
                <React.Fragment key={project.project_name}>
                  <tr>
                    <td>{project.project_name}</td>
                    <td>{project.client_name}</td>
                    <td>{project.initiation_date}</td>
                    <td>{project.end_date || "-"}</td>
                    <td>{project.location}</td>
                    <td>
                      {editingRow === project.project_name ? (<input type="number" name="budget" value={editedData.budget} onChange={handleChange} className="form-control" />) : (parseFloat(project.budget).toFixed(2))}
                    </td>
                    <td>{parseFloat(project.total_spending).toFixed(2)}</td>
                    <td className="actions-cell" style={{ whiteSpace: "nowrap", width: "1%" }}>
                      {editingRow === project.project_name ? (
                        <>
                          <button onClick={() => handleSave(project.project_name)} className="btn btn-primary btn-sm me-2" style={{ width: "80px" }} title="Save" disabled={isSaving}>{isSaving ? <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> : <><i className="bi bi-check-circle-fill me-1"></i>Save</>}</button>
                          <button onClick={handleCancel} className="btn btn-secondary btn-sm me-2" title="Cancel"><i className="bi bi-x-circle-fill me-1"></i>Cancel</button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => handleEdit(project.project_name)} className="btn btn-primary btn-sm me-2" title="Edit Project" style={{ width: "65px" }}><Edit size={18} /></button>
                          <button onClick={() => handleToggleDetails(project.project_name)} className={`btn btn-sm text-info fw-bold ${openProjectId === project.project_name ? "bg-info border-info text-white" : "border-info text-info"}`} title={openProjectId === project.project_name ? "Hide Details" : "View Details"} style={{ transition: "all 0.3s", minWidth: "120px" }}>{openProjectId === project.project_name ? (<><i className="bi bi-x-circle me-1"></i> Hide Details</>) : (<><i className="bi bi-eye me-1"></i> View Details</>)}</button>
                        </>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan="8" className="p-0 border-0">
                      <div className={`collapse ${openProjectId === project.project_name ? "show" : ""}`} style={{ transition: "all 0.5s ease" }}>
                        <div className="p-4 rounded shadow-sm" style={{ background: "#f8f9fa", border: "1px solid #dee2e6" }}>
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <div className="btn-group">
                              <button className={`btn btn-sm ${detailsView === 'workflows' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setDetailsView('workflows')} style={{ marginRight: "10px", borderRadius: "5px" }}>Workflows</button>
                              <button className={`btn btn-sm ${detailsView === 'vehicles' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setDetailsView('vehicles')} style={{ borderRadius: "5px" }}>Vehicles/Equipment</button>
                            </div>
                            <h6 className="fw-bold text-primary mb-0">Details for {project.project_name}</h6>
                          </div>
                          {detailsView === 'workflows' ? (
                            <div>
                              <div className="d-flex justify-content-end mb-2">
                                <button className="btn btn-primary btn-sm" onClick={() => handleOpenAddWorkflowModal(project)} title="Add a new workflow"><i className="bi bi-plus-circle me-2"></i>Add Workflow</button>
                              </div>
                              <table className="table table-sm table-bordered table-hover ">
                                <thead className="table-light">
                                  <tr>
                                    <th>Workflow Name</th>
                                    <th>Budget</th>
                                    <th>Total Spending</th>
                                    <th>Status</th>
                                    <th style={{ width: "1%" }}>Actions</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {workflows.length > 0 ? workflows.map((workflow) => (
                                    <tr key={workflow.id}>
                                      {editingWorkflowId === workflow.id ? (
                                        <>
                                          <td><input type="text" name="workflow_name" value={editedWorkflowData.workflow_name} onChange={handleWorkflowChange} className="form-control form-control-sm" /></td>
                                          <td><input type="number" name="workflow_budget" value={editedWorkflowData.workflow_budget} onChange={handleWorkflowChange} className="form-control form-control-sm" /></td>
                                          <td><input type="number" name="total_spending" value={editedWorkflowData.total_spending} onChange={handleWorkflowChange} className="form-control form-control-sm" /></td>
                                          <td>
                                            <select name="status" value={editedWorkflowData.status} onChange={handleWorkflowChange} className="form-select form-select-sm">
                                              <option value="not_started">Not Started</option>
                                              <option value="in_progress">In Progress</option>
                                              <option value="completed">Completed</option>
                                              <option value="delayed">Delayed</option>
                                              <option value="on_hold">On Hold</option>
                                            </select>
                                          </td>
                                          <td className="actions-cell" style={{ whiteSpace: "nowrap" }}>
                                            <button onClick={() => handleWorkflowSave(workflow.id)} className="btn btn-primary btn-sm me-2" disabled={isSaving}> <i className="bi bi-check-circle-fill me-1"></i>{isSaving ? '...' : 'Save'}</button>
                                            <button onClick={handleWorkflowCancel} className="btn btn-secondary btn-sm"><i className="bi bi-x-circle-fill me-1"></i>Cancel</button>
                                          </td>
                                        </>
                                      ) : (
                                        <>
                                          <td>{workflow.workflow_name}</td>
                                          <td>R {parseFloat(workflow.workflow_budget).toFixed(2)}</td>
                                          <td>R {parseFloat(workflow.total_spending).toFixed(2)}</td>
                                          <td className={getStatusColor(workflow.status)}>{workflow.status.replace(/_/g, ' ')}</td>
                                          <td className="actions-cell" style={{ whiteSpace: "nowrap" }}>
                                            <button onClick={() => handleWorkflowEdit(workflow)} className="btn btn-outline-primary btn-sm me-2"><Edit size={16} /></button>
                                            <button onClick={() => handleOpenDeleteModal(workflow)} className="btn btn-outline-danger btn-sm"><Trash2 size={16} /></button>
                                          </td>
                                        </>
                                      )}
                                    </tr>
                                  )) : (<tr><td colSpan="5" className="text-center">No workflows found for this project.</td></tr>)}
                                </tbody>
                              </table>
                            </div>
                          ) : (<VehiclesTable projectId={project.project_name} />)}
                        </div>
                      </div>
                    </td>
                  </tr>
                </React.Fragment>
              ))
            })()}
          </tbody>
        </table>
      </div>

      {/* --- UPDATED: Add Project Modal with Client Logic --- */}
      {showAddModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: "rgba(0, 0, 0, 0.45)" }}>
          <div className="modal-dialog modal-lg modal-dialog-centered" style={{ marginLeft: "300px" }}>
            <div className="modal-content shadow">
              <div className="modal-header" style={{ backgroundColor: "rgba(79, 146, 177, 1)" }}>
                <h5 className="modal-title text-white">Add New Project</h5>
                <button type="button" className="btn-close text-white" aria-label="Close modal" onClick={() => setShowAddModal(false)}></button>
              </div>
              <form className="modal-body" onSubmit={handleNewProjectSubmit}>
                
                {/* CLIENT SELECTION SECTION */}
                <div className="mb-3 border p-3 rounded bg-light">
                    <div className="d-flex justify-content-between mb-2">
                        <label className="form-label fw-bold">Client Details</label>
                        <div className="form-check form-switch">
                            <input className="form-check-input" type="checkbox" checked={isAddingClient} onChange={() => setIsAddingClient(!isAddingClient)} />
                            <label className="form-check-label small">New Client?</label>
                        </div>
                    </div>
                    
                    {!isAddingClient ? (
                        <select className="form-select" name="client_id" required>
                            <option value="">-- Select Client --</option>
                            {clients?.map(c => <option key={c.id} value={c.id}>{c.company_name}</option>)}
                        </select>
                    ) : (
                        <div className="row g-2">
                            <div className="col-6"><input className="form-control" name="company_name" placeholder="Company Name *" onChange={handleClientInputChange} required /></div>
                            <div className="col-6"><input className="form-control" name="contact_person_name" placeholder="Contact Person *" onChange={handleClientInputChange} required /></div>
                            <div className="col-6"><input className="form-control" name="contact_email" type="email" placeholder="Email *" onChange={handleClientInputChange} required /></div>
                            <div className="col-6"><input className="form-control" name="contact_phone" placeholder="Phone *" onChange={handleClientInputChange} required /></div>
                        </div>
                    )}
                </div>

                {/* PROJECT DETAILS */}
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="projectNameInput">Project Name *</label>
                    <input type="text" className="form-control" name="projectName" id="projectNameInput" placeholder="Enter project name" required />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="managerInput">Manager</label>
                    <select className="form-control" id="managerInput" name="manager">
                      <option value="">-- Select a manager --</option>
                      {managers?.map((m) => (
                        <option key={m.manager_id} value={m.manager_id}>{m.manager_name} {m.manager_surname} {m.project ? `(Busy on ${m.project.project_name})` : ''}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="locationInput">Location *</label>
                    <input type="text" className="form-control" name="location" id="locationInput" placeholder="Enter location" required />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="budgetInput">Budget (R) *</label>
                    <input type="number" step="0.01" className="form-control" name="budget" id="budgetInput" placeholder="Enter budget" required />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="startDateInput">Start Date</label>
                    <input type="date" className="form-control" name="initiation_date" id="startDateInput" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="endDateInput">Deadline</label>
                    <input type="date" className="form-control" name="end_date" id="endDateInput" />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Description</label>
                    <textarea className="form-control" name="description" rows="2"></textarea>
                  </div>
                </div>

                <div className="modal-footer mt-3">
                  <button className="btn btn-primary" title="Save Project" type="submit" disabled={isSaving}>
                    {isSaving ? <span className="spinner-border spinner-border-sm me-2"></span> : <i className="bi bi-check-circle-fill me-1"></i>}
                    Save Project
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)} title="Cancel">
                    <i className="bi bi-x-circle-fill me-1"></i>Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* --- Existing Workflow Modal --- */}
      {showAddWorkflowModal && currentProject && (<div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: "rgba(0, 0, 0, 0.45)" }}><div className="modal-dialog modal-dialog-centered" style={{ marginLeft: "400px" }}><div className="modal-content shadow"><div className="modal-header bg-primary"><h5 className="modal-title">Add New Workflow for {currentProject.project_name}</h5><button type="button" className="btn-close btn-close-white" aria-label="Close modal" onClick={handleCloseAddWorkflowModal}></button></div><form className="modal-body" onSubmit={handleNewWorkflowSubmit}><div className="row g-3"><div className="col-12"><label className="form-label" htmlFor="workflowNameInput">Workflow Name</label><input type="text" className="form-control" name="workflowName" id="workflowNameInput" placeholder="Enter workflow name" required /></div><div className="col-md-6"><label className="form-label" htmlFor="workflowBudgetInput">Budget (R)</label><input type="number" step="0.01" className="form-control" name="workflowBudget" id="workflowBudgetInput" placeholder="Enter budget" required /></div><div className="col-md-6"><label className="form-label" htmlFor="statusInput">Status</label><select className="form-select" name="status" id="statusInput" defaultValue="not_started" required><option value="not_started">Not Started</option><option value="in_progress">In Progress</option><option value="completed">Completed</option><option value="delayed">Delayed</option><option value="on_hold">On Hold</option></select></div></div><div className="modal-footer mt-3"><button className="btn btn-primary" title="Save Workflow" type="submit" disabled={isSaving}>{isSaving ? <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> : <><i className="bi bi-check-circle-fill me-1"></i>Save Workflow</>}</button><button type="button" className="btn btn-secondary" onClick={handleCloseAddWorkflowModal} title="Cancel adding workflow"><i className="bi bi-x-circle-fill me-1"></i>Cancel</button></div></form></div></div></div>)}

      {/* --- Existing Delete Modal --- */}
      {showDeleteModal && workflowToDelete && (
        <div className="modal show d-block" tabIndex="-1" role="dialog" style={{ backgroundColor: "rgba(0, 0, 0, 0.45)" }}>
          <div className="modal-dialog modal-dialog-centered" role="document">
            <div className="modal-content shadow">
              <div className="modal-header bg-danger text-white">
                <h5 className="modal-title">Confirm Deletion</h5>
                <button type="button" className="btn-close btn-close-white" aria-label="Close" onClick={handleCloseDeleteModal}></button>
              </div>
              <div className="modal-body">
                <p>Are you sure you want to permanently delete the workflow: <strong>{workflowToDelete.workflow_name}</strong>?</p>
                <p>This action cannot be undone. To confirm, please type the following number: <strong className="text-danger">{deleteConfirmationNumber}</strong></p>
                <input
                  type="text"
                  className="form-control"
                  value={userDeleteInput}
                  onChange={(e) => setUserDeleteInput(e.target.value)}
                  placeholder="Enter confirmation number"
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={handleCloseDeleteModal}>Cancel</button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleConfirmDelete}
                  disabled={isSaving || userDeleteInput !== deleteConfirmationNumber}
                >
                  {isSaving ? 'Deleting...' : 'Delete Workflow'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}