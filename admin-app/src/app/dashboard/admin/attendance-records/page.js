'use client';
import React, { useState, useMemo } from 'react';
import useSWR, { mutate } from 'swr';
// --- NEW IMPORT ---
import { fetchMonthlyAttendance } from '@/lib/api/attendance';
import { finalizePayroll } from '@/lib/api/reports'; // Import the new action
import { fetchProjects } from '@/lib/api/projects';
import LoadingScreen from '@/components/components/LoadingScreen';
import { generateOTP } from '@/lib/api/security'; // <-- Import this
import './AttendanceRecords.css';

const getCurrentMonth = () => new Date().toISOString().slice(0, 7); // Returns "YYYY-MM"

export default function AttendanceRecordsPage() {
    const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
    const [selectedProject, setSelectedProject] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showSecureModal, setShowSecureModal] = useState(false);
    const [otpStep, setOtpStep] = useState(1); // 1 = Confirm, 2 = Enter Code
    const [otpCode, setOtpCode] = useState("");
    const [otpError, setOtpError] = useState("");
    const [otpLoading, setOtpLoading] = useState(false);

    const { data: projects, isLoading: projectsLoading } = useSWR('projects', fetchProjects);

    // Only fetch report if project is selected
    const { data: reportData, error: reportError, isLoading: reportLoading } = useSWR(
        selectedProject ? ['attendance', selectedProject, selectedMonth] : null,
        () => fetchMonthlyAttendance(selectedProject, selectedMonth)
    );

    const grandTotalPay = useMemo(() => {
        if (!reportData) return 0;
        return reportData.reduce((acc, worker) => acc + worker.total_pay_due, 0);
    }, [reportData]);

    // --- HELPER: Generate array of days for the table header ---
    const daysInMonth = useMemo(() => {
        if (!selectedMonth) return [];
        const [year, month] = selectedMonth.split('-');
        const date = new Date(year, month, 0).getDate(); // Get last day of month
        return Array.from({ length: date }, (_, i) => i + 1);
    }, [selectedMonth]);

    // --- HELPER: Find log for specific day ---
    const getLogForDay = (worker, day) => {
        // Logs come from backend with full date "2025-11-19"
        // We need to match the day part
        const targetDay = day < 10 ? `0${day}` : `${day}`;
        const targetDate = `${selectedMonth}-${targetDay}`;
        
        return worker.logs.find(log => log.date === targetDate);
    };

    const handleFinalizePayroll = async () => {
        if (!window.confirm(`Are you sure you want to finalize payroll for R${grandTotalPay.toFixed(2)}?\n\nThis will create a finance record and lock this month.`)) {
            return;
        }

        setIsSubmitting(true);
        try {
            await finalizePayroll(selectedProject, selectedMonth);
            alert("Payroll Finalized Successfully!");
            // Refresh data (maybe you want to disable the button after this)
            mutate(['attendance', selectedProject, selectedMonth]);
        } catch (error) {
            alert(error.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // --- RENDER CELL CONTENT ---
    const renderCell = (worker, day) => {
        const log = getLogForDay(worker, day);
        if (!log) return <span className="text-muted small">-</span>;

        if (log.status === 'present') {
            const totalHours = parseFloat(log.normal_hours) + parseFloat(log.overtime_hours);
            return (
                <span className="badge bg-success-subtle text-success border border-success-subtle" title={`Normal: ${log.normal_hours} | OT: ${log.overtime_hours}`}>
                    {totalHours}h
                </span>
            );
        }
        if (log.status === 'absent') return <span className="badge bg-danger">A</span>;
        if (log.status === 'sick') return <span className="badge bg-warning text-dark">S</span>;
        if (log.status === 'leave') return <span className="badge bg-info text-dark">L</span>;
        
        return "-";
    };

    // 1. Open Modal (Replaces old handleFinalizePayroll)
    const initiateApproval = () => {
        setShowSecureModal(true);
        setOtpStep(1);
        setOtpCode("");
        setOtpError("");
    };

    // 2. Send Code (Step 1 -> Step 2)
    const handleSendCode = async () => {
        setOtpLoading(true);
        try {
            await generateOTP();
            setOtpStep(2); // Move to input screen
        } catch (err) {
            setOtpError("Failed to send email. Please check system logs.");
        } finally {
            setOtpLoading(false);
        }
    };

    // 3. Verify & Finalize (Step 2 -> Done)
    const handleVerifyAndFinalize = async (e) => {
        e.preventDefault();
        setOtpLoading(true);
        setOtpError("");
        
        try {
            // Call the updated API with the OTP
            await finalizePayroll(selectedProject, selectedMonth, otpCode);
            
            setShowSecureModal(false);
            alert("✅ Success! Payroll verified and approved.");
            mutate(['attendance', selectedProject, selectedMonth]);
        } catch (err) {
            setOtpError(err.message); // Show backend error (e.g., "Invalid OTP")
        } finally {
            setOtpLoading(false);
        }
    };

    if (projectsLoading) return <LoadingScreen icon="bi-calendar-week" message="Loading..." />;

    return (
        <div className="container-fluid mt-5">
             <h1 className="fw-bold mb-4" style={{ borderBottom: "2px solid #dee2e6", paddingBottom: "10px", marginTop: "70px" }}>
                Monthly Timesheets
            </h1>

            {reportData && reportData.length > 0 && (
                    <div className="d-flex align-items-center gap-3">
                        <div className="text-end">
                            <small className="text-muted d-block">Total Payroll Due</small>
                            <span className="h3 fw-bold text-success m-0">
                                R {new Intl.NumberFormat('en-ZA').format(grandTotalPay)}
                            </span>
                        </div>
                       <button 
                        className="btn btn-success btn-lg shadow-sm"
                        onClick={initiateApproval} // <-- Changed to open modal
                        disabled={grandTotalPay === 0}
                    >
                        <i className="bi bi-shield-lock-fill me-2"></i> Secure Approve
                    </button>
                    </div>
                )}

            {/* --- CONTROLS BAR --- */}
            <div className="card border-0 shadow-sm mb-4 p-3 bg-light">
                <div className="row g-3 align-items-end">
                    <div className="col-md-4">
                        <label className="form-label fw-bold text-muted">Select Project</label>
                        <select 
                            className="form-select" 
                            value={selectedProject} 
                            onChange={(e) => setSelectedProject(e.target.value)}
                        >
                            <option value="">-- Select a Project --</option>
                            {projects?.map(p => (
                                <option key={p.project_name} value={p.project_name}>{p.project_name}</option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-3">
                        <label className="form-label fw-bold text-muted">Select Month</label>
                        <input 
                            type="month" 
                            className="form-control" 
                            value={selectedMonth} 
                            onChange={(e) => setSelectedMonth(e.target.value)} 
                        />
                    </div>
                </div>
            </div>

            {/* --- EMPTY STATE --- */}
            {!selectedProject && (
                <div className="text-center py-5 text-muted bg-white border rounded-4 shadow-sm">
                    <i className="bi bi-arrow-up-circle display-4 mb-3"></i>
                    <p>Please select a project to view records.</p>
                </div>
            )}

            {/* --- LOADING --- */}
            {selectedProject && reportLoading && (
                 <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status"></div>
                    <p className="mt-2">Calculating payroll data...</p>
                </div>
            )}

            {/* --- DATA TABLE --- */}
            {selectedProject && reportData && (
                <div className="timesheet-container shadow-sm rounded-4 border bg-white">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0 timesheet-table">
                            <thead className="table-light text-center">
                                <tr>
                                    <th className="sticky-col first-col text-start">Worker</th>
                                    <th className="sticky-col second-col">Rate</th>
                                    {/* Render Day Columns (1, 2, 3...) */}
                                    {daysInMonth.map(day => (
                                        <th key={day} className="day-col">{day}</th>
                                    ))}
                                    <th className="sticky-col last-col table-secondary">Total Pay</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.length > 0 ? reportData.map(worker => (
                                    <tr key={worker.worker_id} className="text-center">
                                        <td className="sticky-col first-col text-start fw-semibold text-nowrap">
                                            {worker.worker_name}
                                        </td>
                                        <td className="sticky-col second-col text-muted small">
                                            R{worker.daily_rate}
                                        </td>
                                        
                                        {/* Render Day Cells */}
                                        {daysInMonth.map(day => (
                                            <td key={day} className="day-cell">
                                                {renderCell(worker, day)}
                                            </td>
                                        ))}

                                        <td className="sticky-col last-col table-secondary fw-bold text-success">
                                            R {worker.total_pay_due.toFixed(2)}
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan={daysInMonth.length + 3} className="py-5 text-muted">
                                            No active workers found for this project in {selectedMonth}.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {showSecureModal && (
                <div className="modal show d-block" style={{backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(2px)'}}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content border-0 shadow-lg">
                            
                            <div className="modal-header bg-dark text-white">
                                <h5 className="modal-title">
                                    <i className="bi bi-shield-lock-fill text-warning me-2"></i> 
                                    Secure Transaction
                                </h5>
                                <button className="btn-close btn-close-white" onClick={() => setShowSecureModal(false)}></button>
                            </div>

                            <div className="modal-body p-4 text-center">
                                {otpStep === 1 && (
                                    <>
                                        <h4 className="fw-bold mb-3">Confirm Payroll Approval</h4>
                                        <p className="text-muted mb-4">
                                            You are about to finalize payroll for <strong>{selectedProject}</strong>.
                                            <br/>
                                            Total Amount: <span className="text-success fw-bold">R {new Intl.NumberFormat('en-ZA').format(grandTotalPay)}</span>
                                        </p>
                                        <div className="alert alert-warning small text-start">
                                            <i className="bi bi-exclamation-triangle-fill me-2"></i>
                                            This action is irreversible. A finance record will be created.
                                        </div>
                                        <button className="btn btn-primary w-100 py-2 mt-2" onClick={handleSendCode} disabled={otpLoading}>
                                            {otpLoading ? "Sending Email..." : "Send Security Code"}
                                        </button>
                                    </>
                                )}

                                {otpStep === 2 && (
                                    <form onSubmit={handleVerifyAndFinalize}>
                                        <div className="mb-3">
                                            <i className="bi bi-envelope-check display-1 text-primary"></i>
                                        </div>
                                        <h5 className="mb-3">Enter Security Code</h5>
                                        <p className="text-muted small mb-4">
                                            We sent a 6-digit code to your email address.
                                            Please enter it below to authorize this transaction.
                                        </p>
                                        
                                        <input 
                                            type="text" 
                                            className="form-control form-control-lg text-center fw-bold letter-spacing-2 mb-3"
                                            placeholder="0 0 0 0 0 0"
                                            maxLength={6}
                                            value={otpCode}
                                            onChange={(e) => setOtpCode(e.target.value)}
                                            autoFocus
                                        />
                                        
                                        {otpError && <div className="text-danger small mb-3">{otpError}</div>}
                                        
                                        <button type="submit" className="btn btn-success w-100 py-2" disabled={otpLoading || otpCode.length < 6}>
                                            {otpLoading ? "Verifying..." : "Verify & Pay"}
                                        </button>
                                        <button type="button" className="btn btn-link btn-sm mt-2 text-muted" onClick={handleSendCode}>
                                            Resend Code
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