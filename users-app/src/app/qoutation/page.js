'use client';
import { useState } from 'react';
import Navbar from "@/components/components/navbar/Navbar";
// We no longer need to import submitQuote from the library
// import { submitQuote } from '@/lib/api/quotes';

export default function Quotation() {
    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        phone_number: '',
        project_type: '',
        site_location: '',
        project_description: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    const projectTypes = [
        "Construction Services",
        "Plumbing Solutions",
        "Project Planning & Management",
        "Renovations & Building Extensions",
        "Other"
    ];

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prevState => ({ ...prevState, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        setSuccessMessage('');

        try {
            // --- THIS IS THE FIX ---
            // Instead of calling the Server Action, we make a direct fetch 
            // request to our new, reliable API route.
            const response = await fetch('/api/quotes/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Something went wrong.');
            }

            setSuccessMessage("Thank you for your quote request! Our team will review the details and get back to you shortly.");
            setFormData({
                full_name: '',
                email: '',
                phone_number: '',
                project_type: '',
                site_location: '',
                project_description: '',
            });
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", backgroundColor: "#f8f9fa" }}>
            <Navbar />
            <div className="container my-auto py-5">
                <div className="row justify-content-center">
                    <div className="col-12 col-md-10 col-lg-8">
                        <div className="card shadow-lg border-0">
                            <div className="card-body p-4 p-md-5">
                                <h1 className="card-title text-center fw-bold mb-4">Request a Quotation</h1>
                                <p className="text-center text-muted mb-5">Fill out the form below to get a customized quote for your project. We'll get back to you as soon as possible.</p>

                                {successMessage && <div className="alert alert-success">{successMessage}</div>}
                                {error && <div className="alert alert-danger">{error}</div>}

                                <form onSubmit={handleSubmit} noValidate>
                                    <div className="row g-4">
                                        <div className="col-md-6">
                                            <label htmlFor="full_name" className="form-label">Full Name</label>
                                            <input type="text" className="form-control" id="full_name" name="full_name" value={formData.full_name} onChange={handleInputChange} required disabled={isLoading} />
                                        </div>
                                        <div className="col-md-6">
                                            <label htmlFor="email" className="form-label">Email Address</label>
                                            <input type="email" className="form-control" id="email" name="email" value={formData.email} onChange={handleInputChange} required disabled={isLoading} />
                                        </div>
                                        <div className="col-md-6">
                                            <label htmlFor="phone_number" className="form-label">Phone Number</label>
                                            <input type="tel" className="form-control" id="phone_number" name="phone_number" value={formData.phone_number} onChange={handleInputChange} required disabled={isLoading} />
                                        </div>
                                        <div className="col-md-6">
                                            <label htmlFor="project_type" className="form-label">Project Type</label>
                                            <select className="form-select" id="project_type" name="project_type" value={formData.project_type} onChange={handleInputChange} required disabled={isLoading}>
                                                <option value="">-- Please select a service --</option>
                                                {projectTypes.map(type => <option key={type} value={type}>{type}</option>)}
                                            </select>
                                        </div>
                                        <div className="col-12">
                                            <label htmlFor="site_location" className="form-label">Site Location / Address (if applicable)</label>
                                            <input type="text" className="form-control" id="site_location" name="site_location" value={formData.site_location} onChange={handleInputChange} disabled={isLoading} />
                                        </div>
                                        <div className="col-12">
                                            <label htmlFor="project_description" className="form-label">Project Description</label>
                                            <textarea className="form-control" id="project_description" name="project_description" rows="5" placeholder="Please provide as much detail as possible about your project requirements..." value={formData.project_description} onChange={handleInputChange} required disabled={isLoading}></textarea>
                                        </div>
                                        <div className="col-12 text-center">
                                            <button type="submit" className="btn btn-primary btn-lg px-5" disabled={isLoading}>
                                                {isLoading ? (
                                                    <>
                                                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                                        <span className="ms-2">Submitting...</span>
                                                    </>
                                                ) : "Submit Request"}
                                            </button>
                                        </div>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}