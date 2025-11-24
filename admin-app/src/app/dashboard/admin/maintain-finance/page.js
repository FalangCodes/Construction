"use client";
import React, { useState, useMemo, useRef } from 'react';
import useSWR, { mutate } from 'swr';
import { fetchFinanceRecords, receivePayment } from '@/lib/api/finance'; // Import new function
import { fetchProjects } from '@/lib/api/projects';
import LoadingScreen from '@/components/components/LoadingScreen';
import { useReactToPrint } from 'react-to-print';
import PrintableFinanceReport from '@/components/components/PrintableFinanceReport';
import './finance.css';

export default function MaintainFinancePage() {
    const { data: financeData, error: financeError, isLoading: financeLoading } = useSWR('finance', fetchFinanceRecords);
    const { data: projects } = useSWR('projects', fetchProjects); // Need projects for dropdown

    const [filter, setFilter] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    
    // --- NEW STATES for Payment Modal ---
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [paymentData, setPaymentData] = useState({
        project_name: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        notes: ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [feedback, setFeedback] = useState({ message: '', type: '' });

    // Print logic
    const componentRef = useRef();
    const handlePrint = useReactToPrint({
        content: () => componentRef.current,
        documentTitle: `Finance_Report_${new Date().toISOString().split('T')[0]}`,
    });

    const filteredRecords = useMemo(() => {
        if (!financeData) return [];
        return financeData.filter(record => {
            const matchesCategory = filter === 'All' 
                ? true 
                : filter === 'Income' 
                    ? record.category === 'income' 
                    : filter === 'Expenses' 
                        ? record.category !== 'income'
                        : record.category.toLowerCase() === filter.toLowerCase(); // existing logic

            const searchLower = searchQuery.toLowerCase();
            const matchesSearch = 
                (record.project_name || '').toLowerCase().includes(searchLower) ||
                (record.category || '').toLowerCase().includes(searchLower) ||
                (record.notes || '').toLowerCase().includes(searchLower);

            return matchesCategory && matchesSearch;
        });
    }, [financeData, filter, searchQuery]);

    // --- Handlers ---

    const handlePaymentSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setFeedback({ message: '', type: '' });

        try {
            await receivePayment({
                project_name: paymentData.project_name,
                amount: parseFloat(paymentData.amount),
                date: paymentData.date,
                notes: paymentData.notes
            });
            
            setFeedback({ message: 'Payment recorded successfully!', type: 'success' });
            mutate('finance');
            setTimeout(() => {
                setShowPaymentModal(false);
                setPaymentData({ project_name: '', amount: '', date: new Date().toISOString().split('T')[0], notes: '' });
                setFeedback({ message: '', type: '' });
            }, 1500);
        } catch (error) {
            setFeedback({ message: error.message, type: 'error' });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (financeLoading) return <LoadingScreen icon="bi-cash-coin" message="Loading Financial Data..." />;
    
    return (
        <div className="container-fluid mt-5">
            <h1 className="fw-bold mb-4" style={{ borderBottom: "2px solid #dee2e6", paddingBottom: "10px", marginTop: "70px" }}>
                Financial Central Ledger
            </h1>

            {/* Controls */}
            <div className="card border-0 shadow-sm mb-4 p-3 bg-light">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                    <div className="d-flex gap-2">
                        {['All', 'Income', 'Expenses', 'Diesel', 'Maintenance', 'Supplier', 'Other'].map(cat => (
                            <button 
                                key={cat}
                                className={`btn btn-sm ${filter === cat ? 'btn-dark' : 'btn-outline-secondary'}`}
                                onClick={() => setFilter(cat)}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                    
                    <div className="d-flex gap-2">
                        <input 
                            type="text" 
                            className="form-control form-control-sm" 
                            placeholder="Search records..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{maxWidth: '200px'}}
                        />
                        {/* --- NEW BUTTON --- */}
                        <button className="btn btn-success btn-sm text-nowrap" onClick={() => setShowPaymentModal(true)}>
                            <i className="bi bi-plus-lg me-1"></i> Receive Payment
                        </button>
                        <button className="btn btn-secondary btn-sm text-nowrap" onClick={handlePrint}>
                            <i className="bi bi-printer me-1"></i> Print Report
                        </button>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="table-responsive shadow-sm rounded-4 border bg-white">
                <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                        <tr>
                            <th>Date</th>
                            <th>Project</th>
                            <th>Category</th>
                            <th>Description</th>
                            <th className="text-end">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredRecords.length > 0 ? filteredRecords.map(record => (
                            <tr key={record.id}>
                                <td>{new Date(record.date).toLocaleDateString()}</td>
                                <td>{record.project_name || '-'}</td>
                                <td>
                                    <span className={`badge ${
                                        record.category === 'income' ? 'bg-success' : 
                                        record.category === 'diesel' ? 'bg-warning text-dark' :
                                        'bg-secondary'
                                    }`}>
                                        {record.category.toUpperCase()}
                                    </span>
                                </td>
                                <td className="small text-muted">{record.notes}</td>
                                <td className={`text-end fw-bold ${record.category === 'income' ? 'text-success' : 'text-danger'}`}>
                                    {record.category === 'income' ? '+' : '-'} R {new Intl.NumberFormat('en-ZA').format(record.amount)}
                                </td>
                            </tr>
                        )) : (
                            <tr><td colSpan="5" className="text-center py-5 text-muted">No records found.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* --- Receive Payment Modal --- */}
            {showPaymentModal && (
                <div className="modal show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header bg-success text-white">
                                <h5 className="modal-title"><i className="bi bi-wallet2 me-2"></i> Receive Client Payment</h5>
                                <button className="btn-close btn-close-white" onClick={() => setShowPaymentModal(false)}></button>
                            </div>
                            <form onSubmit={handlePaymentSubmit}>
                                <div className="modal-body">
                                    {feedback.message && <div className={`alert alert-${feedback.type === 'success' ? 'success' : 'danger'}`}>{feedback.message}</div>}
                                    
                                    <div className="mb-3">
                                        <label className="form-label">Select Project</label>
                                        <select 
                                            className="form-select" 
                                            required
                                            value={paymentData.project_name}
                                            onChange={(e) => setPaymentData({...paymentData, project_name: e.target.value})}
                                        >
                                            <option value="">-- Select Project --</option>
                                            {projects?.map(p => (
                                                <option key={p.project_name} value={p.project_name}>{p.project_name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    
                                    <div className="row g-3">
                                        <div className="col-6">
                                            <label className="form-label">Amount (R)</label>
                                            <input 
                                                type="number" 
                                                step="0.01" 
                                                className="form-control" 
                                                required
                                                value={paymentData.amount}
                                                onChange={(e) => setPaymentData({...paymentData, amount: e.target.value})}
                                            />
                                        </div>
                                        <div className="col-6">
                                            <label className="form-label">Date Received</label>
                                            <input 
                                                type="date" 
                                                className="form-control" 
                                                required
                                                value={paymentData.date}
                                                onChange={(e) => setPaymentData({...paymentData, date: e.target.value})}
                                            />
                                        </div>
                                    </div>

                                    <div className="mb-3 mt-3">
                                        <label className="form-label">Reference / Notes</label>
                                        <input 
                                            type="text" 
                                            className="form-control" 
                                            placeholder="e.g. Deposit Invoice #INV-001"
                                            value={paymentData.notes}
                                            onChange={(e) => setPaymentData({...paymentData, notes: e.target.value})}
                                        />
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-light" onClick={() => setShowPaymentModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-success" disabled={isSubmitting}>
                                        {isSubmitting ? 'Recording...' : 'Confirm Payment'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Hidden Print Component */}
            <div style={{ display: "none" }}>
                <PrintableFinanceReport ref={componentRef} financeData={filteredRecords} filter={filter} />
            </div>
        </div>
    );
}