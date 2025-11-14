import React from 'react';

// A dedicated component for the print layout of a single daily report.
export default function PrintableDailyReport({ report }) {
    if (!report) return null;

    const companyDetails = {
        name: "BBT GROUP (PTY) LTD",
        address: "Bloemfontein, Free State, South Africa",
        phone: "(+27) 78 123 4567", // Please update with your actual phone
        email: "info@bbtgroup.co.za",    // Please update with your actual email
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-ZA', {
            day: 'numeric', month: 'long', year: 'numeric',
        });
    };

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
                <h2 className="report-title">Daily Field Report</h2>
                
                <table className="details-table">
                    <tbody>
                        <tr>
                            <th>Report Date:</th>
                            <td>{formatDate(report.report_date)}</td>
                        </tr>
                        <tr>
                            <th>Project:</th>
                            <td>{report.project_name}</td>
                        </tr>
                         <tr>
                            <th>Site Manager:</th>
                            <td>{report.manager_name}</td>
                        </tr>
                        <tr>
                            <th>Workflow:</th>
                            <td>{report.workflow_name}</td>
                        </tr>
                    </tbody>
                </table>

                <div className="report-section">
                    <h3>Milestones Achieved Today</h3>
                    <p>{report.milestones || 'No milestones reported.'}</p>
                </div>

                <div className="report-section">
                    <h3>Problems Encountered</h3>
                    <p>{report.problems_encountered || 'No problems reported.'}</p>
                </div>
                
                <div className="report-section">
                    <h3>Resources Used</h3>
                     <p><strong>Diesel Requested:</strong> {report.diesel_requested} Litres</p>
                </div>
            </main>

            <footer className="report-footer">
                <p>Report Submitted by: {report.manager_name}</p>
                <p>BBT Group - Confidential</p>
            </footer>
        </div>
    );
}