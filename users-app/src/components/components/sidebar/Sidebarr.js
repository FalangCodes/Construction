"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
// CHANGE 1: Import useAuth instead of fetchProfile
import { useAuth } from '@/context/AuthContext'; 
import './Sidebar.css';

export default function Sidebarr() {
    const pathname = usePathname();
    const [isHovered, setIsHovered] = useState(false);
    const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
    
    // CHANGE 2: Get user directly from context
    const { user, loading } = useAuth(); 

    // CHANGE 3: Removed the useEffect that fetched profile manually

    useEffect(() => {
        if (isMobileMenuOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'auto';
        }
        return () => {
            document.body.style.overflow = 'auto';
        };
    }, [isMobileMenuOpen]);

    const siteManagerLinks = [
        { href: "/dashboard", icon: "bi-pie-chart-fill", text: "Dashboard" },
        { href: "/dashboard/projects", icon: "bi-folder2-open", text: "Projects" },
        { href: "/dashboard/purchase-orders", icon: "bi-cart-check", text: "Procurement" }, // Added this
        { href: "/dashboard/diesel-request", icon: "bi-fuel-pump-diesel-fill", text: "Diesel Request" },
        { href: "/dashboard/log-faults", icon: "bi-exclamation-triangle-fill", text: "Log Faults" },
        { href: "/dashboard/maintenance-request", icon: "bi-tools", text: "Maintenance Requests" },
        { href: "/dashboard/my-requests", icon: "bi-card-list", text: "My Requests" },
        { href: "/dashboard/daily-reports", icon: "bi-clipboard-data", text: "Daily Site Reports" },
        { href: "/dashboard/attendance", icon: "bi-people-fill", text: "Attendance" },
    ];
    
    const renderNavLinks = () => (
        <>
            <nav className="sidebar-nav">
                {siteManagerLinks.map(link => (
                    <Link href={link.href} key={link.href} className={`nav-link ${pathname === link.href ? 'is-active' : ''}`}>
                        <i className={`sidebar-icon ${link.icon}`}></i>
                        <span className="sidebar-text">{link.text}</span>
                    </Link>
                ))}
            </nav>
            <div className="sidebar-footer">
                <div className="profile-section">
                    <div className="profile-details">
                        {/* CHANGE 4: Use the new user object structure */}
                        <strong className="sidebar-text">
                            {loading ? '...' : user?.name || 'Guest'}
                        </strong>
                        <div className="profile-links sidebar-text">
                            <Link href="/dashboard/profile">Profile</Link>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );

    // Don't show sidebar until we know who is logged in (prevents flashing)
    if (loading) return null; 

    return (
        <>
            {/* DESKTOP */}
            <aside
                className={`collapsible-sidebar ${isHovered ? 'is-expanded' : ''}`}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
            >
                <div className="sidebar-header">
                    <i className="sidebar-icon bi bi-buildings"></i>
                    <span className="sidebar-text">Work Area</span>
                </div>
                {renderNavLinks()}
            </aside>

            {/* MOBILE */}
            <div className="mobile-sidebar-container">
                <div className="mobile-sidebar-tab" onClick={() => setMobileMenuOpen(true)}>
                    <i className="bi bi-list"></i>
                    <span>MENU</span>
                </div>

                {isMobileMenuOpen && (
                    <div className="mobile-sidebar-overlay" onClick={() => setMobileMenuOpen(false)}></div>
                )}

                <aside className={`mobile-sidebar ${isMobileMenuOpen ? 'is-open' : ''}`}>
                    <div className="sidebar-header">
                        <i className="sidebar-icon bi bi-buildings"></i>
                        <span className="sidebar-text">Work Area</span>
                    </div>
                    {renderNavLinks()}
                </aside>
            </div>
        </>
    );
}