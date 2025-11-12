"use client";
import React, { useEffect, useRef, useState } from "react";
import "./maintain-gallery.css";
import "../admin.css";

export default function MaintainGalleryPage() {
  const [images, setImages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);

  const fileInputRef = useRef(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const timer = setTimeout(() => {
      setImages([
        "/images/construction_site_1.jpg",
        "/images/construction_site_2.jpg",
        "/images/construction_site_3.jpg",
        "/images/construction_site_4.jpg",
        "/images/construction_site_5.jpg",
        "/images/construction_site_6.jpg",
        "/images/construction_site_7.jpg",
        "/images/construction_site_8.jpg",
        "/images/construction_site_9.jpg",
      ]);
      setIsLoading(false);
    }, 1000);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setImages((prev) => [...prev, reader.result]);
    };
    reader.readAsDataURL(file);
  };

  const triggerFileInput = () => {
    fileInputRef.current.click();
  };

  if (isLoading || !isOnline) {
    return (
      <div
        className="d-flex flex-column align-items-center justify-content-center"
        style={{ height: "80vh" }}
      >
        <div
          className="spinner-border text-primary mb-3"
          role="status"
          style={{ width: "3rem", height: "3rem" }}
        >
          <span className="visually-hidden">Loading...</span>
        </div>
        <span style={{ fontSize: "2rem" }}><i className="bi bi-camera2 text-primary"></i></span>
        <p className="mt-2 fw-bold">
          {isOnline
            ? "constructing..."
            : "🚫 No network connection. Please reconnect..."}
        </p>
      </div>
    );
  }

  return (
    <div className="mainContainer py-5">
      <div className="mb-4">
        <h1
          className="fw-bold header-text"
          style={{
            borderBottom: "2px solid #dee2e6",
            paddingBottom: "10px",
          }}
        >
          Manage Gallery
        </h1>
      </div>

      <div className="row galleryButtons" style={{ marginLeft: "150px" }}>
        <div className="col">
          <div className="d-flex mb-4 flex-wrap gap-2">
            <div style={{ marginTop: "10px" }}>
              <p className="text-muted mb-0 me-3">
                Add or remove images from your gallery:
              </p>
            </div>
            <button
              className="btn btn-primary px-4 shadow-sm action-btn me-2 addImageBtn"
              onClick={triggerFileInput}
            >
              <i className="bi bi-plus-circle me-2"></i>Add Image
            </button>

            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handleImageChange}
              style={{ display: "none" }}
            />

            <button className="btn btn-outline-danger px-4 shadow-sm action-btn">
              <i className="bi bi-trash me-2"></i>Remove Image
            </button>
          </div>
        </div>
      </div>

      <div className="row g-4">
        {images.map((src, index) => (
          <div className="col-md-4" key={index}>
            <div className="card shadow-sm card-wrapper">
              <img
                src={src}
                alt={`Gallery Image ${index + 1}`}
                className="card-img-top gallery-image"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
