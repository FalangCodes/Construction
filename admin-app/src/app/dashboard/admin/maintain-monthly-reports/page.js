'use client';
import React, { useState } from 'react';
import useSWR, { mutate } from 'swr';
import { fetchReports, generateReports, fetchMonthlyReportPDF } from '@/lib/api/reports';
import LoadingScreen from '@/components/components/LoadingScreen';
import './print.css'; // Ensure you have your styles

export default function MaintainMonthlyReportsPage() {
    const { data: reports, error, isLoading } = useSWR('monthlyReports', fetchReports);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isPrinting, setIsPrinting] = useState(null); // Stores ID of report being printed

    // 1. GENERATE (Aggregates Data)
    const handleGenerateReports = async () => {
        setIsGenerating(true);
        try {
            await generateReports();
            alert("Reports generated successfully for the current month.");
            mutate('monthlyReports'); // Refresh list
        } catch (err) {
            alert(err.message);
        } finally {
            setIsGenerating(false);
        }
    };

    // 2. PRINT (Fetches PDF from Backend/S3)
    const handlePrint = async (report) => {
        setIsPrinting(report.id);
        try {
            // Call the new API function
            const pdfUrl = await fetchMonthlyReportPDF(report.id);
            
            if (pdfUrl) {
                // Open PDF in new tab
                window.open(pdfUrl, '_blank');
            } else {
                alert("Failed to retrieve PDF link.");
            }
        } catch (err) {
            console.error("Print Error:", err);
            alert("Error generating PDF: " + err.message);
        } finally {
            setIsPrinting(null);
        }
    };

    if (isLoading) return <LoadingScreen icon="bi-file-earmark-bar-graph" message="Loading Reports..." />;
    if (error) return <div className="alert alert-danger m-4">Failed to load reports.</div>;

    return (
        <div className="container-fluid mt-5">
            <div className="d-flex justify-content-between align-items-center mb-4" style={{ marginTop: "70px", borderBottom: "2px solid #dee2e6", paddingBottom: "10px" }}>
                <h1 className="fw-bold m-0">Monthly Executive Reports</h1>
                <button 
                    className="btn btn-primary shadow-sm" 
                    onClick={handleGenerateReports} 
                    disabled={isGenerating}
                >
                    {isGenerating ? (
                        <>
                            <span className="spinner-border spinner-border-sm me-2"></span>
                            Aggregating Data...
                        </>
                    ) : (
                        <>
                            <i className="bi bi-arrow-repeat me-2"></i>
                            Refresh / Generate Current Month
                        </>
                    )}
                </button>
            </div>

            {/* REPORTS TABLE */}
            <div className="card border-0 shadow-sm">
                <div className="table-responsive rounded-3">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="table-light">
                            <tr>
                                <th>Report Period</th>
                                <th>Project</th>
                                <th>Payroll Status</th>
                                <th>Total Spend</th>
                                <th className="text-center">PDF Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {reports && reports.length > 0 ? (
                                reports.map((report) => (
                                    <tr key={report.id}>
                                        <td className="fw-bold text-muted">
                                            {new Date(report.report_month_year).toLocaleDateString('en-ZA', { year: 'numeric', month: 'long' })}
                                        </td>
                                        <td className="fw-bold text-primary">
                                            {report.project_name}
                                        </td>
                                        <td>
                                            {report.is_payroll_finalized ? (
                                                <span className="badge bg-success"><i className="bi bi-check-circle me-1"></i> Finalized</span>
                                            ) : (
                                                <span className="badge bg-warning text-dark">Pending</span>
                                            )}
                                        </td>
                                        <td className="fw-bold">
                                            R {new Intl.NumberFormat('en-ZA').format(report.grand_total_spending)}
                                        </td>
                                        <td className="text-center">
                                            <button 
                                                className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-2"
                                                onClick={() => handlePrint(report)}
                                                disabled={isPrinting === report.id}
                                            >
                                                {isPrinting === report.id ? (
                                                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                                ) : (
                                                    <i className="bi bi-file-earmark-pdf-fill"></i>
                                                )}
                                                {isPrinting === report.id ? 'Generating...' : 'Download PDF'}
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="5" className="text-center py-5 text-muted">
                                        <i className="bi bi-folder2-open display-4 mb-3 d-block opacity-25"></i>
                                        No reports generated yet. Click "Refresh/Generate" to create them.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}