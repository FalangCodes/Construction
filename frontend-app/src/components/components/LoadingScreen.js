'use client';

import React from 'react';

const LoadingScreen = ({ icon = "bi-hourglass-split", message = "Loading..." }) => {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center" style={{ height: "80vh" }}>
      <div
        className="spinner-border text-primary mb-3"
        role="status"
        style={{ width: "4rem", height: "4rem" }}
      >
        <span className="visually-hidden">Loading...</span>
      </div>
      <i className={`bi ${icon} text-primary`} style={{ fontSize: "2rem" }}></i>
      <p className="mt-2 fw-bold">{message}</p>
    </div>
  );
};

export default LoadingScreen;
