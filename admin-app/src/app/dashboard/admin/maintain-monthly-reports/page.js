"use client";
import React, { useState } from "react";
import useSWR, { mutate } from "swr";
import { generateReports, fetchReports } from "@/lib/api/reports";
import './print.css'; 
import PrintableReport from '@/components/components/PrintableReport';

export default function MonthlyReportsPage() {
    const { data: reports, error, isLoading } = useSWR("monthlyReports", fetchReports);
    const [isGenerating, setIsGenerating] = useState(false);
    const [feedback, setFeedback] = useState({ message: "", type: "" });
    const [expandedRowId, setExpandedRowId] = useState(null);
    
    // FIX 2: State to hold the SINGLE report we want to print
    const [reportToPrint, setReportToPrint] = useState(null);

    const handleGenerate = async () => {
        setIsGenerating(true);
        setFeedback({ message: "", type: "" });
        try {
            const result = await generateReports();
            setFeedback({ message: `Generated ${result.reports_generated} reports.`, type: "success" });
            mutate("monthlyReports");
        } catch (err) {
            setFeedback({ message: "Failed to generate reports.", type: "error" });
        } finally {
            setIsGenerating(false);
        }
    };

    // FIX 3: Function to trigger the print dialog
    const handlePrintReport = (report) => {
        setReportToPrint(report);
        // Wait 100ms for React to render the hidden component with the new data, then print
        setTimeout(() => {
            window.print();
        }, 100);
    };

    const handleToggleRow = (reportId) => {
        setExpandedRowId(expandedRowId === reportId ? null : reportId);
    };

    if (isLoading) return <div className="p-5 text-center">Loading...</div>;
    if (error) return <div className="alert alert-danger">Error loading data.</div>;

    return (
        <>
            <div className="container-fluid py-5">
                <h1 className="fw-bold mb-4" style={{ borderBottom: "2px solid #dee2e6", paddingBottom: "10px", marginTop: "10px" }}>
                    Maintain Monthly Reports
                </h1>

                <div className="d-flex justify-content-end align-items-center mb-4">
                    {/* Removed the global print button because it's confusing */}
                    <button className="btn btn-primary" onClick={handleGenerate} disabled={isGenerating}>
                        {isGenerating ? "Generating..." : "Generate Previous Month's Report"}
                    </button>
                </div>

                {feedback.message && (
                    <div className={`alert ${feedback.type === "success" ? "alert-success" : "alert-danger"}`}>
                        {feedback.message}
                    </div>
                )}

                <div className="table-responsive">
                    <table className="table table-hover align-middle shadow-sm">
                        <thead className="table-secondary text-center">
                            <tr>
                                <th style={{width: "1%"}}></th>
                                <th>Project</th>
                                <th>Month</th>
                                <th>Total Spend</th>
                                <th>Action</th> {/* New Action Column */}
                            </tr>
                        </thead>
                        <tbody>
                            {reports?.length > 0 ? (
                                reports.map((report) => (
                                    <React.Fragment key={report.id}>
                                        <tr className={expandedRowId === report.id ? "table-active" : ""}>
                                            <td onClick={() => handleToggleRow(report.id)} style={{cursor: 'pointer'}}>
                                                <i className={`bi ${expandedRowId === report.id ? 'bi-chevron-down' : 'bi-chevron-right'}`}></i>
                                            </td>
                                            <td className='text-center'>{report.project_name}</td>
                                            <td className='text-center'>{report.report_month}</td>
                                            <td className='text-center fw-bold text-success'>
                                                R {new Intl.NumberFormat('en-ZA').format(report.grand_total_spending || 0)}
                                            </td>
                                            <td className="text-center">
                                                {/* FIX 4: The Row Print Button */}
                                                <button 
                                                    className="btn btn-sm btn-outline-secondary" 
                                                    onClick={(e) => {
                                                        e.stopPropagation(); // Stop row expansion
                                                        handlePrintReport(report);
                                                    }}
                                                    title="Print Executive Report"
                                                >
                                                    <i className="bi bi-printer-fill"></i> Print
                                                </button>
                                            </td>
                                        </tr>
                                        {expandedRowId === report.id && (
                                            <tr className="table-light">
                                                <td colSpan="5" className="p-3">
                                                    {/* Detailed stats view (keeping your existing one) */}
                                                    <div className="row">
                                                        <div className="col-md-6">
                                                            <strong>Labour Cost:</strong> R {report.total_labour_cost}<br/>
                                                            <strong>Diesel Cost:</strong> R {report.total_diesel_cost}<br/>
                                                        </div>
                                                        <div className="col-md-6">
                                                             <strong>Faults:</strong> {report.total_logged_faults}<br/>
                                                             <strong>Daily Reports:</strong> {report.total_daily_reports}
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                ))
                            ) : (
                                <tr><td colSpan="5" className="text-center py-4">No reports found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* FIX 5: Pass the SINGLE selected report to the printable component */}
            <PrintableReport report={reportToPrint} />
        </>
    );
}