'use client';
import React, { useState, useEffect } from 'react';
import { fetchDailyRegister, submitDailyRegister } from '@/lib/api/attendance';
import { fetchMyProject } from '@/lib/api/projects';
import LoadingScreen from '@/components/components/LoadingScreen';
import './Attendance.css';

// --- HELPER: Get Local Date String (Fixes 1:30AM Bug) ---
const getLocalDateString = () => {
    const now = new Date();
    // Adjust for timezone offset manually to ensure we get local YYYY-MM-DD
    const offset = now.getTimezoneOffset() * 60000;
    const localDate = new Date(now.getTime() - offset);
    return localDate.toISOString().split('T')[0];
};

export default function AttendancePage() {
    const [selectedDate, setSelectedDate] = useState(getLocalDateString());
    const [workers, setWorkers] = useState([]);
    const [project, setProject] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    
    // New State for "View Mode"
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [timeLeft, setTimeLeft] = useState("");

    useEffect(() => {
        loadData(selectedDate);
    }, [selectedDate]);

    // --- TIMER LOGIC ---
    useEffect(() => {
        const calculateTimeLeft = () => {
            const now = new Date();
            // Create a deadline for 23:59:59 on the SELECTED date
            const deadline = new Date(selectedDate);
            deadline.setHours(23, 59, 59, 999);

            const diff = deadline - now;

            if (diff <= 0) {
                setTimeLeft("Register Late");
            } else {
                const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
                const minutes = Math.floor((diff / 1000 / 60) % 60);
                setTimeLeft(`${hours}h ${minutes}m remaining`);
            }
        };

        // Only run timer if date is today
        if (selectedDate === getLocalDateString()) {
            calculateTimeLeft(); // Run once immediately
            const timer = setInterval(calculateTimeLeft, 60000); // Update every minute
            return () => clearInterval(timer);
        } else {
             // For past dates, just say closed
             const d = new Date(selectedDate);
             const now = new Date();
             if (d < now.setHours(0,0,0,0)) setTimeLeft("Register Late");
             else setTimeLeft("");
        }
    }, [selectedDate]);


    const loadData = async (date) => {
        setLoading(true);
        try {
            const projectData = await fetchMyProject();
            setProject(projectData);

            if (projectData) {
                const registerData = await fetchDailyRegister(date);
                setWorkers(registerData);

                // --- LOGIC: Detect if already submitted ---
                // If the first worker has an ID (database ID), it means this day was saved before.
                if (registerData.length > 0 && registerData[0].id) {
                    setIsSubmitted(true);
                } else {
                    setIsSubmitted(false);
                }
            }
        } catch (error) {
            console.error("Load Error:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleStatusChange = (index, newStatus) => {
        const updatedWorkers = [...workers];
        updatedWorkers[index].status = newStatus;
        if (newStatus !== 'present') {
            updatedWorkers[index].normal_hours = 0;
            updatedWorkers[index].overtime_hours = 0;
        } else {
            updatedWorkers[index].normal_hours = 9.0;
        }
        setWorkers(updatedWorkers);
    };

    const handleHoursChange = (index, field, value) => {
        const updatedWorkers = [...workers];
        // Force 0 if empty string to prevent NaN errors
        updatedWorkers[index][field] = value === '' ? 0 : parseFloat(value);
        setWorkers(updatedWorkers);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!project) return;
        setSubmitting(true);

        try {
            const payload = {
                project_id: project.project_name,
                date: selectedDate,
                logs: workers.map(w => ({
                    worker_id: w.worker_id,
                    status: w.status,
                    normal_hours: w.normal_hours,
                    overtime_hours: w.overtime_hours
                }))
            };

            await submitDailyRegister(payload);
            
            // --- UX: Switch to Submitted View ---
            setIsSubmitted(true);
            // Scroll to top to show the nice card
            window.scrollTo({ top: 0, behavior: 'smooth' });
            
            // Reload data to ensure we have the saved IDs
            loadData(selectedDate);

        } catch (error) {
            alert(`Error: ${error.message}`);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <LoadingScreen icon="bi-people-fill" message="Loading Register..." />;
    if (!project) return <div className="container mt-5 alert alert-warning">You are not assigned to a project.</div>;

    // --- VIEW 1: THE SUBMITTED SUMMARY ---
    // --- VIEW 1: THE SUBMITTED SUMMARY ---
    if (isSubmitted) {
        const totalPresent = workers.filter(w => w.status === 'present').length;
        const totalAbsent = workers.filter(w => w.status === 'absent').length;
        const totalHours = workers.reduce((acc, w) => acc + parseFloat(w.normal_hours || 0) + parseFloat(w.overtime_hours || 0), 0);

        // Filter for workers who need docs
        const workersNeedingDocs = workers.filter(w => w.id && (w.status === 'sick' || w.status === 'leave'));

        // Inline handler for uploading
        const handleFileUpload = async (logId, file) => {
            if (!file) return;
            try {
                // Call the API function we created
                // Assuming you imported uploadAttendanceDoc at the top
                await require('@/lib/api/attendance').uploadAttendanceDoc(logId, file); 
                alert("Document uploaded successfully.");
                loadData(selectedDate); // Refresh to show it's done
            } catch (e) {
                alert(e.message);
            }
        };

        return (
            <div className="container-fluid py-5 mt-3 attendance-container">
                 <div className="header-section">
                    <h2>Attendance Register</h2>
                    <div className="date-picker-group">
                        <label>Date:</label>
                        <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} max={getLocalDateString()}/>
                    </div>
                </div>

                {/* SUMMARY CARD (Keep existing) */}
                <div className="summary-card fade-in-up mb-4">
                    <div className="summary-icon"><i className="bi bi-check-circle-fill"></i></div>
                    <div className="summary-title">Register Submitted</div>
                    <p className="text-muted">Attendance for <strong>{new Date(selectedDate).toDateString()}</strong> has been recorded.</p>
                    <div className="summary-stats">
                        <div className="stat-item"><div className="stat-value text-success">{totalPresent}</div><div className="stat-label">Present</div></div>
                        <div className="stat-item"><div className="stat-value text-danger">{totalAbsent}</div><div className="stat-label">Absent</div></div>
                        <div className="stat-item"><div className="stat-value text-primary">{totalHours}</div><div className="stat-label">Total Hrs</div></div>
                    </div>
                    <button className="unlock-btn" onClick={() => setIsSubmitted(false)}><i className="bi bi-lock-fill me-2"></i> Unlock to Edit</button>
                </div>

                {/* --- NEW SECTION: DOCUMENT UPLOADS --- */}
                {workersNeedingDocs.length > 0 && (
                    <div className="card border-0 shadow-sm">
                        <div className="card-header bg-warning-subtle text-dark fw-bold">
                            <i className="bi bi-file-earmark-medical me-2"></i> Required Documentation (Sick/Leave)
                        </div>
                        <div className="card-body p-0">
                            <div className="table-responsive">
                                <table className="table table-hover mb-0 align-middle">
                                    <thead className="table-light">
                                        <tr>
                                            <th>Worker</th>
                                            <th>Status</th>
                                            <th>Supporting Document</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {workersNeedingDocs.map(w => (
                                            <tr key={w.id}>
                                                <td className="fw-bold">{w.worker_name}</td>
                                                <td><span className="badge bg-secondary">{w.status}</span></td>
                                                <td>
                                                    {w.supporting_document_url ? (
                                                        <a 
                                                            href={w.supporting_document_url.startsWith('http') ? w.supporting_document_url : `${process.env.NEXT_PUBLIC_API_BASE_URL.replace('/api', '')}${w.supporting_document_url}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-success text-decoration-none fw-bold"
                                                        >
                                                            <i className="bi bi-check-circle-fill me-1"></i> View Submitted Doc
                                                        </a>
                                                    ) : (
                                                        <input 
                                                            type="file" 
                                                            className="form-control form-control-sm"
                                                            onChange={(e) => handleFileUpload(w.id, e.target.files[0])}
                                                        />
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // --- VIEW 2: THE EDITABLE FORM ---
    return (
        <div className="container-fluid py-5 mt-3 attendance-page">
            <div className="header-section">
                <h2>Attendance Register</h2>
                
                <div className="d-flex align-items-center gap-3">
                    {/* TIMER BADGE */}
                    {timeLeft && (
                        <div className={`timer-badge ${timeLeft === 'Register Late' ? 'expired' : ''}`}>
                            <i className="bi bi-clock-history"></i>
                            <span>{timeLeft}</span>
                        </div>
                    )}
                    
                    <div className="date-picker-group">
                        <label>Date:</label>
                        <input 
                            type="date" 
                            value={selectedDate} 
                            onChange={(e) => setSelectedDate(e.target.value)} 
                            max={getLocalDateString()} 
                        />
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="table-responsive shadow-sm rounded-3 border bg-white">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="table-light">
                            <tr>
                                <th style={{width: '30%'}}>Worker Name</th>
                                <th style={{width: '30%'}}>Status</th>
                                <th style={{width: '20%'}}>Normal Hrs</th>
                                <th style={{width: '20%'}}>Overtime Hrs</th>
                            </tr>
                        </thead>
                        <tbody>
                            {workers.length > 0 ? workers.map((worker, index) => (
                                <tr key={worker.worker_id} className={worker.status !== 'present' ? 'table-active text-muted' : ''}>
                                    <td className="fw-semibold">
                                        {worker.worker_name}
                                    </td>
                                    <td>
                                        <select 
                                            className={`form-select form-select-sm ${worker.status === 'absent' ? 'border-danger text-danger' : ''}`}
                                            value={worker.status}
                                            onChange={(e) => handleStatusChange(index, e.target.value)}
                                        >
                                            <option value="present">Present</option>
                                            <option value="absent">Absent</option>
                                            <option value="sick">Sick Leave</option>
                                            <option value="leave">Other Leave</option>
                                        </select>
                                    </td>
                                    <td>
                                        <input 
                                            type="number" 
                                            step="0.5" 
                                            min="0"
                                            className="form-control form-control-sm"
                                            value={worker.normal_hours}
                                            onChange={(e) => handleHoursChange(index, 'normal_hours', e.target.value)}
                                            disabled={worker.status !== 'present'}
                                        />
                                    </td>
                                    <td>
                                        <input 
                                            type="number" 
                                            step="0.5"
                                            min="0" 
                                            className="form-control form-control-sm"
                                            value={worker.overtime_hours}
                                            onChange={(e) => handleHoursChange(index, 'overtime_hours', e.target.value)}
                                            disabled={worker.status !== 'present'}
                                        />
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="4" className="text-center py-5 text-muted">
                                        <i className="bi bi-people display-4 d-block mb-3 opacity-25"></i>
                                        No workers found. Please ask Admin to assign workers to <strong>{project.project_name}</strong>.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {workers.length > 0 && (
                    <div className="action-bar mt-4 d-flex justify-content-end">
                        <button 
                            type="submit" 
                            className="btn btn-primary btn-lg px-5 shadow"
                            disabled={submitting}
                        >
                            {submitting ? (
                                <><span className="spinner-border spinner-border-sm me-2"></span> Saving...</>
                            ) : (
                                <>Submit Register <i className="bi bi-arrow-right ms-2"></i></>
                            )}
                        </button>
                    </div>
                )}
            </form>
        </div>
    );
}