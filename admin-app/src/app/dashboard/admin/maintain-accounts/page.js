'use client';
import React, { useState, useMemo } from 'react';
import useSWR, { mutate } from 'swr';
import { fetchSiteManagers, createSiteManager, deleteSiteManager } from '@/lib/api/accounts';
import { fetchProjects } from '@/lib/api/projects';
import LoadingScreen from '@/components/components/LoadingScreen';
import "../admin.css";

export default function MaintainAccountsPage() {
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    
    // Updated Form State
    const [newUser, setNewUser] = useState({
        username: '',
        first_name: '',
        last_name: '',
        email: '',
        password: '',
        confirmPassword: '',
        employee_number: '',
        job_title: 'site_manager', // Default
        project_name: ''
    });
    
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [feedback, setFeedback] = useState('');
    const [searchQuery, setSearchQuery] = useState("");

    const { data: users, error, isLoading } = useSWR('systemUsers', fetchSiteManagers);
    const { data: projects } = useSWR('projects', fetchProjects);

    const filteredUsers = useMemo(() => {
        if (!users) return [];
        return users.filter(user => {
            const search = searchQuery.toLowerCase();
            return (
                user.first_name.toLowerCase().includes(search) ||
                user.last_name.toLowerCase().includes(search) ||
                user.email.toLowerCase().includes(search) ||
                (user.project_name || '').toLowerCase().includes(search)
            );
        });
    }, [users, searchQuery]);

    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        if (newUser.password !== newUser.confirmPassword) {
            setFeedback("Passwords do not match.");
            return;
        }
        setIsSubmitting(true);
        try {
            await createSiteManager({
                username: newUser.username,
                email: newUser.email,
                password: newUser.password,
                first_name: newUser.first_name,
                last_name: newUser.last_name,
                employee_number: newUser.employee_number,
                job_title: newUser.job_title,
                project_name: newUser.job_title === 'admin' ? null : newUser.project_name
            });
            setFeedback('Account created successfully!');
            mutate('systemUsers');
            setTimeout(() => { setShowCreateModal(false); setFeedback(''); }, 1500);
        } catch (error) {
            setFeedback(`Error: ${error.message}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteClick = (user) => {
        setSelectedUser(user);
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        if (!selectedUser) return;
        setIsSubmitting(true);
        try {
            await deleteSiteManager(selectedUser.id);
            mutate('systemUsers');
            setShowDeleteModal(false);
        } catch (err) {
            alert(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading) return <LoadingScreen message="Loading Accounts..." />;

    return (
        <div className="container-fluid mt-5">
             <h1 className="fw-bold mb-4" style={{ borderBottom: "2px solid #dee2e6", paddingBottom: "10px", marginTop: "70px" }}>
                System Accounts
            </h1>

            <div className="d-flex justify-content-between mb-3">
                <button className="btn btn-primary shadow-sm" onClick={() => { setFeedback(''); setShowCreateModal(true); }}>
                    <i className="bi bi-person-plus-fill me-2"></i> Add New User
                </button>
                <input
                    type="text"
                    className="form-control w-25"
                    placeholder="Search users..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>

            <div className="table-responsive shadow-sm rounded-3 border bg-white">
                <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                        <tr>
                            <th>Employee</th>
                            <th>Role</th>
                            <th>Username / Email</th>
                            <th>Assigned Project</th>
                            <th className="text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers.map((user) => (
                            <tr key={user.id}>
                                <td className="fw-bold">
                                    {user.first_name} {user.last_name}
                                    <div className="small text-muted">{user.employee_number}</div>
                                </td>
                                <td>
                                    <span className={`badge ${user.job_title === 'admin' ? 'bg-danger' : 'bg-primary'}`}>
                                        {user.job_title.replace('_', ' ').toUpperCase()}
                                    </span>
                                </td>
                                <td>
                                    <div>{user.username}</div>
                                    <div className="small text-muted">{user.email}</div>
                                </td>
                                <td>
                                    {user.project_name ? (
                                        <span className="text-success fw-bold">{user.project_name}</span>
                                    ) : (
                                        <span className="text-muted small fst-italic">Unassigned</span>
                                    )}
                                </td>
                                <td className="text-center">
                                    <button className="btn btn-sm btn-outline-danger" onClick={() => handleDeleteClick(user)}>
                                        <i className="bi bi-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* CREATE MODAL */}
            {showCreateModal && (
                <div className="modal show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
                    <div className="modal-dialog modal-lg modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header bg-primary text-white">
                                <h5 className="modal-title">Create System User</h5>
                                <button className="btn-close btn-close-white" onClick={() => setShowCreateModal(false)}></button>
                            </div>
                            <div className="modal-body">
                                {feedback && <div className={`alert ${feedback.includes('Error') ? 'alert-danger' : 'alert-success'}`}>{feedback}</div>}
                                <form onSubmit={handleCreateSubmit}>
                                    <div className="row g-3">
                                        {/* Role Selection */}
                                        <div className="col-12">
                                            <label className="form-label fw-bold">Role / Access Level</label>
                                            <select 
                                                className="form-select" 
                                                value={newUser.job_title}
                                                onChange={e => setNewUser({...newUser, job_title: e.target.value})}
                                            >
                                                <option value="site_manager">Site Manager</option>
                                                <option value="admin">Administrator (Full Access)</option>
                                            </select>
                                        </div>

                                        {/* Personal Info */}
                                        <div className="col-md-6">
                                            <label className="form-label">First Name</label>
                                            <input className="form-control" required 
                                                value={newUser.first_name} 
                                                onChange={e => setNewUser({...newUser, first_name: e.target.value})} 
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Last Name</label>
                                            <input className="form-control" required 
                                                value={newUser.last_name} 
                                                onChange={e => setNewUser({...newUser, last_name: e.target.value})} 
                                            />
                                        </div>
                                        
                                        {/* Login Info */}
                                        <div className="col-md-6">
                                            <label className="form-label">Username</label>
                                            <input className="form-control" required 
                                                value={newUser.username} 
                                                onChange={e => setNewUser({...newUser, username: e.target.value})} 
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Email</label>
                                            <input type="email" className="form-control" required 
                                                value={newUser.email} 
                                                onChange={e => setNewUser({...newUser, email: e.target.value})} 
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label">Password</label>
                                            <input type="password" className="form-control" required 
                                                value={newUser.password} 
                                                onChange={e => setNewUser({...newUser, password: e.target.value})} 
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Confirm Password</label>
                                            <input type="password" className="form-control" required 
                                                value={newUser.confirmPassword} 
                                                onChange={e => setNewUser({...newUser, confirmPassword: e.target.value})} 
                                            />
                                        </div>

                                        {/* Employee Details */}
                                        <div className="col-md-6">
                                            <label className="form-label">Employee ID</label>
                                            <input className="form-control" required placeholder="EMP-001"
                                                value={newUser.employee_number} 
                                                onChange={e => setNewUser({...newUser, employee_number: e.target.value})} 
                                            />
                                        </div>

                                        {/* Project (Only for Site Managers) */}
                                        <div className="col-md-6">
                                            <label className="form-label">Assign Project</label>
                                            <select 
                                                className="form-select"
                                                value={newUser.project_name}
                                                onChange={e => setNewUser({...newUser, project_name: e.target.value})}
                                                disabled={newUser.job_title === 'admin'}
                                            >
                                                <option value="">-- Unassigned --</option>
                                                {projects?.map(p => <option key={p.project_name} value={p.project_name}>{p.project_name}</option>)}
                                            </select>
                                            {newUser.job_title === 'admin' && <div className="form-text">Admins have global access.</div>}
                                        </div>

                                        <div className="col-12 mt-4">
                                            <button type="submit" className="btn btn-primary w-100" disabled={isSubmitting}>
                                                {isSubmitting ? 'Creating...' : 'Create Account'}
                                            </button>
                                        </div>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            {/* DELETE MODAL (Simplified for brevity, logic is in handleConfirm) */}
            {showDeleteModal && (
                <div className="modal show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header bg-danger text-white">
                                <h5 className="modal-title">Confirm Deletion</h5>
                                <button className="btn-close btn-close-white" onClick={() => setShowDeleteModal(false)}></button>
                            </div>
                            <div className="modal-body">
                                Are you sure you want to delete <strong>{selectedUser?.first_name}</strong>? 
                                This will remove their login access and employee profile.
                            </div>
                            <div className="modal-footer">
                                <button className="btn btn-secondary" onClick={() => setShowDeleteModal(false)}>Cancel</button>
                                <button className="btn btn-danger" onClick={confirmDelete} disabled={isSubmitting}>Delete</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}