// users-app/src/app/dashboard/projects/page.js
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { fetchMyProject } from '@/lib/api/projects';
import { fetchProjectWorkflows } from '@/lib/api/workflows';
import { fetchVehicles } from '@/lib/api/vehicles';
import LoadingScreen from '@/components/components/LoadingScreen';
import styles from './Projects.module.css';

export default function ProjectsDashboard() {
    const [project, setProject] = useState(null);
    const [workflows, setWorkflows] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadDashboardData = async () => {
            try {
                // 1. Fetch Project Details
                const projectData = await fetchMyProject();
                if (!projectData) throw new Error("No project assigned to your account.");
                setProject(projectData);

                // 2. Fetch Related Data (Parallel)
                const [wfData, vehicleData] = await Promise.all([
                    fetchProjectWorkflows(projectData.project_name),
                    fetchVehicles() 
                ]);

                setWorkflows(wfData);
                
                // Filter vehicles
                const myVehicles = vehicleData.filter(v => v.assigned_project_id === projectData.project_name);
                setVehicles(myVehicles);

            } catch (err) {
                console.error("Dashboard Load Error:", err);
                setError(err.message || "Failed to load dashboard.");
            } finally {
                setLoading(false);
            }
        };

        loadDashboardData();
    }, []);

    if (loading) return <LoadingScreen icon="bi-building-gear" message="Loading Command Center..." />;
    if (error) return <div className="alert alert-danger m-4 shadow-sm border-0">{error}</div>;
    if (!project) return <div className="alert alert-warning m-4 shadow-sm border-0">No project found.</div>;

    // --- KPI CALCULATIONS ---
    const budgetUsage = project.budget > 0 ? (project.total_spending / project.budget) * 100 : 0;
    const activeWorkflows = workflows.filter(w => w.status === 'in_progress').length;
    const operationalVehicles = vehicles.filter(v => v.is_operational).length;
    
    // Days Remaining Logic
    const today = new Date();
    const endDate = new Date(project.end_date);
    const diffTime = endDate - today;
    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return (
        <div className={styles.container}>
            {/* HEADER */}
            <h1 className={styles.mainTitle}>Project Command Center</h1>
            <div className={styles.headerWrapper}>
                <div>
                    <div className={styles.superTitle}>Site Operations Center</div>
                    <h1 className={styles.pageTitle}>{project.project_name}</h1>
                    <div className={styles.locationBadge}>
                        <i className="bi bi-geo-alt-fill"></i> {project.location}
                    </div>
                </div>
                <div className={styles.managerBadge}>
                    <span className={styles.managerLabel}>Project Manager</span>
                    <span className={styles.managerName}>{project.manager_full_name}</span>
                </div>
            </div>

            {/* KPI GRID */}
            <div className={styles.kpiGrid}>
                {/* Health Card */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>Budget Health</div>
                    <div className={styles.kpiValue} style={{color: budgetUsage > 100 ? '#ef4444' : '#0f172a'}}>
                        {budgetUsage.toFixed(1)}%
                    </div>
                    <div className={styles.kpiSubtext} style={{color: budgetUsage > 100 ? '#ef4444' : '#22c55e'}}>
                        <i className={`bi ${budgetUsage > 100 ? 'bi-graph-up-arrow' : 'bi-check-circle-fill'}`}></i>
                        <span>R {project.total_spending.toLocaleString()} spent</span>
                    </div>
                </div>

                {/* Operations Card */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>Active Phases</div>
                    <div className={styles.kpiValue}>{activeWorkflows}</div>
                    <div className={styles.kpiSubtext} style={{color: '#f59e0b'}}>
                        <i className="bi bi-cone-striped"></i>
                        <span>In Progress</span>
                    </div>
                </div>

                {/* Fleet Card */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>Fleet Readiness</div>
                    <div className={styles.kpiValue}>{operationalVehicles} <span style={{fontSize: '1.2rem', color: '#94a3b8'}}>/ {vehicles.length}</span></div>
                    <div className={styles.kpiSubtext} style={{color: '#3b82f6'}}>
                        <i className="bi bi-truck"></i>
                        <span>Operational</span>
                    </div>
                </div>

                {/* Timeline Card */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>Project Timeline</div>
                    <div className={styles.kpiValue} style={{color: daysRemaining < 0 ? '#ef4444' : '#0f172a'}}>
                        {Math.abs(daysRemaining)} <span style={{fontSize: '1.2rem', color: '#94a3b8'}}>Days</span>
                    </div>
                    <div className={styles.kpiSubtext} style={{color: daysRemaining < 0 ? '#ef4444' : '#6366f1'}}>
                        {daysRemaining < 0 ? 'Overdue' : 'Remaining'}
                    </div>
                </div>
            </div>

            {/* --- WORKFLOWS TABLE --- */}
            <div className={styles.sectionTitle}>
                <span>Project Scope & Workflows</span>
            </div>
            <div className={styles.sectionContainer}>
                <div className={styles.tableWrapper}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th style={{width: '25%'}}>Workflow Phase</th>
                                <th style={{width: '20%'}}>Timeline</th>
                                <th style={{width: '35%'}}>Financial Progress</th>
                                <th style={{width: '20%'}}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {workflows.length > 0 ? workflows.map(wf => {
                                const wfSpend = (wf.total_spending / wf.workflow_budget) * 100 || 0;
                                const isOverdue = new Date(wf.end_date) < new Date() && wf.status !== 'completed';
                                const statusClass = wf.status ? styles['wf-' + wf.status] : styles['wf-not_started'];
                                const statusText = wf.status ? wf.status.replace('_', ' ') : 'Not Started';
                                
                                return (
                                    <tr key={wf.id}>
                                        <td>
                                            <div style={{fontWeight: 600, color: '#343a40'}}>{wf.workflow_name}</div>
                                        </td>
                                        <td>
                                            <div className={`${styles.date} ${isOverdue ? styles.dateOverdue : ''}`}>
                                                {wf.end_date ? new Date(wf.end_date).toLocaleDateString() : 'No Date'}
                                            </div>
                                            {isOverdue && <div style={{fontSize: '0.7rem', color: '#e03131', marginTop: '4px'}}>Overdue</div>}
                                        </td>
                                        <td>
                                            <div className={styles.progressContainer}>
                                                <div 
                                                    className={styles.progressBar} 
                                                    style={{
                                                        width: `${Math.min(wfSpend, 100)}%`, 
                                                        backgroundColor: wfSpend > 100 ? '#fa5252' : '#228be6'
                                                    }}
                                                ></div>
                                            </div>
                                            <div className={styles.progressText}>
                                                R {parseFloat(wf.total_spending).toLocaleString()} / R {parseFloat(wf.workflow_budget).toLocaleString()}
                                            </div>
                                        </td>
                                        <td>
                                            <span className={`${styles.badge} ${statusClass}`}>
                                                {statusText}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            }) : (
                                <tr><td colSpan="4" className={styles.noData}>No workflows defined for this project.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* --- ASSETS TABLE --- */}
            <div className={styles.sectionTitle}>
                <span>Site Assets & Equipment</span>
            </div>
            <div className={styles.sectionContainer}>
                <div className={styles.tableWrapper}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Asset ID</th>
                                <th>Type / Details</th>
                                <th>Service Due</th>
                                <th>Status</th>
                                <th>Quick Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {vehicles.length > 0 ? vehicles.map(v => (
                                <tr key={v.vehicle_equipment_id}>
                                    <td style={{fontFamily: 'monospace', fontWeight: 600, color: '#868e96'}}>
                                        {v.vehicle_equipment_id}
                                    </td>
                                    <td>
                                        <div style={{fontWeight: 600, color: '#343a40'}}>{v.vehicle_equipment_type}</div>
                                        <div style={{fontSize: '0.85rem', color: '#868e96'}}>{v.make} {v.model}</div>
                                    </td>
                                    <td className={styles.date}>
                                        {v.next_service_due_date ? new Date(v.next_service_due_date).toLocaleDateString() : '-'}
                                    </td>
                                    <td>
                                        <span className={`${styles.badge} ${v.is_operational ? styles['status-operational'] : styles['status-broken']}`}>
                                            {v.is_operational ? 'Operational' : 'Breakdown'}
                                        </span>
                                    </td>
                                    <td>
                                        {v.is_operational ? (
                                            <Link href="/dashboard/diesel-request" className={`${styles.actionBtn} ${styles.btnFuel}`}>
                                                <i className="bi bi-fuel-pump"></i> Refuel
                                            </Link>
                                        ) : (
                                            <Link href="/dashboard/maintenance-request" className={`${styles.actionBtn} ${styles.btnFix}`}>
                                                <i className="bi bi-wrench"></i> Request Fix
                                            </Link>
                                        )}
                                    </td>
                                </tr>
                            )) : (
                                <tr><td colSpan="5" className={styles.noData}>No vehicles assigned to this project.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}