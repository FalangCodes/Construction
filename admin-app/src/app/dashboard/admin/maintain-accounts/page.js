'use client';
import React, { useState, useMemo } from 'react'; // --- NEW: Imported useMemo
import useSWR, { mutate } from 'swr';
import { fetchSiteManagers, createSiteManager, deleteSiteManager } from '@/lib/api/accounts';
import { fetchProjects } from '@/lib/api/projects';
import "../admin.css"
import styles from "../../projects/Projects.module.css";

export default function MaintainAccountsPage() {
    // State for modals and forms
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newUser, setNewUser] = useState({
        username: '',
        manager_name: '',
        manager_surname: '',
        manager_email: '',
        password: '',
        manager_id: '',
        project_name: ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [feedback, setFeedback] = useState('');
    const [searchQuery, setSearchQuery] = useState(""); // This already exists

    // SWR data fetching hooks
    const { data: siteManagers, error: usersError, isLoading: usersLoading } = useSWR('siteManagers', fetchSiteManagers);
    const { data: projects } = useSWR('projects', fetchProjects);

    // --- NEW: Memoized filtering logic ---
    // This filters the managers based on the search query.
    const filteredManagers = useMemo(() => {
        if (!siteManagers) return [];
        return siteManagers.filter(user => {
            const fullName = `${user.manager_name} ${user.manager_surname}`.toLowerCase();
            const email = user.manager_email.toLowerCase();
            const project = (user.project || '').toLowerCase(); // Handle null project
            const searchTerm = searchQuery.toLowerCase();

            return fullName.includes(searchTerm) || email.includes(searchTerm) || project.includes(searchTerm);
        });
    }, [siteManagers, searchQuery]);


    if (usersLoading) {
        return (
            <div className="d-flex flex-column align-items-center justify-content-center" style={{ height: "80vh" }}>
                <div className="spinner-border text-primary mb-3" role="status" style={{ width: "4rem", height: "4rem" }}>
                    <span className="visually-hidden">Loading...</span>
                </div>
                <i className="bi bi-person-gear text-primary" style={{ fontSize: "2rem" }}></i>
                <p className="mt-2 fw-bold">Loading Accounts...</p>
            </div>
        );
    }

    if (usersError) return <div>Error loading users: {usersError.message}</div>;

    // --- Event Handlers (no changes needed in these) ---

    const handleDeleteClick = (user) => {
        setSelectedUser(user);
        setFeedback('');
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        if (!selectedUser) return;
        setIsSubmitting(true);
        try {
            await deleteSiteManager(selectedUser.id);
            setFeedback('Account deleted successfully!');
            mutate('siteManagers');
            setTimeout(() => {
                setShowDeleteModal(false);
                setFeedback('');
            }, 2000);
        } catch (error) {
            setFeedback(`Error: ${error.message}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCreateClick = () => {
        setNewUser({
            username: '',
            manager_name: '',
            manager_surname: '',
            manager_email: '',
            password: '',
            confirmPassword: '',
            manager_id: '',
            project_name: ''
        });
        setFeedback('');
        setShowCreateModal(true);
    };

    const handleCreateChange = (e) => {
        const { name, value } = e.target;
        setNewUser((prev) => ({ ...prev, [name]: value }));
    };

    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        if (newUser.password !== newUser.confirmPassword) {
            setFeedback("Passwords do not match.");
            return;
        }
        setIsSubmitting(true);
        setFeedback('');
        try {
            const { confirmPassword, ...accountData } = newUser;
            if (accountData.project_name === '') {
                accountData.project_name = null;
            }
            await createSiteManager(accountData);
            setFeedback('Account created successfully!');
            mutate('siteManagers');
            setTimeout(() => {
                setShowCreateModal(false);
                setFeedback('');
            }, 2000);
        } catch (error) {
            setFeedback(`Error: ${error.message}`);
        } finally {
            setIsSubmitting(false);
        }
    };
    
    // handleSearch is no longer needed as filtering is real-time

    return (
        <div className="container-fluid py-5">
            <div className="mb-2">
                <h1 className='fw-bold' style={{ borderBottom: '2px solid #dee2e6', paddingBottom: '10px', marginTop: "10px" }}>
                    Maintain Accounts
                </h1>
                <div className="row align-items-center my-3">
                    <div className="col d-flex justify-content-start">
                        <button className="btn btn-primary CreateAccount-btn" onClick={handleCreateClick}>
                            <i className="bi bi-plus-circle me-1"></i> Create Account
                        </button>
                    </div>
                    {/* --- MODIFIED: Search Input --- */}
                    <div className={`${styles.searchContainer} col-auto d-flex`}>
                        <input
                            type="text"
                            placeholder="Search..." // Updated placeholder
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)} // onChange now filters in real-time
                            className={styles.searchInput}
                        />
                    </div>
                </div>
            </div>
            <div className="table-responsive shadow-sm rounded-4">
                <table className="table table-bordered align-middle mb-0">
                    <thead className="table-secondary text-center">
                        <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Employee ID</th>
                            <th>Assigned Project</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody className="text-center">
                        {/* --- MODIFIED: Map over the new filtered list --- */}
                        {filteredManagers.map((user) => (
                            <tr key={user.id}>
                                <td>{user.manager_name} {user.manager_surname}</td>
                                <td>{user.manager_email}</td>
                                <td>{user.manager_id}</td>
                                <td>{user.project || 'Unassigned'}</td>
                                <td>
                                    <button className="btn btn-sm btn-danger" onClick={() => handleDeleteClick(user)}>
                                        <i className="bi bi-x-circle" style={{ fontSize: '1rem', marginRight: "5px" }}></i>
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* --- Modals (No changes needed here) --- */}
            {showDeleteModal && (
                <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">Confirm Deletion</h5>
                                <button type="button" className="btn-close" onClick={() => setShowDeleteModal(false)}></button>
                            </div>
                            <div className="modal-body">
                                {feedback ? (
                                    <div className="alert alert-info">{feedback}</div>
                                ) : (
                                    <p>Are you sure you want to delete the account for {selectedUser?.manager_name}?</p>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowDeleteModal(false)}>Cancel</button>
                                <button type="button" className="btn btn-danger" onClick={confirmDelete} disabled={isSubmitting}>
                                    {isSubmitting ? 'Deleting...' : 'Confirm Delete'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showCreateModal && (
                <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content">
                            <form onSubmit={handleCreateSubmit}>
                                <div className="modal-header bg-primary text-white"> {/* --- ADDED: bg-primary and text-white for better styling --- */}
                                    <h5 className="modal-title">Create New Account</h5>
                                    <button type="button" className="btn-close btn-close-white" onClick={() => setShowCreateModal(false)}></button>
                                </div>
                                <div className="modal-body">
                                    {feedback && <div className="alert alert-info">{feedback}</div>}
                                    <div className="row">
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Username</label>
                                            <input type="text" className="form-control" name="username" value={newUser.username} onChange={handleCreateChange} required />
                                        </div>
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Email</label>
                                            <input type="email" className="form-control" name="manager_email" value={newUser.manager_email} onChange={handleCreateChange} required />
                                        </div>
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">First Name</label>
                                            <input type="text" className="form-control" name="manager_name" value={newUser.manager_name} onChange={handleCreateChange} required />
                                        </div>
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Last Name</label>
                                            <input type="text" className="form-control" name="manager_surname" value={newUser.manager_surname} onChange={handleCreateChange} required />
                                        </div>
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Password</label>
                                            <input type="password" name="password" className="form-control" value={newUser.password} onChange={handleCreateChange} required />
                                        </div>
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Confirm Password</label>
                                            <input type="password" name="confirmPassword" className="form-control" value={newUser.confirmPassword} onChange={handleCreateChange} required />
                                        </div>
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Employee ID</label>
                                            <input type="text" className="form-control" name="manager_id" value={newUser.manager_id} onChange={handleCreateChange} required />
                                        </div>
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Assign Project (Optional)</label>
                                            <select className="form-select" name="project_name" value={newUser.project_name} onChange={handleCreateChange}>
                                                <option value="">-- Unassigned --</option>
                                                {projects?.map(p => (
                                                    <option key={p.project_id} value={p.project_name}>
                                                        {p.project_name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                                        {isSubmitting ? 'Creating...' : 'Create Account'}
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