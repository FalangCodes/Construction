'use client';
import React, { useState, useMemo } from 'react'; // Import useMemo
import useSWR from 'swr';
import { fetchFinanceRecords } from '@/lib/api/finance';
import PrintableFinanceReport from '@/components/components/PrintableFinanceReport';
import './finance.css';
import './print.css';

// Helper to format currency
const formatCurrency = (amount) => {
    const num = parseFloat(amount);
    return isNaN(num) ? 'R 0.00' : `R ${num.toFixed(2)}`;
};

export default function MaintainFinancePage() {
    // Provide a fallback of [] for financeRecords
    const { data: financeRecords = [], error: financeError, isLoading: financeLoading } = useSWR('finance-records', fetchFinanceRecords);

    const [filter, setFilter] = useState('All');
    const [searchTerm, setSearchTerm] = useState('');

    // --- CORRECTED: Memoized filtering ---
    const filteredRecords = useMemo(() => {
        const allRecords = financeRecords || []; // Fallback
        
        // 1. Filter by category
        const categoryFiltered = allRecords.filter(r => {
            if (filter === 'All') return true;
            // Use 'supplier' as the new category for 'Creditors'
            if (filter === 'Creditors') return r.category === 'supplier'; 
            // Ensure r.category exists before calling toLowerCase
            return r.category && r.category.toLowerCase() === filter.toLowerCase();
        });

        // 2. Filter by search term
        const lowercasedSearchTerm = searchTerm.toLowerCase();
        if (!lowercasedSearchTerm) {
            return categoryFiltered; // No search term, return category results
        }
        
        return categoryFiltered.filter(r => {
            // Check all relevant fields for the search term
            // Added checks for null/undefined values
            return (
                (r.date && r.date.includes(lowercasedSearchTerm)) ||
                (r.project_name && r.project_name.toLowerCase().includes(lowercasedSearchTerm)) ||
                (r.category && r.category.toLowerCase().includes(lowercasedSearchTerm)) ||
                (r.notes && r.notes.toLowerCase().includes(lowercasedSearchTerm)) ||
                (r.vehicle_id && r.vehicle_id.toLowerCase().includes(lowercasedSearchTerm)) ||
                (r.amount && r.amount.toString().includes(lowercasedSearchTerm))
            );
        });
    }, [financeRecords, filter, searchTerm]); // Re-run when data, filter, or search changes


    if (financeLoading) {
        return (
            <div className="d-flex flex-column align-items-center justify-content-center" style={{ height: "80vh" }}>
                <div className="spinner-border text-primary mb-3" role="status" style={{ width: "4rem", height: "4rem" }}>
                    <span className="visually-hidden">Loading...</span>
                </div>
                <i className="bi bi-bar-chart-line text-primary" style={{ fontSize: "2rem", marginBottom: "8px" }}></i>
                <p>Preparing analytics...</p>
            </div>
        );
    }

    if (financeError) return <div className="alert alert-danger mx-3">Error loading finance records: {financeError.message}</div>;

    return (
        <>
            <div className="container-fluid mt-5 mb-5 screen-only">
                <h1 className="fw-bold mb-4" style={{ borderBottom: '3px solid #dee2e6', paddingBottom: '10px' }}>
                    Financial Records
                </h1>

                <div className="actions-toolbar">
                    <div className="filter-buttons">
                        <button onClick={() => setFilter('All')} className={`btn ${filter === 'All' ? 'btn-primary' : 'btn-outline-primary'}`} autoFocus>All</button>
                        <button onClick={() => setFilter('Diesel')} className={`btn ${filter === 'Diesel' ? 'btn-primary' : 'btn-outline-primary'}`}>Diesel</button>
                        <button onClick={() => setFilter('Maintenance')} className={`btn ${filter === 'Maintenance' ? 'btn-primary' : 'btn-outline-primary'}`}>Maintenance</button>
                        <button onClick={() => setFilter('Creditors')} className={`btn ${filter === 'Creditors' ? 'btn-primary' : 'btn-outline-primary'}`}>Supplier Payments</button>
                    </div>

                    <div className="search-print-container">
                        <input
                            type="text"
                            className="form-control search-field"
                            placeholder="Search records..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <button onClick={() => window.print()} className="btn btn-secondary" style={{fontSize:"0.9rem", width: "10rem"}}>
                            <i className="bi bi-printer me-2"></i>
                            Print PDF
                        </button>
                    </div>
                </div>

                <h2 className="section-header">All Transactions ({filteredRecords.length})</h2>
                <div className="table-responsive shadow-sm rounded-4 border mb-4">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="table-secondary">
                            <tr>
                                <th>Date</th>
                                <th>Project</th>
                                <th>Category</th>
                                <th>Vehicle</th>
                                <th>Notes</th>
                                <th className='text-end'>Amount (R)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredRecords.length > 0 ? filteredRecords.map((r, index) => ( // Added index for a fallback key
                                <tr key={r.id || index}> 
                                    <td>{r.date}</td>
                                    <td>{r.project_name || 'N/A'}</td>
                                    <td className='text-capitalize'>{r.category}</td>
                                    <td>{r.vehicle_id || 'N/A'}</td>
                                    <td>{r.notes || '-'}</td>
                                    <td className='text-end'>{formatCurrency(r.amount)}</td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="6" className="text-center p-4 text-muted">No financial records found{searchTerm ? ' matching your search' : ''}.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <PrintableFinanceReport
                financeData={filteredRecords} // Pass the single filtered list
                filter={filter} // Pass the filter
            />
        </>
    );
}