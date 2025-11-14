'use client';
import React, { useState, useMemo, useEffect } from 'react';
import useSWR from 'swr';
import { getGroupedDailyReports } from '@/lib/api/daily_reports';
import './styles.css';
import './print.css';
import PrintableDailyReport from '@/components/components/PrintableDailyReport';

const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-ZA', {
        day: 'numeric', month: 'long', year: 'numeric',
    });
};

// --- MODIFIED: Component now accepts managerName prop ---
const ReportDetails = ({ report, managerName, onPrint }) => {
    return (
        <div className="report-details-content">
            <img
                src="/images/bbt_logo.png"
                alt="Company Logo"
                className="report-logo-small"
            />
            {/* --- FIX: The object passed to onPrint now includes the manager_name --- */}
            <button className="btn btn-sm btn-outline-dark print-button" onClick={() => onPrint({ ...report, manager_name: managerName })}>
                Print Report
            </button>
            <h5>Report Details for {formatDate(report.report_date)}</h5>
            
            <div className="row">
                <div className="col-md-6">
                    <p><strong>Project:</strong> {report.project_name}</p>
                    <p><strong>Workflow:</strong> {report.workflow_name}</p>
                    <p><strong>Diesel Requested:</strong> {report.diesel_requested} L</p>
                </div>
                <div className="col-md-6">
                    <p><strong>Milestones Achieved:</strong></p>
                    <p>{report.milestones || 'None specified.'}</p>
                    <p><strong>Problems Encountered:</strong></p>
                    <p>{report.problems_encountered || 'None specified.'}</p>
                </div>
            </div>
        </div>
    );
};

export default function MaintainDailyReportsPage() {
    const { data: managerGroups, error } = useSWR('groupedDailyReports', getGroupedDailyReports);

    const [expandedManagers, setExpandedManagers] = useState({});
    const [expandedReportId, setExpandedReportId] = useState(null);
    const [timeFilter, setTimeFilter] = useState('all');
    const [reportToPrint, setReportToPrint] = useState(null);

    useEffect(() => {
        if (reportToPrint) {
            const timer = setTimeout(() => {
                window.print();
                setReportToPrint(null);
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [reportToPrint]);

    const toggleManagerExpansion = (managerId) => {
        setExpandedManagers(prev => ({ ...prev, [managerId]: !prev[managerId] }));
    };

    const toggleReportExpansion = (reportId) => {
        setExpandedReportId(prevId => (prevId === reportId ? null : reportId));
    };

    const filteredData = useMemo(() => {
        if (!managerGroups) return [];
        const now = new Date();
        const oneWeekAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        return managerGroups.map(group => {
            const filteredReports = group.reports.filter(report => {
                const reportDate = new Date(report.report_date);
                if (timeFilter === 'week') return reportDate >= oneWeekAgo;
                if (timeFilter === 'month') return reportDate >= firstDayOfMonth;
                return true;
            });
            return { ...group, reports: filteredReports, report_count: filteredReports.length };
        }).filter(group => group.report_count > 0);
    }, [managerGroups, timeFilter]);

    if (error) return <div className="alert alert-danger">Failed to load daily reports. Please try again.</div>;
    if (!managerGroups) {
        return (
            <div className="d-flex flex-column align-items-center justify-content-center" style={{ height: "80vh" }}>
                <div className="spinner-border text-primary mb-3" role="status" style={{ width: "4rem", height: "4rem" }}>
                    <span className="visually-hidden">Loading...</span>
                </div>
                <i className="bi bi-cone-striped text-warning" style={{ fontSize: "2rem" }}></i>
                <p className="mt-2 fw-bold">Constructing Reports...</p>
            </div>
        );
    }

    return (
        <>
            <div className="container-fluid py-5">
                <h1 className="fw-bold mb-4" style={{ borderBottom: '3px solid #dee2e6', paddingBottom: '10px',marginTop:"30px"}}>Daily Reports Submissions</h1>
                
                <div className="d-flex justify-content-center mb-4">
                    <div className="btn-group" role="group">
                        <button type="button" className={`btn ${timeFilter === 'all' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setTimeFilter('all')}>All Time</button>
                        <button type="button" className={`btn ${timeFilter === 'week' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setTimeFilter('week')}>This Week</button>
                        <button type="button" className={`btn ${timeFilter === 'month' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setTimeFilter('month')}>This Month</button>
                    </div>
                </div>

                {filteredData.length === 0 && (
                     <div className="text-center text-muted mt-5">
                       <h4>No reports found for the selected period.</h4>
                     </div>
                )}

                {filteredData.map(group => (
                    <div key={group.manager_id} className="manager-section">
                        <div 
                            className="manager-section-header d-flex justify-content-between align-items-center" 
                            onClick={() => toggleManagerExpansion(group.manager_id)}
                        >
                            <div>
                                <h4 className="mb-0">{group.manager_name}</h4>
                                <small className="text-muted">Tap to view reports</small>
                            </div>
                            <div className="d-lg-flex align-items-center gap-2 badgeDiv">
                                <span className="badge bg-primary text-white rounded-pill fs-6">{group.report_count} Reports</span>
                                <span className={`chevron ${expandedManagers[group.manager_id] ? 'rotate' : ''}`}>&#9662;</span>
                            </div>
                        </div>

                        {expandedManagers[group.manager_id] && (
                            <div className="card card-body expand-animation table-responsive">
                                 <table className="table table-hover">
                                     <thead className="table-light">
                                         <tr>
                                             <th>Project</th>
                                             <th>Date Submitted</th>
                                             <th className="text-center">Actions</th>
                                         </tr>
                                     </thead>
                                     <tbody>
                                         {group.reports.map(report => (
                                             <React.Fragment key={report.id}>
                                                 <tr>
                                                     <td>{report.project_name}</td>
                                                     <td>{formatDate(report.report_date)}</td>
                                                     <td className="text-center">
                                                         <button className="btn btn-sm btn-primary" onClick={() => toggleReportExpansion(report.id)}>
                                                             {expandedReportId === report.id ? 'Hide Details' : 'View Details'}
                                                         </button>
                                                     </td>
                                                 </tr>
                                                 {expandedReportId === report.id && (
                                                     <tr className="report-details-row">
                                                         <td colSpan="3">
                                                             {/* --- FIX: Pass the manager's name from the group to the details component --- */}
                                                             <ReportDetails report={report} managerName={group.manager_name} onPrint={setReportToPrint} />
                                                         </td>
                                                     </tr>
                                                 )}
                                             </React.Fragment>
                                         ))}
                                     </tbody>
                                 </table>
                            </div>
                        )}
                    </div>
                ))}
            </div>
            
            <PrintableDailyReport report={reportToPrint} />
        </>
    );
}