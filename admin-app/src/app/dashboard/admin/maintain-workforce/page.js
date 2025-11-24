'use client';
import React, { useState, useMemo } from 'react';
import useSWR, { mutate } from 'swr';
import { fetchWorkers, createWorker, updateWorker } from '@/lib/api/attendance';
import { fetchProjects } from '@/lib/api/projects';
import LoadingScreen from '@/components/components/LoadingScreen';

export default function MaintainWorkforcePage() {
    const { data: workers, error: workersError, isLoading } = useSWR('workers', fetchWorkers);
    const { data: projects } = useSWR('projects', fetchProjects);

    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({ first_name: '', last_name: '', id_number: '', daily_rate: '', project_id: '' });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [feedback, setFeedback] = useState('');
    const [filterProject, setFilterProject] = useState('All');

    // Filter Logic
    const filteredWorkers = useMemo(() => {
        if (!workers) return [];
        if (filterProject === 'All') return workers;
        // Note: backend returns 'project' as an ID or Name depending on schema. 
        // Assuming schema returns just project ID or we match logic. 
        // Let's filter by checking the project ID manually if needed.
        // Actually, in your WorkerSchema, we didn't add project_name resolver yet?
        // Let's assume the list shows all for now.
        return workers.filter(w => filterProject === 'All' || w.project === parseInt(filterProject) || w.project_name === filterProject);
    }, [workers, filterProject]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.project_id) {
            setFeedback("Please select a project.");
            return;
        }

        setIsSubmitting(true);
        setFeedback('');
        
        try {
             // Backend expects: first_name, last_name, id_number, daily_rate, project_id
             const payload = {
                 ...formData,
                 daily_rate: parseFloat(formData.daily_rate),
                 // project_id is already in formData from the select input
             };

             await createWorker(payload);
             mutate('workers');
             setFeedback('Worker added successfully!');
             setFormData({ first_name: '', last_name: '', id_number: '', daily_rate: '', project_id: '' });
             setTimeout(() => setShowModal(false), 3000);

        } catch (error) {
            setFeedback(error.message || "Failed to create worker");
        } finally {
            setIsSubmitting(false);
            setTimeout(() => setFeedback(''), 2500);
        }
    };

    const toggleActive = async (worker) => {
        try {
            await updateWorker(worker.id, { is_active: !worker.is_active });
            mutate('workers');
        } catch (err) {
            alert("Failed to update status");
        }
    };

    if (isLoading) return <LoadingScreen icon="bi-people" message="Loading Workforce..." />;

    return (
        <div className="container-fluid">
            <h1 className="fw-bold mb-4" style={{ borderBottom: "2px solid #dee2e6", paddingBottom: "10px", marginTop: "70px" }}>Maintain Workforce</h1>

            <div className="d-flex justify-content-between mb-4">
                <div className="d-flex gap-2">
                    <select className="form-select" value={filterProject} onChange={(e) => setFilterProject(e.target.value)}>
                        <option value="All">All Projects</option>
                        {projects?.map(p => <option key={p.project_name} value={p.project_name}>{p.project_name}</option>)}
                    </select>
                </div>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                    <i className="bi bi-person-plus-fill me-2"></i> Add New Worker
                </button>
            </div>

            <div className="table-responsive shadow-sm rounded-4 border">
                <table className="table table-hover align-middle mb-0">
                    <thead className="table-secondary">
                        <tr>
                            <th>Name</th>
                            <th>ID Number</th>
                            <th>Daily Rate</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredWorkers.map(worker => (
                            <tr key={worker.id} className={!worker.is_active ? 'table-active text-muted' : ''}>
                                <td className="fw-bold">{worker.first_name} {worker.last_name}</td>
                                <td>{worker.id_number || '-'}</td>
                                <td>R {worker.daily_rate}</td>
                                <td>
                                    {worker.is_active ? 
                                        <span className="badge bg-success">Active</span> : 
                                        <span className="badge bg-secondary">Inactive</span>
                                    }
                                </td>
                                <td>
                                    <div className="form-check form-switch">
                                        <input 
                                            className="form-check-input" 
                                            type="checkbox" 
                                            checked={worker.is_active} 
                                            onChange={() => toggleActive(worker)}
                                        />
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Modal would go here - currently placeholder */}
            {/* Add Worker Modal */}
            {showModal && (
                <div className="modal show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <form onSubmit={handleSubmit}>
                                <div className="modal-header bg-primary text-white">
                                    <h5 className="modal-title">Add New Worker</h5>
                                    <button type="button" className="btn-close btn-close-white" onClick={() => setShowModal(false)}></button>
                                </div>
                                <div className="modal-body">
                                    {feedback && <div className={`alert ${feedback.includes('success') ? 'alert-success' : 'alert-danger'}`}>{feedback}</div>}
                                    
                                    <div className="row g-3">
                                        <div className="col-md-6">
                                            <label className="form-label">First Name <span className="text-danger">*</span></label>
                                            <input type="text" className="form-control" required 
                                                value={formData.first_name} 
                                                onChange={e => setFormData({...formData, first_name: e.target.value})} 
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Last Name <span className="text-danger">*</span></label>
                                            <input type="text" className="form-control" required 
                                                value={formData.last_name} 
                                                onChange={e => setFormData({...formData, last_name: e.target.value})} 
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">ID Number</label>
                                            <input type="text" className="form-control" 
                                                value={formData.id_number} 
                                                onChange={e => setFormData({...formData, id_number: e.target.value})} 
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Daily Rate (R) <span className="text-danger">*</span></label>
                                            <input type="number" step="0.01" className="form-control" required 
                                                value={formData.daily_rate} 
                                                onChange={e => setFormData({...formData, daily_rate: e.target.value})} 
                                            />
                                        </div>
                                        <div className="col-12">
                                            <label className="form-label">Assign to Project <span className="text-danger">*</span></label>
                                            <select className="form-select" required 
                                                value={formData.project_id} 
                                                onChange={e => setFormData({...formData, project_id: e.target.value})}
                                            >
                                                <option value="">-- Select Project --</option>
                                                {projects?.map(p => (
                                                    <option key={p.project_name} value={p.project_name}>{p.project_name}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                                        {isSubmitting ? 'Adding...' : 'Add Worker'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}