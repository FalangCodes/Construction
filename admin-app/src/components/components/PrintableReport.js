import React from 'react';

// This is a self-contained component designed specifically for printing.
export default function PrintableReport({ reports }) {
    const companyDetails = {
        name: "BBT GROUP (PTY) LTD",
        address: "Bloemfontein, Free State, South Africa",
        phone: "(+27) 78 123 4567", // Placeholder - please update
        email: "info@bbtgroup.co.za",    // Placeholder - please update
    };

    const reportMonth = reports && reports.length > 0 ? reports[0].report_month : "N/A";

    return (
        <div className="printable-report">
            <header className="report-header">
                <img src="/images/bbt_logo.png" alt="BBT Group Logo" className="report-logo" />
                <div className="company-details">
                    <h1>{companyDetails.name}</h1>
                    <p>{companyDetails.address}</p>
                    <p>Contact: {companyDetails.phone} | Email: {companyDetails.email}</p>
                </div>
            </header>
            
            <main>
                <h2 className="report-title">Monthly Project Summary Report</h2>
                <p className="report-subtitle">For the month of: <strong>{reportMonth}</strong></p>

                <table className="table table-bordered">
                    <thead className="table-dark">
                        <tr>
                            <th>Project ID</th>
                            <th>Diesel Usage (L)</th>
                            <th>Maintenance Cost</th>
                            <th>Maint. Requests</th>
                            <th>Daily Reports Submitted</th>
                            <th>Active Workflows</th>
                            <th>Logged Faults</th>
                        </tr>
                    </thead>
                    <tbody>
                        {reports?.map(report => (
                            <tr key={report.id}>
                                <td>{report.project_id}</td>
                                <td>{report.total_diesel_usage.toFixed(2)}</td>
                                <td>R {new Intl.NumberFormat('en-ZA').format(report.total_maintenance_budget)}</td>
                                <td>{report.total_maintenance_requests}</td>
                                <td>{report.total_daily_reports_manager}</td>
                                <td>{report.total_workflows}</td>
                                <td>{report.total_logged_faults}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </main>

            <footer className="report-footer">
                <p>Report generated on: {new Date().toLocaleDateString('en-ZA')}</p>
                <p>BBT Group - Confidential</p>
            </footer>
        </div>
    );
}