// users-app/src/app/dashboard/DashboardOverview.js

'use client';
import React, { useState, useEffect } from 'react';
import useSWR from 'swr';
import { fetchDashboardSummary } from '@/lib/api/dashboard';
import { useAuth } from '@/context/AuthContext';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { fetchProfile as fetchCurrentUser } from '@/lib/api/profile'; // Ensure this path is correct
import LoadingScreen from '@/components/components/LoadingScreen';
import './Dashboard.css';

const KpiCard = ({ title, value, icon, subtext }) => (
    <div className="card kpi-card shadow-sm border-0 h-100">
        <div className="card-body">
            <div className="d-flex align-items-center mb-3">
                <div className={`kpi-icon-wrapper ${icon.bgClass} text-white rounded-circle p-3 d-flex align-items-center justify-content-center`} style={{width: '50px', height: '50px'}}>
                    <i className={`bi ${icon.name} fs-4`}></i>
                </div>
                <div className="ms-3">
                    <p className="mb-0 text-muted small text-uppercase fw-bold ls-1">{title}</p>
                </div>
            </div>
            <h3 className="fw-bold mb-1">{value}</h3>
            {subtext && <small className={subtext.includes('-') ? "text-danger" : "text-success"}>{subtext}</small>}
        </div>
    </div>
);

