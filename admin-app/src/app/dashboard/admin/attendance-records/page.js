// admin-app/src/app/dashboard/admin/attendance-records/page.js
'use client';
import React, { useState, useMemo } from 'react';
import useSWR, { mutate } from 'swr';
import { previewPayRun, finalizePayRun, fetchPayRunHistory } from '@/lib/api/attendance';
import { generateOTP } from '@/lib/api/security';
import { fetchProjects } from '@/lib/api/projects';
import LoadingScreen from '@/components/components/LoadingScreen';
import './AttendanceRecords.css';

export default function AttendanceRecordsPage() {
    // --- STATE ---
    const [activeTab, setActiveTab] = useState('new'); // 'new' or 'history'
    const [selectedProject, setSelectedProject] = useState('');
    
    // Date Ranges (Default to: 21st of last month -> 20th of this month)
    const [startDate, setStartDate] = useState(() => {
        const d = new Date();
        d.setMonth(d.getMonth() - 1);
        d.setDate(21);
        return d.toISOString().split('T')[0];
    });
    const [endDate, setEndDate] = useState(() => {
        const d = new Date();
        d.setDate(20);
        return d.toISOString().split('T')[0];
    });

    // Modal & Action State
    const [showSecureModal, setShowSecureModal] = useState(false);
    const [otpStep, setOtpStep] = useState(1);
    const [otpCode, setOtpCode] = useState("");
    const [otpError, setOtpError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    // --- DATA FETCHING ---
    const { data: projects, isLoading: projectsLoading } = useSWR('projects', fetchProjects);
    
    // Only fetch PREVIEW if tab is 'new' and project is selected
    const { data: previewData, error: previewError, isLoading: previewLoading } = useSWR(
        (activeTab === 'new' && selectedProject) ? ['preview', selectedProject, startDate, endDate] : null,
        () => previewPayRun(selectedProject, startDate, endDate)
    );

    // Only fetch HISTORY if tab is 'history' and project is selected
    const { data: historyData, isLoading: historyLoading } = useSWR(
        (activeTab === 'history' && selectedProject) ? ['history', selectedProject] : null,
        () => fetchPayRunHistory(selectedProject)
    );

    // --- CALCULATIONS ---
    const grandTotal = useMemo(() => {
        if (!previewData) return 0;
        return previewData.reduce((acc, worker) => acc + worker.total_pay_due, 0);
    }, [previewData]);

    // --- HANDLERS ---

    const handleInitiateApproval = () => {
        setShowSecureModal(true);
        setOtpStep(1);
        setOtpCode("");
        setOtpError("");
    };

    const handleSendCode = async () => {
        setIsSubmitting(true);
        try {
            await generateOTP();
            setOtpStep(2);
        } catch (err) {
            setOtpError("Failed to send email. Check system logs.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleFinalize = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await finalizePayRun({
                project_name: selectedProject,
                start_date: startDate,
                end_date: endDate,
                otp_code: otpCode
            });
            
            alert("Payroll Finalized Successfully!");
            setShowSecureModal(false);
            setActiveTab('history'); // Switch to history tab to see the new record
            mutate(['history', selectedProject]); // Refresh history
        } catch (err) {
            setOtpError(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Helper to get doc link (S3 or Local)
    const getDocLink = (url) => {
        if (!url) return null;
        if (url.startsWith('http')) return url;
        const API_HOST = process.env.NEXT_PUBLIC_API_BASE_URL?.replace('/api', '') || '';
        return `${API_HOST}${url}`;
    };

    if (projectsLoading) return <LoadingScreen message="Loading Projects..." />;

    return (
        <div className="container-fluid mt-5">
            {/* --- HEADER --- */}
            <div className="d-flex justify-content-between align-items-center mb-4" style={{ marginTop: "70px", borderBottom: "2px solid #dee2e6", paddingBottom: "10px" }}>
                <h1 className="fw-bold m-0">Payroll Management</h1>
                
                {/* Project Selector (Global for page) */}
                <div style={{minWidth: '250px'}}>
                    <select 
                        className="form-select form-select-lg shadow-sm border-primary" 
                        value={selectedProject} 
                        onChange={(e) => setSelectedProject(e.target.value)}
                    >
                        <option value="">-- Select Project to Begin --</option>
                        {projects?.map(p => (
                            <option key={p.project_name} value={p.project_name}>{p.project_name}</option>
                        ))}
                    </select>
                </div>
            </div>

            {!selectedProject ? (
                <div className="text-center py-5 text-muted bg-white border rounded-4 shadow-sm">
                    <i className="bi bi-bank display-1 mb-3 text-secondary"></i>
                    <h3>Select a project above to manage payroll</h3>
                </div>
            ) : (
                <>
                    {/* --- TABS --- */}
                    <ul className="nav nav-tabs nav-fill mb-4 fw-bold">
                        <li className="nav-item">
                            <button 
                                className={`nav-link ${activeTab === 'new' ? 'active' : ''}`}
                                onClick={() => setActiveTab('new')}
                            >
                                <i className="bi bi-play-circle me-2"></i>Current Pay Run
                            </button>
                        </li>
                        <li className="nav-item">
                            <button 
                                className={`nav-link ${activeTab === 'history' ? 'active' : ''}`}
                                onClick={() => setActiveTab('history')}
                            >
                                <i className="bi bi-clock-history me-2"></i>Run History & Bank Files
                            </button>
                        </li>
                    </ul>

                    {/* === TAB 1: NEW PAY RUN === */}
                    {activeTab === 'new' && (
                        <div className="fade-in">
                            {/* Date Controls */}
                            <div className="card border-0 shadow-sm mb-4 p-3 bg-light">
                                <div className="row g-3 align-items-end">
                                    <div className="col-md-3">
                                        <label className="form-label fw-bold small text-uppercase text-muted">Cycle Start</label>
                                        <input type="date" className="form-control" value={startDate} onChange={e => setStartDate(e.target.value)} />
                                    </div>
                                    <div className="col-md-3">
                                        <label className="form-label fw-bold small text-uppercase text-muted">Cycle End</label>
                                        <input type="date" className="form-control" value={endDate} onChange={e => setEndDate(e.target.value)} />
                                    </div>
                                    <div className="col-md-6 text-end">
                                        {grandTotal > 0 && (
                                            <button className="btn btn-success btn-lg px-4 shadow" onClick={handleInitiateApproval}>
                                                <i className="bi bi-check2-circle me-2"></i>
                                                Approve R {grandTotal.toLocaleString()}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Preview Table */}
                            {previewLoading ? (
                                <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
                            ) : (
                                <div className="card border-0 shadow-sm">
                                    <div className="table-responsive rounded-3">
                                        <table className="table table-hover align-middle mb-0">
                                            <thead className="table-secondary">
                                                <tr>
                                                    <th>Worker</th>
                                                    <th>Days Worked</th>
                                                    <th>Normal Hrs</th>
                                                    <th>Overtime Hrs</th>
                                                    <th className="text-end">Total Pay</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {previewData && previewData.length > 0 ? previewData.map(row => (
                                                    <tr key={row.worker_id}>
                                                        <td className="fw-bold">{row.worker_name}</td>
                                                        <td>{row.total_days}</td>
                                                        <td>{row.total_normal_hours}</td>
                                                        <td>{row.total_overtime_hours}</td>
                                                        <td className="text-end fw-bold text-success">
                                                            R {row.total_pay_due.toFixed(2)}
                                                        </td>
                                                    </tr>
                                                )) : (
                                                    <tr><td colSpan="5" className="text-center py-4">No attendance data found for this period.</td></tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* === TAB 2: HISTORY === */}
                    {activeTab === 'history' && (
                        <div className="fade-in">
                            {historyLoading ? (
                                <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
                            ) : (
                                <div className="card border-0 shadow-sm">
                                    <div className="table-responsive rounded-3">
                                        <table className="table table-hover align-middle mb-0">
                                            <thead className="table-dark">
                                                <tr>
                                                    <th>Run Date (Created)</th>
                                                    <th>Pay Cycle</th>
                                                    <th>Workers Paid</th>
                                                    <th className="text-end">Total Payout</th>
                                                    <th className="text-center">Bank File</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {historyData && historyData.length > 0 ? historyData.map(run => (
                                                    <tr key={run.id}>
                                                        <td>{new Date(run.created_at).toLocaleDateString()}</td>
                                                        <td>
                                                            <span className="badge bg-light text-dark border">
                                                                {run.start_date} <i className="bi bi-arrow-right mx-1"></i> {run.end_date}
                                                            </span>
                                                        </td>
                                                        <td>{run.total_workers}</td>
                                                        <td className="text-end fw-bold">R {run.total_payout.toLocaleString()}</td>
                                                        <td className="text-center">
                                                            {run.payment_file_url ? (
                                                                <a 
                                                                    href={getDocLink(run.payment_file_url)} 
                                                                    target="_blank" 
                                                                    rel="noreferrer"
                                                                    download
                                                                    className="btn btn-sm btn-outline-primary"
                                                                >
                                                                    <i className="bi bi-download me-1"></i> CSV
                                                                </a>
                                                            ) : (
                                                                <span className="text-muted">-</span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                )) : (
                                                    <tr><td colSpan="5" className="text-center py-4">No previous pay runs found.</td></tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}

            {/* --- SECURE MODAL (Same as before, simplified) --- */}
            {showSecureModal && (
                <div className="modal show d-block" style={{backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(2px)'}}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content border-0 shadow-lg">
                            <div className="modal-header bg-dark text-white">
                                <h5 className="modal-title"><i className="bi bi-shield-lock-fill text-warning me-2"></i> Approve Pay Run</h5>
                                <button className="btn-close btn-close-white" onClick={() => setShowSecureModal(false)}></button>
                            </div>
                            <div className="modal-body p-4 text-center">
                                {otpStep === 1 && (
                                    <>
                                        <p className="mb-3">You are locking the pay cycle from <strong>{startDate}</strong> to <strong>{endDate}</strong>.</p>
                                        <h2 className="text-success fw-bold mb-4">R {grandTotal.toLocaleString()}</h2>
                                        <button className="btn btn-primary w-100" onClick={handleSendCode} disabled={isSubmitting}>
                                            {isSubmitting ? "Sending..." : "Send Security Code"}
                                        </button>
                                    </>
                                )}
                                {otpStep === 2 && (
                                    <form onSubmit={handleFinalize}>
                                        <div className="mb-3">Enter the 6-digit code sent to your email:</div>
                                        <input 
                                            type="text" 
                                            className="form-control form-control-lg text-center fw-bold mb-3"
                                            maxLength={6}
                                            value={otpCode}
                                            onChange={e => setOtpCode(e.target.value)}
                                            autoFocus
                                        />
                                        {otpError && <div className="text-danger small mb-3">{otpError}</div>}
                                        <button className="btn btn-success w-100" disabled={isSubmitting}>
                                            {isSubmitting ? "Verifying..." : "Verify & Finalize"}
                                        </button>
                                    </form>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}