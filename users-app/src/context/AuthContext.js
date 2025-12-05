'use client';
import React, { createContext, useContext, useEffect, useState } from 'react';
import useSWR from 'swr';
import { fetchProfile } from '@/lib/api/profile';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const { data: profile, error, isLoading, mutate } = useSWR('profile', fetchProfile, {
        revalidateOnFocus: false,
        shouldRetryOnError: false,
    });

    // We transform the raw API data into a clean User object for the app to use
    const user = profile ? {
        id: profile.id,
        // Combine names for display
        name: `${profile.first_name} ${profile.last_name}`.trim(),
        employee_number: profile.employee_number,
        
        // Normalize Role (job_title)
        role: profile.job_title, // e.g. 'site_manager', 'admin'
        
        // Project Info (handle nulls safely)
        project: profile.assigned_project ? profile.assigned_project.project_name : null,
        projectId: profile.assigned_project ? profile.assigned_project.id : null,
        
        // Helpers
        isSiteManager: profile.job_title === 'site_manager',
        isAdmin: profile.job_title === 'admin' || profile.job_title === 'director',
    } : null;

    // Login/Logout helpers (if you need them here, or keep them separate)
    const login = () => mutate(); // Refresh profile
    const logout = async () => {
        // Call your logout API here if needed
        mutate(null, false); // Clear local data
    };

    return (
        <AuthContext.Provider value={{ 
            user, 
            profile, // Raw data if needed
            isLoading, 
            error,
            isAuthenticated: !!user,
            login,
            logout
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);