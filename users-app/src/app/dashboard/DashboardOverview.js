'use client';
import React from 'react';
import useSWR from 'swr';
import { fetchDashboardSummary } from '@/lib/api/dashboard';
import { useAuth } from '@/context/AuthContext'; // CHANGE 1: Import Context
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import LoadingScreen from '@/components/components/LoadingScreen';
import './Dashboard.css';

const KpiCard = ({ title, value, icon, subtext }) => (
    <div className="card kpi-card shadow-sm h-100">
        <div className="card-body">
            <div className="d-flex align-items-center">
                <div className={`kpi-icon ${icon.bgClass}`}>
                    <i className={`bi ${icon.name}`}></i>
                </div>
                <div className="ms-3">
                    <p className="mb-0 text-muted">{title}</p>
                    <h4 className="mb-0 fw-bold">{value}</h4>
                </div>
            </div>
            {subtext && <small className="text-muted mt-2 d-block">{subtext}</small>}
        </div>
    </div>
);

export default function DashboardOverview() {
    // CHANGE 2: Get user from context (No more manual fetch)
    const { user, loading: authLoading } = useAuth();
    const { data: summary, error, isLoading: isSummaryLoading } = useSWR('dashboardSummary', fetchDashboardSummary);
    
    if (authLoading || isSummaryLoading) {
        return <LoadingScreen icon="bi-grid-1x2-fill" message="Loading Dashboard..." />;
    }

    if (error) {
        return <div className="container mt-4 alert alert-danger">Failed to load dashboard data. Please try again.</div>;
    }

    // CHANGE 3: Use the 'project' field from our new User object
    if (!user?.project) {
        return (
            <div className="container-fluid mt-4 dashboard-page">
                <h1 className="fw-bold mb-4">Welcome back, {user?.name}!</h1>
                <div className="alert alert-warning shadow-sm">
                    <i className="bi bi-exclamation-triangle-fill me-2"></i>
                    <strong>No Project Assigned.</strong> You are not currently linked to an active site.
                </div>
            </div>
        );
    }
    
    const PIE_COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

    return (
        <div className="container-fluid mt-4 dashboard-page">
            {/* CHANGE 4: Use user.name */}
            <h1 className="fw-bold mb-4">Welcome back, {user.name}!</h1>
            <p className="text-muted mb-4">Project: <span className="fw-bold text-primary">{user.project}</span></p>

            {/* --- KPI CARDS ROW --- */}
            <div className="row g-4 mb-4">
                <div className="col-md-6 col-xl-3">
                    <KpiCard 
                        title="Net Profit" 
                        value={`R ${new Intl.NumberFormat().format(summary.kpis.net_profit)}`} 
                        icon={{ name: 'bi-graph-up-arrow', bgClass: summary.kpis.net_profit >= 0 ? 'bg-success' : 'bg-danger' }}
                        subtext="Income vs Expenses"
                    />
                </div>
                <div className="col-md-6 col-xl-3">
                    <KpiCard title="Total Budget" value={`R ${new Intl.NumberFormat().format(summary.kpis.total_budget)}`} icon={{ name: 'bi-wallet2', bgClass: 'bg-primary' }} />
                </div>
                <div className="col-md-6 col-xl-3">
                    <KpiCard title="Total Spending" value={`R ${new Intl.NumberFormat().format(summary.kpis.total_spending)}`} icon={{ name: 'bi-cash-stack', bgClass: 'bg-warning' }} />
                </div>
                <div className="col-md-6 col-xl-3">
                    <KpiCard title="Site Assets" value={summary.kpis.vehicles_deployed} icon={{ name: 'bi-truck', bgClass: 'bg-info' }} />
                </div>
            </div>

            {/* --- CHARTS & TABLES (Keep existing logic) --- */}
            <div className="row g-4 mb-4">
                <div className="col-lg-6">
                    <div className="card shadow-sm h-100">
                        <div className="card-body">
                            <h5 className="card-title">Expense Breakdown</h5>
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie data={summary.spending_by_category} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} fill="#8884d8" label>
                                        {summary.spending_by_category.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(value) => `R ${new Intl.NumberFormat().format(value)}`} />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
                
                {/* Operational Status */}
                <div className="col-lg-6">
                    <div className="card shadow-sm h-100">
                        <div className="card-body">
                            <h5 className="card-title">Operational Pulse</h5>
                             <ul className="list-group list-group-flush">
                                <li className="list-group-item d-flex justify-content-between align-items-center">
                                    Pending Diesel Requests
                                    <span className="badge bg-primary rounded-pill">{summary.operational_status.pending_diesel_requests}</span>
                                </li>
                                <li className="list-group-item d-flex justify-content-between align-items-center">
                                    Pending Maintenance
                                    <span className="badge bg-warning text-dark rounded-pill">{summary.operational_status.pending_maintenance_requests}</span>
                                </li>
                                <li className="list-group-item d-flex justify-content-between align-items-center">
                                    Unresolved Faults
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