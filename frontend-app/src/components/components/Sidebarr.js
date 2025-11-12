"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { fetchProfile as fetchCurrentUser } from '@/lib/api/profile';
import './Sidebar.css';

export default function Sidebarr() {
    const pathname = usePathname();
    const [isHovered, setIsHovered] = useState(false);
    const [isAdminOpen, setIsAdminOpen] = useState(pathname.startsWith('/dashboard/admin'));
    const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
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

    // --- NEW: Define link groups based on role ---

    // Links for Site Managers
    const siteManagerLinks = [
        { href: "/dashboard", icon: "bi-pie-chart-fill", text: "Dashboard" },
        { href: "/dashboard/projects", icon: "bi-folder2-open", text: "Projects" },
        { href: "/dashboard/diesel-request", icon: "bi-fuel-pump-diesel-fill", text: "Diesel Request" },
        { href: "/dashboard/log-faults", icon: "bi-exclamation-triangle-fill", text: "Log Faults" },
        { href: "/dashboard/maintenance-request", icon: "bi-tools", text: "Maintenance Requests" },
        { href: "/dashboard/my-requests", icon: "bi-card-list", text: "My Requests" },
        { href: "/dashboard/daily-reports", icon: "bi-clipboard-data", text: "Daily Site Reports" },
    ];

    // Simplified links for Administrators
    const administratorLinks = [
        { href: "/dashboard", icon: "bi-pie-chart-fill", text: "Dashboard" },
        { href: "/dashboard/projects", icon: "bi-folder2-open", text: "Projects" },
    ];

    const adminSubLinks = [
        { href: "/dashboard/admin/maintain-quotes", icon: "bi-chat-left-text", text: "Maintain Quotes" },
        { href: "/dashboard/admin/maintain-projects", icon: "bi-hammer", text: "Maintain Projects" },
        { href: "/dashboard/admin/maintain-diesel", icon: "bi-fuel-pump", text: "Maintain Diesel" },
        { href: "/dashboard/admin/maintain-faults", icon: "bi-bug-fill", text: "Maintain Faults" },
        { href: "/dashboard/admin/maintain-maintenance", icon: "bi-wrench-adjustable-circle", text: "Maintain Maintenance" },
        { href: "/dashboard/admin/maintain-suppliers-invoices", icon: "bi-people", text: "Suppliers & Invoices" },
        { href: "/dashboard/admin/maintain-daily-reports", icon: "bi-clipboard-data", text: "Maintain Daily Reports" },
        { href: "/dashboard/admin/purchase-orders", icon: "bi-cart-check", text: "Purchase Orders" },
        { href: "/dashboard/admin/maintain-finance", icon: "bi-cash-stack", text: "Maintain Finance" },
        { href: "/dashboard/admin/maintain-vehicles", icon: "bi-car-front", text: "Maintain Vehicles" },
        { href: "/dashboard/admin/maintain-monthly-reports", icon: "bi-calendar-month", text: "Monthly Reports" }, // Changed icon
        { href: "/dashboard/admin/maintain-accounts", icon: "bi-person-badge", text: "Maintain Accounts" }, // Changed icon
    ];

    // --- MODIFIED: Determine which links to display based on the user's role ---
    const displayedLinks = currentUser?.role === 'Administrator' ? administratorLinks : siteManagerLinks;

    const renderNavLinks = () => (
        <>
            <nav className="sidebar-nav">
                {/* --- MODIFIED: Use the dynamically determined link list --- */}
                {displayedLinks.map(link => (
                    <Link href={link.href} key={link.href} className={`nav-link ${pathname === link.href ? 'is-active' : ''}`}>
                        <i className={`sidebar-icon ${link.icon}`}></i>
                        <span className="sidebar-text">{link.text}</span>
                    </Link>
                ))}

                {/* This part remains the same, as it's already correctly conditional */}
                {currentUser && currentUser.role === 'Administrator' && (
                    <div>
                        <button
                            className={`nav-link nav-submenu-toggle ${pathname.startsWith('/dashboard/admin') ? 'is-active' : ''}`}
                            onClick={() => setIsAdminOpen(!isAdminOpen)}
                        >
                            <i className="sidebar-icon bi bi-person-gear"></i>
                            <span className="sidebar-text">Admin Management</span>
                        </button>
                        {isAdminOpen && (
                            <div className="nav-submenu">
                                {adminSubLinks.map(link => (
                                    <Link href={link.href} key={link.href} className={`nav-link nav-submenu-link ${pathname === link.href ? 'is-active' : ''}`}>
                                        <i className={`sidebar-icon ${link.icon}`}></i>
                                        <span className="sidebar-text">{link.text}</span>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </nav>
            <div className="sidebar-footer">
                <div className="profile-section">
                    <div className="profile-details">
                        <strong className="sidebar-text">
                            {currentUser ? `${currentUser.manager_name?.charAt(0)}. ${currentUser.manager_surname}` : '...'}
                        </strong>
                        <div className="profile-links sidebar-text">
                            <Link href="/dashboard/profile">Profile</Link>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );

    if (isLoading) {
        return <aside className="collapsible-sidebar is-expanded">Loading...</aside>;
    }

    return (
        <>
            {/* --- DESKTOP SIDEBAR --- */}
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

            {/* --- MOBILE SIDEBAR --- */}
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