// This helper function reads a specific cookie from the browser
function getCookie(name) {
    // This check is important because this code can run on the server during pre-rendering
    if (typeof window === 'undefined') {
        return null;
    }
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
}

// This is the function your sidebar will call. It's designed to run in the client/browser.
export const fetchCurrentUser = async () => {
    // IMPORTANT: Make sure the cookie name here matches the one you set in the backend.
    // In our login logic, we named it 'access_token'.
    const token = getCookie('adminAuthToken');
    
    if (!token) {
        throw new Error('Authentication token not found.');
    }

    const API_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/profile/me`;
    
    const response = await fetch(API_URL, {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    });

    if (!response.ok) {
        throw new Error('Failed to fetch user profile. Please log in again.');
    }

    return response.json();
};