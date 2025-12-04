"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { fetchProfile as fetchCurrentUser } from '@/lib/api/profile';
import './Sidebar.css';

export default function Sidebarr() {
    const pathname = usePathname();
    const [isHovered, setIsHovered] = useState(false);
    // We no longer need the 'isAdminOpen' state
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

    // --- KEPT ONLY SITE MANAGER LINKS ---
    // (In the future, you can add logic here to show different links
    // if the role is 'Mechanic' or 'Supplier')
    const siteManagerLinks = [
        { href: "/dashboard", icon: "bi-pie-chart-fill", text: "Dashboard" },
        { href: "/dashboard/projects", icon: "bi-folder2-open", text: "My Project" },
        { href: "/dashboard/attendance", icon: "bi-people-fill", text: "Attendance" },
        { href: "/dashboard/diesel-request", icon: "bi-fuel-pump-diesel-fill", text: "Diesel Request" },
        { href: "/dashboard/log-faults", icon: "bi-exclamation-triangle-fill", text: "Log Faults" },
        { href: "/dashboard/maintenance-request", icon: "bi-tools", text: "Maintenance Requests" },
        { href: "/dashboard/purchase-orders", icon: "bi-cart-fill", text: "Purchase Orders" },
        { href: "/dashboard/my-requests", icon: "bi-card-list", text: "My Requests" },
        { href: "/dashboard/daily-reports", icon: "bi-clipboard-data", text: "Daily Site Reports" },
    ];
    
    // --- REMOVED 'administratorLinks' and 'adminSubLinks' ---

    // --- SIMPLIFIED: We know the user is a Site Manager (or other non-admin) ---
    const displayedLinks = siteManagerLinks;

    // --- SIMPLIFIED: renderNavLinks no longer contains admin logic ---
    const renderNavLinks = () => (
        <>
            <nav className="sidebar-nav">
                {displayedLinks.map(link => (
                    <Link href={link.href} key={link.href} className={`nav-link ${pathname === link.href ? 'is-active' : ''}`}>
                        <i className={`sidebar-icon ${link.icon}`}></i>
                        <span className="sidebar-text">{link.text}</span>
                    </Link>
                ))}

                {/* --- REMOVED: The entire 'currentUser && ...' block for the admin menu --- */}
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