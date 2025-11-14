'use client';

import React, { useState, useEffect } from 'react';
import { createDailyReport } from '@/lib/api/daily_reports';
// --- UPDATE IMPORTS ---
import { fetchMyProject } from '@/lib/api/projects';
import { fetchProjectWorkflows } from '@/lib/api/workflows'; // Use the new function
import styles from './DailyReports.css';
import LoadingScreen from '@/components/components/LoadingScreen';

const DailyReportsPage = () => {
    // --- UPDATE STATE ---
    const [myProject, setMyProject] = useState(null);
    const [workflows, setWorkflows] = useState([]);
    const [selectedWorkflow, setSelectedWorkflow] = useState('');
    const [reportDate, setReportDate] = useState('');
    const [dieselRequested, setDieselRequested] = useState('');
    const [problemsEncountered, setProblemsEncountered] = useState('');
    const [milestones, setMilestones] = useState('');
    const [isCompleted, setIsCompleted] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitted, setSubmitted] = useState(false);

    // --- UPDATED DATA FETCHING LOGIC ---
    useEffect(() => {
        const loadInitialData = async () => {
            try {
                const projectData = await fetchMyProject();
                setMyProject(projectData);

                if (projectData) {
                    const workflowsData = await fetchProjectWorkflows(projectData.project_id);
                    setWorkflows(workflowsData);
                }
            } catch (err) {
                setError('Failed to load your project information. Please try again later.');
            } finally {
                setLoading(false);
            }
        };
        loadInitialData();
    }, []);

    // --- UPDATED SUBMIT HANDLER ---
    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitted(true);
        setError('');
        setSuccess('');

        if (!myProject || !selectedWorkflow || !reportDate) {
            setError('Please fill in all required fields.');
            return;
        }

        const workflowIdNum = parseInt(selectedWorkflow, 10);
        const dieselNum = dieselRequested ? parseFloat(dieselRequested) : 0;

        if (isNaN(workflowIdNum)) {
            setError('Invalid Workflow selection.');
            return;
        }

        // project_id is no longer needed in the payload
        const reportData = {
            workflow_id: workflowIdNum,
            report_date: reportDate,
            diesel_requested: dieselNum,
            problems_encountered: problemsEncountered,
            milestones: milestones,
            is_completed: isCompleted,
        };

        try {
            const response = await createDailyReport(reportData);
            if (response.success) {
                setSuccess('Daily report submitted successfully!');
                // Reset form
                setSelectedWorkflow('');
                setReportDate('');
                setDieselRequested('');
                setProblemsEncountered('');
                setMilestones('');
                setIsCompleted(false);
                setSubmitted(false);
            } else {
                setError(response.error || 'Failed to submit the daily report.');
            }
        } catch (error) {
            setError('An error occurred while submitting the report.');
        }
    };

    if (loading) {
        return <LoadingScreen icon="bi-journal-text" message="Preparing Daily Reports..." />;
    }

    // --- NEW: Handle case where user has no project ---
    if (!myProject) {
        return (
            <div className="daily-reports-container">
                <h2>Submit Daily Report</h2>
                <div className="alert alert-warning">
                    You are not assigned to a project, so you cannot submit daily reports.
                </div>
            </div>
        );
    }

    return (
        <div className="daily-reports-container">
            <h2>Submit Daily Report</h2>
            <form onSubmit={handleSubmit} className="daily-reports-form" noValidate>

                <div className="form-group">
                    <label htmlFor="project">Project:</label>
                    {/* --- PROJECT INPUT IS NOW READ-ONLY --- */}
                    <input
                        type="text"
                        id="project"
                        value={myProject.project_id}
                        className="form-control"
                        disabled
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="workflow">Workflow:</label>
                    {/* --- WORKFLOW DROPDOWN IS DYNAMICALLY POPULATED --- */}
                    <select
                        id="workflow"
                        value={selectedWorkflow}
                        onChange={(e) => setSelectedWorkflow(e.target.value)}
                        disabled={!myProject}
                    >
                        <option value="">Select a workflow</option>
                        {workflows.map((workflow) => (
                            <option key={workflow.id} value={workflow.id}>
                                {workflow.workflow_name}
                            </option>
                        ))}
                    </select>
                    {submitted && !selectedWorkflow && (
                        <div className="error-message">Workflow is required.</div>
                    )}
                </div>

        <div className="form-group">
          <label htmlFor="reportDate">Report Date:</label>
          <input
            type="date"
            id="reportDate"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
          />
          {submitted && !reportDate && (
            <div className="error-message">Report date is required.</div>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="dieselRequested">Diesel Requested (Liters):</label>
          <input
            type="number"
            id="dieselRequested"
            value={dieselRequested}
            onChange={(e) => setDieselRequested(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="problemsEncountered">Problems Encountered:</label>
          <textarea
            id="problemsEncountered"
            value={problemsEncountered}
            onChange={(e) => setProblemsEncountered(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="milestones">Milestones Achieved:</label>
          <textarea
            id="milestones"
            value={milestones}
            onChange={(e) => setMilestones(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={isCompleted}
              onChange={(e) => setIsCompleted(e.target.checked)}
            />
            Is Completed
          </label>
        </div>

        {error && <p className="error">{error}</p>}
        {success && <p className="success">{success}</p>}

        <button type="submit" className="btn btn-primary">Submit Report</button>
      </form>
    </div>
  );
};

export default DailyReportsPage;
