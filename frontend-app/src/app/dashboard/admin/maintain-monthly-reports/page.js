"use client";
import React, { useState } from "react";
import useSWR, { mutate } from "swr";
import { generateReports, fetchReports } from "@/lib/api/reports";
import './print.css'; // Import the print styles
import PrintableReport from '@/components/components/PrintableReport'; // --- NEW: Import the printable component

export default function MonthlyReportsPage() {
    const {
        data: reports,
        error,
        isLoading,
    } = useSWR("monthlyReports", fetchReports);
    const [isGenerating, setIsGenerating] = useState(false);
    const [feedback, setFeedback] = useState({ message: "", type: "" });
    const [expandedRowId, setExpandedRowId] = useState(null);

    const handleGenerate = async () => {
        setIsGenerating(true);
        setFeedback({ message: "", type: "" });
        try {
            const result = await generateReports();
            setFeedback({
                message: `Successfully generated ${result.reports_generated} new reports for the previous month.`,
                type: "success",
            });
            mutate("monthlyReports");
        } catch (err) {
            setFeedback({
                message: "Failed to generate reports. Please try again.",
                type: "error",
            });
        } finally {
            setIsGenerating(false);
        }
    };

    const handleToggleRow = (reportId) => {
        setExpandedRowId(expandedRowId === reportId ? null : reportId);
    };

    if (isLoading) {
        return (
             <div className="d-flex flex-column align-items-center justify-content-center" style={{ height: "70vh" }}>
                <div className="spinner-border text-primary mb-3" style={{ width: "3rem", height: "3rem" }} role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
                <i className="bi bi-file-earmark-text text-primary" style={{ fontSize: "2rem" }}></i>
                <p className="fw-bold">Loading reports, please wait...</p>
            </div>
        );
    }
    
    if (error) {
        return <div className="container-fluid py-5"><div className="alert alert-danger">Failed to load reports data. Please try again later.</div></div>;
    }


    return (
        <>
            <div className="container-fluid py-5">
                <h1
                    className="fw-bold mb-4"
                    style={{
                        borderBottom: "2px solid #dee2e6",
                        paddingBottom: "10px",
                        marginTop: "10px",
                    }}
                >
                    Maintain Monthly Reports
                </h1>

                <div className="d-flex justify-content-end align-items-center mb-4 gap-2">
                    <button className="btn btn-secondary" onClick={() => window.print()}>
                        <i className="bi bi-printer me-2"></i>
                        Print / Save as PDF
                    </button>
                    <button
                        className="btn btn-primary"
                        onClick={handleGenerate}
                        disabled={isGenerating}
                    >
                        {isGenerating ? (
                            <>
                                <span
                                    className="spinner-border spinner-border-sm me-2"
                                    role="status"
                                    aria-hidden="true"
                                ></span>
                                Generating...
                            </>
                        ) : (
                            "Generate Previous Month's Report"
                        )}
                    </button>
                </div>

                {feedback.message && (
                    <div
                        className={`alert ${
                            feedback.type === "success" ? "alert-success" : "alert-danger"
                        }`}
                    >
                        {feedback.message}
                    </div>
                )}

                <div>
                    <div className="table-responsive">
                        <table className="table table-hover align-middle shadow-sm" style={{ borderRadius: '12px', overflow: 'hidden' }}>
                            <thead className="table-secondary text-center">
                                <tr>
                                    <th style={{width: "1%"}}></th>
                                    <th>Project ID</th>
                                    <th>Report Month</th>
                                    <th>Diesel Usage (L)</th>
                                    <th>Maintenance Cost</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reports?.length > 0 ? (
                                    reports.map((report) => (
                                        <React.Fragment key={report.id}>
                                            <tr onClick={() => handleToggleRow(report.id)} style={{ cursor: 'pointer' }}>
                                                <td>
                                                    <i className={`bi ${expandedRowId === report.id ? 'bi-chevron-down' : 'bi-chevron-right'}`}></i>
                                                </td>
                                                <td className='text-center'>{report.project_id}</td>
                                                <td className='text-center'>{report.report_month}</td>
                                                <td className='text-center'>{report.total_diesel_usage.toFixed(2)}</td>
                                                <td className='text-center'>
                                                    R {new Intl.NumberFormat('en-ZA').format(
                                                        report.total_maintenance_budget
                                                    )}
                                                </td>
                                            </tr>
                                            {expandedRowId === report.id && (
                                                <tr className="table-light">
                                                    <td colSpan="5" className="p-3">
                                                        <div className="p-2">
                                                            <h6 className="fw-bold">Detailed Statistics:</h6>
                                                            <div className="row">
                                                                <div className="col-md-4">
                                                                    <ul className="list-group list-group-flush">
                                                                        <li className="list-group-item d-flex justify-content-between align-items-center">
                                                                            Total Maintenance Requests
                                                                            <span className="badge bg-primary rounded-pill">{report.total_maintenance_requests}</span>
                                                                        </li>
                                                                        <li className="list-group-item d-flex justify-content-between align-items-center">
                                                                            Total Daily Reports Submitted
                                                                            <span className="badge bg-primary rounded-pill">{report.total_daily_reports_manager}</span>
                                                                        </li>
                                                                    </ul>
                                                                </div>
                                                                <div className="col-md-4">
                                                                    <ul className="list-group list-group-flush">
                                                                        <li className="list-group-item d-flex justify-content-between align-items-center">
                                                                            Total Active Workflows
                                                                            <span className="badge bg-secondary rounded-pill">{report.total_workflows}</span>
                                                                        </li>
                                                                        <li className="list-group-item d-flex justify-content-between align-items-center">
                                                                            Total Logged Faults (This Month)
                                                                            <span className="badge bg-secondary rounded-pill">{report.total_logged_faults}</span>
                                                                        </li>
                                                                    </ul>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="5" className="text-center py-4">
                                            No monthly reports found. Click "Generate Report" to create one for the previous month.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* --- NEW: Render the hidden printable component --- */}
            {reports && <PrintableReport reports={reports} />}
        </>
    );
}