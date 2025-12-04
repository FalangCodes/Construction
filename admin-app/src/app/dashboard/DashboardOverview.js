'use client';
import React from 'react';
import useSWR from 'swr';
import { fetchDashboardSummary } from '@/lib/api/dashboard';
import { useAuth } from '@/context/AuthContext';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { fetchProfile as fetchCurrentUser } from '@/lib/api/profile';
import { useState, useEffect } from 'react';
import LoadingScreen from '@/components/components/LoadingScreen';
import './Dashboard.css';
import Link from 'next/link';

// ... (KpiCard component remains the same) ...
const KpiCard = ({ title, value, icon, subtext }) => (
    <div className="card kpi-card shadow-sm h-100">
        <div className="card-body">
            <div className="d-flex align-items-center">
                <div className={`kpi-icon ${icon.bgClass}`}>
                    <i className={`bi ${icon.name}`}></i>
                </div>
                <div className="ms-3">
                    <p className="mb-0 text-muted small text-uppercase fw-bold">{title}</p>
                    <h4 className="mb-0 fw-bold">{value}</h4>
                    {subtext && <small className={subtext.className}>{subtext.text}</small>}
                </div>
            </div>
        </div>
    </div>
);


export default function DashboardPage() {
    const { user } = useAuth();
    const { data: summary, error, isLoading: isSummaryLoading } = useSWR('dashboardSummary', fetchDashboardSummary);
    const [currentUser, setCurrentUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    
    useEffect(() => {
        const loadUser = async () => {
            try {
                const userData = await fetchCurrentUser();
                setCurrentUser(userData);
            } catch (error) {
                console.error("Sidebar Auth Error:", error);
            } finally {
                setIsLoading(false);
            }
        };
        loadUser();
    }, []);

    const getBadgeColor = (category) => {
        switch (category?.toLowerCase()) {
            case 'diesel': return 'bg-warning text-dark'; 
            case 'maintenance': return 'bg-info text-dark';    
            case 'supplier': return 'bg-success';           
            case 'other': return 'bg-secondary';
            case 'income': return 'bg-success text-white border border-success'; // Distinct look for income       
            default: return 'bg-primary';           
        }
    };

    if (isLoading || isSummaryLoading) {
        return <LoadingScreen icon="bi-grid-1x2-fill" message="Loading Dashboard..." />;
    }

    if (error) {
        return <div className="container mt-4 alert alert-danger">Failed to load dashboard data. Please try again.</div>;
    }

    if (summary?.kpis?.is_unassigned) {
        return (
            <div className="container-fluid mt-4 dashboard-page">
                <h1 className="fw-bold mb-4">Welcome back, {currentUser?.manager_name || 'User'}!</h1>
                <div className="alert alert-warning">
                    You are not currently assigned to a project. The dashboard is empty.
                </div>
            </div>
        );
    }
    
    const PIE_COLORS = ['#0088FE', '#00C49F', '#da4e16ff', '#FF8042', '#8884d8'];

    // Helper for currency
    const fmt = (val) => `R ${new Intl.NumberFormat('en-ZA').format(val || 0)}`;

    return (
        <div className="container-fluid mt-4 dashboard-page">
            <h1 className="fw-bold mb-4">Welcome back, {currentUser?.manager_name || 'User'}!</h1>

            {/* --- KPI CARDS ROW --- */}
            <div className="row g-4 mb-4">
                {/* 1. Total Income (Green) */}
                <div className="col-md-6 col-xl-3">
                    <KpiCard 
                        title="Total Income" 
                        value={fmt(summary.kpis.total_income)} 
                        icon={{ name: 'bi-graph-up-arrow', bgClass: 'bg-success' }} 
                    />
                </div>
                
                {/* 2. Total Expenses (Red/Orange) */}
                <div className="col-md-6 col-xl-3">
                    <KpiCard 
                        title="Total Expenses" 
                        value={fmt(summary.kpis.total_spending)} 
                        icon={{ name: 'bi-cash-stack', bgClass: 'bg-danger' }} 
                    />
                </div>

                {/* 3. Net Profit (Calculated) */}
                <div className="col-md-6 col-xl-3">
                    <KpiCard 
                        title="Net Profit / Loss" 
                        value={fmt(summary.kpis.net_profit)} 
                        icon={{ name: summary.kpis.net_profit >= 0 ? 'bi-trophy-fill' : 'bi-exclamation-triangle-fill', bgClass: summary.kpis.net_profit >= 0 ? 'bg-primary' : 'bg-secondary' }}
                        subtext={{
                            text: summary.kpis.net_profit >= 0 ? "Healthy" : "Loss Warning",
                            className: summary.kpis.net_profit >= 0 ? "text-success fw-bold" : "text-danger fw-bold"
                        }}
                    />
                </div>

                {/* 4. Project Budget (Reference) */}
                <div className="col-md-6 col-xl-3">
                    <KpiCard 
                        title="Active Projects" 
                        value={summary.kpis.active_projects} 
                        icon={{ name: 'bi-kanban', bgClass: 'bg-info' }} 
                    />
                </div>
            </div>

            {/* --- FINANCIAL OVERVIEW ROW --- */}
            <div className="row g-4 mb-4">
                <div className="col-lg-6">
                    <div className="card shadow-sm h-100">
                        <div className="card-body">
                            <h5 className="card-title">Expense Breakdown</h5>
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie data={summary.spending_by_category} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} fill="#8884d8" label>
                                        {summary.spending_by_category.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(value) => fmt(value)} />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
                <div className="col-lg-6">
                    <div className="card shadow-sm h-100">
                        <div className="card-body">
                            <h5 className="card-title">Recent Transactions</h5>
                            <div className="table-responsive">
                                <table className="table table-hover">
                                    <thead>
                                        <tr>
                                            <th>Project</th>
                                            <th>Category</th>
                                            <th>Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {summary.recent_transactions.map((t, index) => (
                                            <tr key={index}>
                                                <td>{t.project}</td>
                                                <td>
                                                    <span className={`badge ${getBadgeColor(t.category)}`}>
                                                        {t.category}
                                                    </span>
                                                </td>
                                                <td className={t.category === 'Income' ? 'text-success fw-bold' : ''}>
                                                    {t.category === 'Income' ? '+' : ''} {fmt(t.amount)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ... (Operational Status Row remains the same) ... */}
             <div className="row g-4">
                <div className="col-md-6">
                    <div className="card shadow-sm">
                        <div className="card-body">
                            <h5 className="card-title">Pending Approvals</h5>
                            <ul className="list-group list-group-flush">
                                <li className="list-group-item d-flex justify-content-between align-items-center">
                                     <Link  href="/dashboard/admin/maintain-diesel" className="ms-2">Diesel Requests</Link>
                                    <span className="badge bg-primary rounded-pill">{summary.operational_status.pending_diesel_requests}</span>
                                </li>
                                <li className="list-group-item d-flex justify-content-between align-items-center">
                                    <Link href="/dashboard/admin/maintain-maintenance" className="ms-2">Maintenance Requests</Link>
                                    <span className="badge bg-primary rounded-pill">{summary.operational_status.pending_maintenance_requests}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
                <div className="col-md-6">
                     <div className="card shadow-sm">
                        <div className="card-body">
                            <h5 className="card-title">Attention Required</h5>
                            <ul className="list-group list-group-flush">
                               <li className="list-group-item d-flex justify-content-between align-items-center">
                                    <Link href="/dashboard/admin/maintain-faults" className="ms-2">Logged Faults</Link>
                                    <span className="badge bg-danger rounded-pill">{summary.operational_status.logged_faults}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}