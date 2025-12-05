'use client'
import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from "../../components/components/navbar/Navbar";
import "./Login.css";

const LOCKOUT_DURATION_MINUTES = 15;
const FAILURE_LIMIT = 5;

export default function Login() {
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [isLocked, setIsLocked] = useState(false);
    const [lockoutTimeLeft, setLockoutTimeLeft] = useState(0);

    const toastRef = useRef(null);
    const errorToastRef = useRef(null);
    const formRef = useRef(null);
    const router = useRouter();
    const loginUrl = "/api/login";
    // This effect runs once on component mount to check the lockout status
    useEffect(() => {
        const checkLockoutStatus = () => {
            const lockoutUntil = localStorage.getItem('lockoutUntil');
            if (lockoutUntil) {
                const remainingTime = parseInt(lockoutUntil, 10) - new Date().getTime();
                if (remainingTime > 0) {
                    setIsLocked(true);
                    setLockoutTimeLeft(Math.ceil(remainingTime / 1000));
                } else {
                    // Lockout has expired, clear all related storage
                    localStorage.removeItem('lockoutUntil');
                    localStorage.removeItem('failedAttempts');
                    setIsLocked(false);
                }
            }
        };
        checkLockoutStatus();
    }, []);

    // This effect manages the countdown timer
    useEffect(() => {
        if (isLocked && lockoutTimeLeft > 0) {
            const timer = setInterval(() => {
                setLockoutTimeLeft(prev => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        setIsLocked(false);
                        localStorage.removeItem('lockoutUntil');
                        localStorage.removeItem('failedAttempts');
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
            return () => clearInterval(timer);
        }
    }, [isLocked, lockoutTimeLeft]);

    const showToast = (ref) => {
        if (ref.current && window.bootstrap) {
            new window.bootstrap.Toast(ref.current).show();
        }
    };

    useEffect(() => {
        if (error) showToast(errorToastRef);
    }, [error]);

    const handleSignIn = async (e) => {
        e.preventDefault();
        if (isLocked) {
             setError(`Too many attempts. Please try again in ${Math.ceil(lockoutTimeLeft / 60)} minutes.`);
             return;
        }

        const form = formRef.current;
        if (!form.checkValidity()) {
            e.stopPropagation();
            form.classList.add("was-validated");
            return;
        }

        setIsLoading(true);
        setError('');

        const formData = new FormData(e.target);
        const username = formData.get("username");
        const password = formData.get("password");

        try {
            const response = await fetch(loginUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password }),
            });

            if (response.ok) {
                // On successful login, clear all tracking from localStorage
                localStorage.removeItem('failedAttempts');
                localStorage.removeItem('lockoutUntil');
                showToast(toastRef);
                setTimeout(() => router.push('/dashboard'), 1500);
            } else {
                // Handle failed login attempts
                let attempts = parseInt(localStorage.getItem('failedAttempts') || '0', 10) + 1;
                localStorage.setItem('failedAttempts', attempts);

                if (response.status === 403 || attempts >= FAILURE_LIMIT) {
                    // Lockout is triggered either by backend (403) or frontend counter
                    const expiryTime = new Date().getTime() + LOCKOUT_DURATION_MINUTES * 60 * 1000;
                    localStorage.setItem('lockoutUntil', expiryTime);
                    setIsLocked(true);
                    setLockoutTimeLeft(LOCKOUT_DURATION_MINUTES * 60);
                    setError(`Too many failed attempts. Your account is temporarily locked.`);
                } else {
                    const attemptsRemaining = FAILURE_LIMIT - attempts;
                    setError(`Invalid username or password. You have ${attemptsRemaining} attempts remaining.`);
                }
            }
        } catch (err) {
            console.error("A critical error occurred:", err);
            setError("A network or server error occurred. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };
    
    const formatTime = (seconds) => {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
    };

    return (
        <>
            <Navbar />
            <div className="container login-container">
                <div className="row justify-content-center align-items-center gx-lg-5 gy-4">
                    <div className="col-12 col-md-12 col-lg-2 text-center">
                        <img src="/images/truc.png" alt="truck" className="login-img" style={{ maxHeight: "150px", marginLeft: '80px', marginTop: '40px', zIndex: '100', position: 'absolute' }} />
                    </div>
                    <div className="col-12 col-md-12 col-lg-5 text-center">
                        <img src="/images/login.png" alt="login" style={{ maxHeight: "380px", zIndex: '1' }} />
                    </div>
                    <div className="col-12 col-md-12 col-lg-5 d-flex justify-content-center">
                        <div className="login-card w-100">
                            <h3 className="mb-4 text-center">Sign in</h3>
                            <form ref={formRef} className="needs-validation" noValidate onSubmit={handleSignIn}>
                                <div className="mb-3">
                                    <label htmlFor="email" className="form-label">Email:</label>
                                    <input type="email" className="form-control" name="username" id="email" placeholder="Enter your email" required disabled={isLoading || isLocked} />
                                    <div className="invalid-feedback">Please enter a valid email address.</div>
                                </div>
                                <div className="mb-3">
                                    <label htmlFor="password" className="form-label">Password:</label>
                                    <div className="input-group">
                                        <input type={showPassword ? "text" : "password"} className="form-control" name="password" id="password" placeholder="**********" required minLength={6} disabled={isLoading || isLocked} />
                                        <span className="input-group-text rounded-end" style={{ cursor: isLocked ? 'not-allowed' : 'pointer' }} onClick={() => !(isLoading || isLocked) && setShowPassword(!showPassword)}>
                                            <i className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                                        </span>
                                        <div className="invalid-feedback">Please enter a password (at least 6 characters).</div>
                                    </div>
                                </div>
                                <button className="btn btn-primary w-100" type="submit" disabled={isLoading || isLocked}>
                                    {isLoading ? (
                                        <><span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span><span className="ms-2">Signing in...</span></>
                                    ) : isLocked ? (
                                        <><i className="bi bi-lock-fill me-2"></i> Locked ({formatTime(lockoutTimeLeft)})</>
                                    ) : (
                                        "Sign in"
                                    )}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>

            {/* Success Toast */}
            <div ref={toastRef} className="toast position-fixed top-0 start-50 translate-middle-x mt-3 text-white bg-success border-0 shadow" role="alert" aria-live="assertive" aria-atomic="true">
                <div className="toast-header bg-success text-white">
                    <strong className="me-auto">Success</strong>
                    <button type="button" className="btn-close btn-close-white" data-bs-dismiss="toast"></button>
                </div>
                <div className="toast-body">Signed in successfully! Redirecting...</div>
            </div>

            {/* Error Toast */}
            <div ref={errorToastRef} className="toast position-fixed top-0 start-50 translate-middle-x mt-3 text-white bg-danger border-0 shadow" role="alert" aria-live="assertive" aria-atomic="true">
                <div className="toast-header bg-danger text-white">
                    <strong className="me-auto">Login Failed</strong>
                    <button type="button" className="btn-close btn-close-white" data-bs-dismiss="toast"></button>
                </div>
                <div className="toast-body">{error}</div>
            </div>
        </>
    );
}