import React, { useMemo } from 'react';
import './print-styles.css';

// --- UPDATED to accept 'financeData' prop ---
const PrintableFinanceReport = React.forwardRef(({ financeData, filter }, ref) => {

    const companyDetails = {
        name: "BBT GROUP (PTY) LTD",
        address: "Bloemfontein, Free State, South Africa",
        phone: "(+27) 78 123 4567",
        email: "info@bbtgroup.co.za",
    };

    const formatCurrency = (amount) => {
        const num = parseFloat(amount);
        return isNaN(num) ? 'R 0.00' : new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' }).format(num);
    };

    // --- FIX: Provide fallback empty arrays and filter *inside* useMemo ---
    const financialSummary = useMemo(() => {
        // Use (financeData || []) to prevent .filter/.reduce errors
        const records = financeData || [];
        
        // Filter records inside useMemo
        const dieselRecords = records.filter(r => r.category === 'diesel');
        const maintenanceRecords = records.filter(r => r.category === 'maintenance');
        // Use 'supplier' for creditors
        const supplierRecords = records.filter(r => r.category === 'supplier'); 

        const dieselTotal = dieselRecords.reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);
        const maintenanceTotal = maintenanceRecords.reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);
        const creditorsTotal = supplierRecords.reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);
        const totalSpending = dieselTotal + maintenanceTotal + creditorsTotal;

        // Re-calculate project spending from the records
        const projectSpendingMap = records.reduce((acc, p) => {
            const project = p.project_name || "Unassigned";
            if (!acc[project]) {
                acc[project] = 0;
            }
            acc[project] += parseFloat(p.amount || 0);
            return acc;
        }, {});
        
        const topProjectName = Object.keys(projectSpendingMap).reduce((a, b) => projectSpendingMap[a] > projectSpendingMap[b] ? a : b, null);

        return {
            totalSpending,
            dieselTotal,
            maintenanceTotal,
            creditorsTotal,
            topProject: topProjectName ? { name: topProjectName, amount: projectSpendingMap[topProjectName] } : null,
            dieselPercentage: totalSpending > 0 ? (dieselTotal / totalSpending) * 100 : 0,
            maintenancePercentage: totalSpending > 0 ? (maintenanceTotal / totalSpending) * 100 : 0,
            creditorsPercentage: totalSpending > 0 ? (creditorsTotal / totalSpending) * 100 : 0,
            // Pass the filtered records to be used in the JSX
            dieselRecords,
            maintenanceRecords,
            supplierRecords,
            // Re-calculate projectFinance for the budget table
            projectFinance: Object.entries(projectSpendingMap).map(([name, spent]) => ({
                 project: name,
                 spent: spent,
                 // Note: Budget data is not available here, so we show 0
                 budget: 0 
            }))
        };
    }, [financeData]); // Only depends on financeData now


    // --- Destructure calculated values from financialSummary ---
    const {
        dieselRecords,
        maintenanceRecords,
        supplierRecords,
        projectFinance
    } = financialSummary;

    return (
        <div ref={ref} className="printable-report print-container">
            <header className="report-header">
                <img src="/images/bbt_logo.png" alt="BBT Group Logo" className="report-logo" />
                <div className="company-details">
                    <h1>{companyDetails.name}</h1>
                    <p>{companyDetails.address}</p>
                    <p>Contact: {companyDetails.phone} | Email: {companyDetails.email}</p>
                </div>
            </header>

            <main>
                <h2 className="report-title">Financial Overview Report</h2>
                <p className="report-date" style={{ textAlign: 'center', marginBottom: '30px' }}>
                    Generated on: {new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
                
                {/* Financial Summary Section */}
                <div className="report-section">
                    <h3>Financial Summary</h3>
                    <div className="summary-grid">
                        <div className="summary-card">
                            <h4>Total Spending</h4>
                            <p>{formatCurrency(financialSummary.totalSpending)}</p>
                        </div>
                        {financialSummary.topProject && (
                             <div className="summary-card">
                                <h4>Top Spending Project</h4>
                                <p>{financialSummary.topProject.name}</p>
                            </div>
                        )}
                        <div className="summary-card full-span">
                            <h4>Spending Breakdown</h4>
                            <div className="bar-chart">
                                <div className="bar-item">
                                    <span className="bar-label">Diesel</span>
                                    <div className="bar-wrapper">
                                        <div className="bar" style={{ width: `${financialSummary.dieselPercentage}%`, backgroundColor: '#007bff' }}></div>
                                    </div>
                                    <span className="bar-value">{financialSummary.dieselPercentage.toFixed(1)}%</span>
                                </div>
                                <div className="bar-item">
                                    <span className="bar-label">Maintenance</span>
                                    <div className="bar-wrapper">
                                        <div className="bar" style={{ width: `${financialSummary.maintenancePercentage}%`, backgroundColor: '#28a745' }}></div>
                                    </div>
                                    <span className="bar-value">{financialSummary.maintenancePercentage.toFixed(1)}%</span>
                                </div>
                                 <div className="bar-item">
                                    <span className="bar-label">Supplier</span>
                                    <div className="bar-wrapper">
                                        <div className="bar" style={{ width: `${financialSummary.creditorsPercentage}%`, backgroundColor: '#ffc107' }}></div>
                                    </div>
                                    <span className="bar-value">{financialSummary.creditorsPercentage.toFixed(1)}%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Project Budgets Section (Now Spending Summary) */}
                <div className="report-section">
                    <h3>Project Spending Summaries</h3>
                    <table className="details-table full-width">
                        <thead>
                            <tr>
                                <th>Project</th>
                                <th className='text-end'>Total Spending</th>
                            </tr>
                        </thead>
                        <tbody>
                            {projectFinance.map(p => (
                                <tr key={p.project}>
                                    <td>{p.project}</td>
                                    <td className='text-end'>{formatCurrency(p.spent)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* --- UPDATED: Use filtered lists from financialSummary --- */}
                
                {(filter === 'All' || filter === 'Diesel') && (
                    <div className="report-section">
                        <h3>Diesel Expenses</h3>
                        <table className="details-table full-width">
                             <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Vehicle</th>
                                    <th>Litres</th>
                                    <th className='text-end'>Cost</th>
                                    <th>Project</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dieselRecords.map(r => (
                                    <tr key={r.id}>
                                        <td>{r.date ? new Date(r.date).toLocaleDateString('en-ZA') : '-'}</td>
                                        <td>{r.vehicle_id || '-'}</td>
                                        <td>{r.quantity} L</td>
                                        <td className='text-end'>{formatCurrency(r.amount)}</td>
                                        <td>{r.project_name || 'N/A'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {(filter === 'All' || filter === 'Maintenance') && (
                    <div className="report-section">
                        <h3>Maintenance Expenses</h3>
                        <table className="details-table full-width">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Vehicle</th>
                                    <th>Details</th>
                                    <th className='text-end'>Cost</th>
                                    <th>Project</th>
                                </tr>
                            </thead>
                            <tbody>
                                {maintenanceRecords.map(r => (
                                    <tr key={r.id}>
                                        <td>{r.date ? new Date(r.date).toLocaleDateString('en-ZA') : '-'}</td>
                                        <td>{r.vehicle_id || '-'}</td>
                                        <td>{r.notes || '-'}</td>
                                        <td className='text-end'>{formatCurrency(r.amount)}</td>
                                        <td>{r.project_name || 'N/A'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {(filter === 'All' || filter === 'Creditors') && (
                    <div className="report-section">
                        <h3>Supplier Payments</h3>
                         <table className="details-table full-width">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Notes</th>
                                    <th className='text-end'>Amount</th>
                                    <th>Project</th>
                                </tr>
                            </thead>
                            <tbody>
                                {supplierRecords.map(r => (
                                    <tr key={r.id}>
                                        <td>{r.date ? new Date(r.date).toLocaleDateString('en-ZA') : '-'}</td>
                                        <td>{r.notes || '-'}</td>
                                        <td className='text-end'>{formatCurrency(r.amount)}</td>
                                        <td>{r.project_name || 'N/A'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </main>

            <footer className="report-footer">
                <p>BBT Group - Confidential</p>
            </footer>
        </div>
    );
});

PrintableFinanceReport.displayName = 'PrintableFinanceReport';
export default PrintableFinanceReport;