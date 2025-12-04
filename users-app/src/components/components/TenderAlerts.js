// users-app/src/components/components/TenderAlerts.js
'use client';
import React, { useEffect, useState } from 'react';
import { fetchActiveTenders } from '@/lib/api/tenders';
import './TenderAlerts.css'; // Import the new styles

export default function TenderAlerts() {
    const [tenders, setTenders] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchActiveTenders()
            .then(data => setTenders(data))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    if (loading || tenders.length === 0) return null;

    const getDownloadLink = (url) => {
        if (!url) return '#';
        
        // 1. If it's already a full URL (S3), return it as is
        if (url.startsWith('http')) {
            return url;
        }
        
        // 2. If it's a relative path (Local), prepend the backend host
        const API_HOST = process.env.NEXT_PUBLIC_API_BASE_URL?.replace('/api', '') || '';
        return `${API_HOST}${url}`;
    };

    return (
        <section className="tenders-section">
            <div className="container">
                {/* Header aligned with your page style */}
                <div className="text-center mb-5">
                    <span className="tender-header-badge">Opportunities</span>
                    <h2 className="fw-bold text-dark">Open Tenders</h2>
                    <p className="text-muted" style={{maxWidth: '600px', margin: '0 auto'}}>
                        We are currently inviting proposals for the following projects. 
                        Please download the documentation below.
                    </p>
                </div>

                <div className="row justify-content-center">
                    <div className="col-lg-10">
                        {tenders.map((tender) => (
                            <div key={tender.id} className="tender-item">
                                <div className="tender-content">
                                    <div className="closing-date">
                                        <i className="bi bi-clock-history"></i>
                                        Closes: {new Date(tender.closing_date).toLocaleDateString(undefined, { 
                                            year: 'numeric', month: 'long', day: 'numeric' 
                                        })}
                                    </div>
                                    <h4 className="tender-title">{tender.title}</h4>
                                    <p className="tender-desc">{tender.description}</p>
                                </div>
                                <div className="tender-action mt-3 mt-lg-0">
                                    <a 
                                        href={getDownloadLink(tender.document_url)}
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="btn-download"
                                    >
                                        <i className="bi bi-file-earmark-arrow-down-fill"></i>
                                        Download PDF
                                    </a>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}