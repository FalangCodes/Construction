"use client";

import { useState, useEffect } from "react";
import { createFaultLog } from "@/lib/api/faults";
import LoadingScreen from "@/components/components/LoadingScreen"; 
import "./LogFaults.css";

export default function LogFaults() {
  const [faultType, setFaultType] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true); 
  const [submitted, setSubmitted] = useState(false);

  
  useEffect(() => {
    setLoading(false); 
  }, []);

  const getValidationClass = (value, required = false) => {
    if (!submitted) return ""; 
    if (required) {
      return value ? "is-valid" : "is-invalid";
    }
    if (value) {
      return "is-valid";
    }
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setError("");
    setSuccess("");

    if (!faultType || !description || !location) {
      setError("Please fill in all required fields.");
      return;
    }

    const faultData = {
      fault_type: faultType,
      description: description,
      site_location: location,
    };

    try {
      await createFaultLog(faultData);
      setSuccess("Fault has been logged successfully!");
      setFaultType("");
      setDescription("");
      setLocation("");
      setSubmitted(false);
    } catch (err) {
      setError(err.message || "An unknown error occurred.");
    }
  };

  if (loading) {
    return <LoadingScreen icon="bi-exclamation-triangle" message="Loading Log Faults page..." />;
  }

  return (
    <div className="log-faults-container">
      <h2>Log a New Fault</h2>
      <form onSubmit={handleSubmit} className="log-faults-form" noValidate>
        <div className="form-group">
          <label htmlFor="faultType">Fault Type: </label>
          <select
            id="faultType"
            className={`form-select ${getValidationClass(faultType, true)}`}
            value={faultType}
            onChange={(e) => setFaultType(e.target.value)}
            required
          >
            <option value="">Select a fault type...</option>
            <option value="Equipment Failure">Equipment Failure</option>
            <option value="Safety Hazard">Safety Hazard</option>
            <option value="Material Shortage">Material Shortage</option>
          </select>
          {submitted && !faultType && <div className="invalid-feedback">Fault type is required.</div>}
        </div>

        <div className="form-group">
          <label htmlFor="description">Description: </label>
          <textarea
            id="description"
            className={`form-control ${getValidationClass(description, true)}`}
            rows="4"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          ></textarea>
          {submitted && !description && <div className="invalid-feedback">Description is required.</div>}
        </div>

        <div className="form-group">
          <label htmlFor="location">Location on Site: </label>
          <input
            id="location"
            className={`form-control ${getValidationClass(location, true)}`}
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            required
          />
          {submitted && !location && <div className="invalid-feedback">Location is required.</div>}
        </div>

        {error && <p className="error">{error}</p>}
        {success && <p className="success">{success}</p>}

        <button className="btn-submit" type="submit">
          Submit Fault Report
        </button>
      </form>
    </div>
  );
}
