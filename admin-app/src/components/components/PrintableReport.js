import React from 'react';

const formatCurrency = (amount) => 
    new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' }).format(amount || 0);

const calculatePercent = (part, total) => {
    if (!total || total === 0) return 0;
    return Math.round((part / total) * 100);
};

const PrintableReport = ({ report }) => {
    if (!report) return null;

    // 1. Calculate Percentages for "Cost DNA" Bar
    const total = report.grand_total_spending || 1;
    const pLabour = calculatePercent(report.total_labour_cost, total);
    const pDiesel = calculatePercent(report.total_diesel_cost, total);
    const pSuppliers = calculatePercent(report.total_supplier_payments, total);
    const pMaint = calculatePercent(report.total_maintenance_cost, total);
    // Fill the rest with 'other' to ensure bar is 100%
    const pOther = 100 - (pLabour + pDiesel + pSuppliers + pMaint);

    // 2. Calculate Budget Burn
    const budgetBurn = calculatePercent(report.grand_total_spending, report.project_budget);
    const isOverBudget = report.grand_total_spending > report.project_budget;

    return (
        <div className="printable-report">
            
            {/* --- HEADER SECTION --- */}
            <div className="print-header">
                <div className="brand-section">
                    <h1 className="company-name">CONSTRUCTION<span className="text-primary">CO</span></h1>
                    <div className="doc-type">MONTHLY EXECUTIVE REPORT</div>
                </div>
                <div className="meta-section">
                    <div className="meta-row">
                        <span className="label">REPORT PERIOD:</span>
                        <span className="value">{report.report_month}</span>
                    </div>
                    <div className="meta-row">
                        <span className="label">GENERATED:</span>
                        <span className="value">{new Date().toLocaleDateString()}</span>
                    </div>
                    <div className="meta-row">
                        <span className="label">PROJECT ID:</span>
                        <span className="value">{report.project_name}</span>
                    </div>
                </div>
            </div>

            <div className="print-body">
                
                {/* --- 1. FINANCIAL HEALTH CARD --- */}
                <div className="section-card">
                    <h3 className="section-title">1. Financial Performance</h3>
                    
                    <div className="financial-highlight-row">
                        <div className="highlight-box">
                            <span className="sub-label">TOTAL SPEND (THIS MONTH)</span>
                            <div className="big-number">{formatCurrency(report.grand_total_spending)}</div>
                        </div>
                        <div className="highlight-box">
                            <span className="sub-label">PROJECT BUDGET</span>
                            <div className="big-number text-secondary">{formatCurrency(report.project_budget)}</div>
                        </div>
                    </div>

                    {/* BUDGET PROGRESS BAR */}
                    <div className="budget-visual mt-4">
                        <div className="flex-between mb-1">
                            <span className="small-bold">Total Budget Utilization</span>
                            <span className={`small-bold ${isOverBudget ? 'text-danger' : 'text-success'}`}>
                                {budgetBurn}% Used
                            </span>
                        </div>
                        <div className="progress-track">
                            <div 
                                className={`progress-fill ${isOverBudget ? 'bg-danger' : 'bg-success'}`} 
                                style={{width: `${Math.min(budgetBurn, 100)}%`}}
                            ></div>
                        </div>
                    </div>
                </div>

                {/* --- 2. SPEND BREAKDOWN (VISUAL) --- */}
                <div className="section-card">
                    <h3 className="section-title">2. Cost Composition</h3>
                    <p className="instruction-text">Breakdown of where capital was allocated this month.</p>

                    {/* THE DNA BAR */}
                    <div className="dna-bar">
                        {pLabour > 0 && <div className="dna-segment label-labour" style={{width: `${pLabour}%`}}></div>}
                        {pDiesel > 0 && <div className="dna-segment label-diesel" style={{width: `${pDiesel}%`}}></div>}
                        {pSuppliers > 0 && <div className="dna-segment label-supplier" style={{width: `${pSuppliers}%`}}></div>}
                        {pMaint > 0 && <div className="dna-segment label-maint" style={{width: `${pMaint}%`}}></div>}
                        {pOther > 0 && <div className="dna-segment label-other" style={{width: `${pOther}%`}}></div>}
                    </div>

                    {/* LEGEND / DATA GRID */}
                    <div className="composition-grid">
                        <div className="comp-item">
                            <span className="dot label-labour"></span>
                            <div>
                                <div className="comp-val">{formatCurrency(report.total_labour_cost)}</div>
                                <div className="comp-label">Labour ({pLabour}%)</div>
                            </div>
                        </div>
                        <div className="comp-item">
                            <span className="dot label-diesel"></span>
                            <div>
                                <div className="comp-val">{formatCurrency(report.total_diesel_cost)}</div>
                                <div className="comp-label">Diesel ({pDiesel}%)</div>
                            </div>
                        </div>
                        <div className="comp-item">
                            <span className="dot label-supplier"></span>
                            <div>
                                <div className="comp-val">{formatCurrency(report.total_supplier_payments)}</div>
                                <div className="comp-label">Suppliers ({pSuppliers}%)</div>
                            </div>
                        </div>
                        <div className="comp-item">
                            <span className="dot label-maint"></span>
                            <div>
                                <div className="comp-val">{formatCurrency(report.total_maintenance_cost)}</div>
                                <div className="comp-label">Maint. ({pMaint}%)</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* --- 3. OPERATIONAL METRICS (TABLE) --- */}
                <div className="section-card">
                    <h3 className="section-title">3. Operational KPIs</h3>
                    <table className="print-table">
                        <thead>
                            <tr>
                                <th>Metric Category</th>
                                <th>Key Figure</th>
                                <th>Performance Note</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td><strong>Diesel Usage</strong></td>
                                <td>{report.total_diesel_litres} Litres</td>
                                <td>Avg Cost: R {(report.total_diesel_cost / (report.total_diesel_litres || 1)).toFixed(2)} / L</td>
                            </tr>
                            <tr>
                                <td><strong>Maintenance</strong></td>
                                <td>{report.total_maintenance_requests} Requests</td>
                                <td>{report.total_maintenance_requests > 5 ? "High Volume Alert" : "Within Normal Range"}</td>
                            </tr>
                            <tr>
                                <td><strong>Safety & Incidents</strong></td>
                                <td>{report.total_logged_faults} Faults</td>
                                <td>{report.total_logged_faults === 0 ? "✅ No Incidents Recorded" : "⚠️ Safety Review Recommended"}</td>
                            </tr>
                            <tr>
                                <td><strong>Site Activity</strong></td>
                                <td>{report.total_daily_reports} Days</td>
                                <td>Reports submitted by Site Manager</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                {/* --- FOOTER / SIGNATURES --- */}
                <div className="signatures">
                    <div className="sign-box">
                        <div className="sign-line"></div>
                        <p>Site Manager: {report.manager_name}</p>
                    </div>
                    <div className="sign-box">
                        <div className="sign-line"></div>
                        <p>Financial Controller / Admin</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PrintableReport;