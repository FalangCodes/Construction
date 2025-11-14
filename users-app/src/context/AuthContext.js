'use client';
import React, { createContext, useContext, useEffect } from 'react';
import useSWR from 'swr';

// Helper function to read a cookie from the browser
function getCookie(name) {
    if (typeof window === 'undefined') {
        return null;
    }
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
}

// This fetcher function reads the token and sends it as a Bearer token
const fetcher = async (url) => {
    const token = getCookie('access');

    if (!token) {
        throw new Error('Authentication token not found.');
    }

    const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };

    // 4. Make the API request with the correct headers.
    const res = await fetch(url, { headers });

    if (!res.ok) {
        const error = new Error('An error occurred while fetching user data.');
        try {
            error.info = await res.json();
        } catch (e) {
            error.info = { message: 'Failed to parse error response.' };
        }
        error.status = res.status;
        throw error;
    }

    return res.json();
};

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
    const url = `${API_BASE_URL}/profile/me`;

    const { data: user, error, isLoading } = useSWR(
        url,
        fetcher,
        {
            revalidateOnFocus: false,
            shouldRetryOnError: false,
        }
    );

    useEffect(() => {
        console.log("AuthContext State:", { user, isLoading, error: error?.message });
    }, [user, isLoading, error]);

    return (
        <AuthContext.Provider value={{ user, isLoading, error }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);