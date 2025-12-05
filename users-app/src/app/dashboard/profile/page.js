'use client';
import React, { useEffect, useState } from 'react';
import { fetchProfile } from '@/lib/api/profile';
import LoadingScreen from '@/components/components/LoadingScreen';
import './Profile.css';

export default function ProfilePage() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchProfile().then(data => {
            setProfile(data);
            setLoading(false);
        }).catch(err => {
            console.error(err);
            setLoading(false);
        });
    }, []);

    if (loading) return <LoadingScreen message="Loading Profile..." />;
    if (!profile) return <div className="alert alert-warning m-4">Profile not found.</div>;

    // Helper to format currency
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' }).format(amount || 0);
    };

    return (
        <div className="container-fluid py-4">
            <h2 className="fw-bold mb-4">My Profile</h2>
            
            <div className="card shadow-sm border-0">
                <div className="card-body">
                    <div className="row g-4">
                        {/* Avatar / Identity Section */}
                        <div className="col-md-4 text-center border-end">
                            <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center mx-auto mb-3 shadow-sm" style={{width: '120px', height: '120px', fontSize: '3rem'}}>
                                {profile.first_name?.charAt(0)}{profile.last_name?.charAt(0)}
                            </div>
                            <h3 className="fw-bold mb-1">{profile.first_name} {profile.last_name}</h3>
                            <div className="badge bg-dark text-uppercase mb-3 px-3 py-2">{profile.job_title?.replace('_', ' ')}</div>
                            
                            <p className="text-muted mb-1"><i className="bi bi-person-badge me-2"></i>{profile.employee_number}</p>
                            <p className="text-muted"><i className="bi bi-card-heading me-2"></i>{profile.id_number || 'No ID Linked'}</p>
                        </div>

                        {/* Details Section */}
                        <div className="col-md-8 px-md-5">
                            
                            {/* Project Assignment */}
                            <h5 className="mb-3 text-primary fw-bold border-bottom pb-2">Assignment</h5>
                            <div className="row mb-3">
                                <div className="col-sm-4 text-muted fw-semibold">Current Site</div>
                                <div className="col-sm-8">
                                    {profile.assigned_project ? (
                                        <span className="fs-5 fw-bold text-success">
                                            <i className="bi bi-geo-alt-fill me-2"></i>
                                            {profile.assigned_project.project_name}
                                        </span>
                                    ) : (
                                        <span className="badge bg-secondary">Unassigned / Head Office</span>
                                    )}
                                </div>
                            </div>

                            {/* Compensation (Private) */}
                            <h5 className="mb-3 text-primary fw-bold border-bottom pb-2 mt-4">Contract & Compensation</h5>
                            <div className="row mb-2">
                                <div className="col-sm-4 text-muted fw-semibold">Contract Type</div>
                                <div className="col-sm-8 text-capitalize fw-bold">{profile.pay_type}</div>
                            </div>
                            <div className="row mb-2">
                                <div className="col-sm-4 text-muted fw-semibold">Rate / Salary</div>
                                <div className="col-sm-8 font-monospace">
                                    {formatCurrency(profile.base_rate)} 
                                    <span className="text-muted small fw-normal ms-2">
                                        ({profile.pay_type === 'hourly' ? 'per hour' : profile.pay_type === 'daily' ? 'per day' : 'per month'})
                                    </span>
                                </div>
                            </div>
                            
                            {/* Contact Info */}
                            <h5 className="mb-3 text-primary fw-bold border-bottom pb-2 mt-4">Contact Details</h5>
                            <div className="row mb-2">
                                <div className="col-sm-4 text-muted fw-semibold">Address</div>
                                <div className="col-sm-8">{profile.address || 'No address on file'}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}