export default function DashboardOverview() {
    const { user } = useAuth();
    const { data: summary, error, isLoading: isSummaryLoading } = useSWR('dashboardSummary', fetchDashboardSummary);
    const [currentUser, setCurrentUser] = useState(null);
    const [isLoadingUser, setIsLoadingUser] = useState(true);
    
    useEffect(() => {
        const loadUser = async () => {
            try {
                const userData = await fetchCurrentUser();
                setCurrentUser(userData);
            } catch (error) {
                console.error("Auth Error:", error);
            } finally {
                setIsLoadingUser(false);
            }
        };
        loadUser();
    }, []);

    if (isLoadingUser || isSummaryLoading) {
        return <LoadingScreen icon="bi-speedometer2" message="Loading Analytics..." />;
    }

    if (error) {
        return <div className="alert alert-danger m-4">Failed to load dashboard data.</div>;
    }

    // Handle Unassigned Managers
    if (summary?.kpis?.is_unassigned) {
        return (
            <div className="container-fluid mt-4">
                <div className="alert alert-warning shadow-sm border-0">
                    <h4 className="alert-heading"><i className="bi bi-exclamation-circle me-2"></i>No Project Assigned</h4>
                    <p>Welcome, {currentUser?.manager_name}. You are not currently assigned to any active project.</p>
                    <hr />
                    <p className="mb-0">Please contact the administrator to be assigned to a site.</p>
                </div>
            </div>
        );
    }

    const PIE_COLORS = ['#0d6efd', '#198754', '#ffc107', '#6c757d']; // Bootstrap Primary, Success, Warning, Secondary

    return (
        <div className="container-fluid mt-4">
            {/* Header */}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h1 className="fw-bold text-dark mb-0">Project Overview</h1>
                    <p className="text-muted mb-0">
                        {currentUser?.role === 'admin' ? 'Company-wide Financials & Operations' : `Project: ${currentUser?.project_name || 'My Site'}`}
                    </p>
                </div>
                <div className="text-end">
                    <span className="badge bg-light text-dark border p-2">
                        <i className="bi bi-calendar-check me-2"></i>
                        {new Date().toLocaleDateString()}
                    </span>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="row g-4 mb-4">
                {/* 1. Net Profit (Replaces Active Projects count) */}
                <div className="col-md-6 col-xl-3">
                    <KpiCard 
                        title="Net Profit" 
                        value={`R ${new Intl.NumberFormat().format(summary.kpis.net_profit)}`}
                        icon={{ name: 'bi-graph-up-arrow', bgClass: summary.kpis.net_profit >= 0 ? 'bg-success' : 'bg-danger' }}
                        subtext={summary.kpis.net_profit >= 0 ? "Income exceeds expenses" : "Expenses exceed income"}
                    />
                </div>
                
                {/* 2. Budget */}
                <div className="col-md-6 col-xl-3">
                    <KpiCard 
                        title="Total Budget" 
                        value={`R ${new Intl.NumberFormat().format(summary.kpis.total_budget)}`} 
                        icon={{ name: 'bi-wallet2', bgClass: 'bg-primary' }} 
                        subtext="Allocated funds"
                    />
                </div>

                {/* 3. Spending */}
                <div className="col-md-6 col-xl-3">
                    <KpiCard 
                        title="Total Expenses" 
                        value={`R ${new Intl.NumberFormat().format(summary.kpis.total_spending)}`} 
                        icon={{ name: 'bi-cash-stack', bgClass: 'bg-warning' }} 
                        subtext={`${((summary.kpis.total_spending / summary.kpis.total_budget) * 100).toFixed(1)}% of budget used`}
                    />
                </div>

                {/* 4. Vehicles */}
                <div className="col-md-6 col-xl-3">
                    <KpiCard 
                        title="Site Assets" 
                        value={summary.kpis.vehicles_deployed} 
                        icon={{ name: 'bi-truck', bgClass: 'bg-info' }} 
                        subtext="Operational Vehicles"
                    />
                </div>
            </div>

            {/* Charts & Tables Section */}
            <div className="row g-4 mb-4">
                {/* Spending Chart */}
                <div className="col-lg-6">
                    <div className="card shadow-sm border-0 h-100">
                        <div className="card-header bg-white border-bottom-0 pt-4 px-4">
                            <h5 className="fw-bold mb-0">Expense Breakdown</h5>
                        </div>
                        <div className="card-body px-4 pb-4">
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie 
                                        data={summary.spending_by_category} 
                                        dataKey="value" 
                                        nameKey="name" 
                                        cx="50%" 
                                        cy="50%" 
                                        innerRadius={60} 
                                        outerRadius={80} 
                                        paddingAngle={5}
                                    >
                                        {summary.spending_by_category.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(value) => `R ${new Intl.NumberFormat().format(value)}`} />
                                    <Legend verticalAlign="bottom" height={36}/>
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                {/* Operational Status (Pending Items) */}
                <div className="col-lg-6">
                    <div className="card shadow-sm border-0 h-100">
                        <div className="card-header bg-white border-bottom-0 pt-4 px-4">
                            <h5 className="fw-bold mb-0">Operational Pulse</h5>
                        </div>
                        <div className="card-body px-4">
                            <div className="list-group list-group-flush">
                                <div className="list-group-item d-flex justify-content-between align-items-center py-3 border-light">
                                    <div>
                                        <h6 className="mb-0">Diesel Requests</h6>
                                        <small className="text-muted">Waiting for approval</small>
                                    </div>
                                    <span className={`badge rounded-pill ${summary.operational_status.pending_diesel_requests > 0 ? 'bg-warning text-dark' : 'bg-secondary'}`}>
                                        {summary.operational_status.pending_diesel_requests}
                                    </span>
                                </div>
                                <div className="list-group-item d-flex justify-content-between align-items-center py-3 border-light">
                                    <div>
                                        <h6 className="mb-0">Maintenance</h6>
                                        <small className="text-muted">Pending authorization</small>
                                    </div>
                                    <span className={`badge rounded-pill ${summary.operational_status.pending_maintenance_requests > 0 ? 'bg-warning text-dark' : 'bg-secondary'}`}>
                                        {summary.operational_status.pending_maintenance_requests}
                                    </span>
                                </div>
                                <div className="list-group-item d-flex justify-content-between align-items-center py-3 border-light">
                                    <div>
                                        <h6 className="mb-0 text-danger">Logged Faults</h6>
                                        <small className="text-muted">Unresolved breakdowns</small>
                                    </div>
                                    <span className={`badge rounded-pill ${summary.operational_status.logged_faults > 0 ? 'bg-danger' : 'bg-success'}`}>
                                        {summary.operational_status.logged_faults}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}