"use client";
import React, { useState } from "react";
import useSWR from "swr";
import { useRouter } from "next/navigation";
import styles from "./Profile.css";
import { fetchProfile, changePassword } from "@/lib/api/profile";

const InitialsAvatar = ({ firstName, lastName }) => {
  const initials = `${firstName?.charAt(0) || ""}${
    lastName?.charAt(0) || ""
  }`.toUpperCase();

  const hashCode = (str) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return hash;
  };

  const intToRGB = (i) => {
    const c = (i & 0x00ffffff).toString(16).toUpperCase();
    return "00000".substring(0, 6 - c.length) + c;
  };

  const color = `#${intToRGB(hashCode(firstName || ""))}`;

  return (
    <div className="initials-avatar" style={{ backgroundColor: color }}>
      <span>{initials}</span>
    </div>
  );
};

export default function ProfilePage() {
  const { data: user, error, isLoading } = useSWR("profile", fetchProfile);
  const router = useRouter();

  const [showModal, setShowModal] = useState(false);
  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [modalError, setModalError] = useState("");
  const [modalSuccess, setModalSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handlePasswordChange = (e) => {
    setPasswords({ ...passwords, [e.target.name]: e.target.value });
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setModalError("");
    setModalSuccess("");

    if (passwords.new_password !== passwords.confirm_password) {
      setModalError("New passwords do not match.");
      return;
    }

    setIsSaving(true);
    try {
      const data = await changePassword({
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });

      setModalSuccess(data.message);
      setTimeout(() => {
        router.push("/login");
      }, 2000);
    } catch (err) {
      setModalError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading)
    return (
      <div className="container mt-5">
        <h2>Loading Profile...</h2>
      </div>
    );
  if (error)
    return (
      <div className="container mt-5">
        <div className="alert alert-danger">Failed to load profile data.</div>
      </div>
    );

  return (
    <div className="container-fluid profile-page py-5">
      <h1
        className="fw-bold mb-4 "
        style={{
          borderBottom: "2px solid #dee2e6",
          paddingBottom: "10px",
          marginTop: "30px",
        }}
      >
        Profile
      </h1>
      <div className="card shadow-sm">
        <div className="card-body">
          <div className="row align-items-center">
            <div className="col-12 col-md-3 text-center mb-4 mb-md-0">
              <InitialsAvatar
                firstName={user?.manager_name}
                lastName={user?.manager_surname}
              />
              <h4 className="mt-3">
                {user?.manager_name} {user?.manager_surname}
              </h4>
              <p className="text-muted">{user?.role}</p>
            </div>
            <div className="col-12 col-md-9">
              <h5>Profile Details</h5>
              <hr />
              <div className="row">
                <div className="col-sm-4">
                  <p className="mb-0 fw-bold">Full Name</p>
                </div>
                <div className="col-sm-8">
                  <p className="text-muted mb-0">
                    {user?.manager_name} {user?.manager_surname}
                  </p>
                </div>
              </div>
              <hr />
              <div className="row">
                <div className="col-sm-4">
                  <p className="mb-0 fw-bold">Email</p>
                </div>
                <div className="col-sm-8">
                  <p className="text-muted mb-0">{user?.email}</p>
                </div>
              </div>
              <hr />
              <div className="row">
                <div className="col-sm-4">
                  <p className="mb-0 fw-bold">Manager ID</p>
                </div>
                <div className="col-sm-8">
                  <p className="text-muted mb-0">{user?.manager_id}</p>
                </div>
              </div>
              <hr />
              <div className="row">
                <div className="col-sm-4">
                  <p className="mb-0 fw-bold">Member Since</p>
                </div>
                <div className="col-sm-8">
                  <p className="text-muted mb-0">
                    {new Date(user?.date_joined).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <hr />
              <div className="profile-buttons mt-4">
                <div className="mt-4">
                  <button
                    className="btn btn-outline-primary"
                    onClick={() => setShowModal(true)}
                  >
                    Change Password
                  </button>
                </div>

                {showModal && (
                  <div
                    className="modal show"
                    tabIndex="-1"
                    style={{
                      display: "block",
                      backgroundColor: "rgba(0,0,0,0.5)",
                    }}
                  >
                    <div className="modal-dialog modal-dialog-centered">
                      <div className="modal-content">
                        <div className="modal-header bg-primary">
                          <h5 className="modal-title">Change Password</h5>
                          <button
                            type="button"
                            className="btn-close"
                            onClick={() => setShowModal(false)}
                          ></button>
                        </div>
                        <form onSubmit={handlePasswordSubmit} noValidate>
                          <div className="modal-body">
                            {modalError && (
                              <div className="alert alert-danger">
                                {modalError}
                              </div>
                            )}
                            {modalSuccess && (
                              <div className="alert alert-success">
                                {modalSuccess}
                              </div>
                            )}

                            <div className="mb-3">
                              <label className="form-label">
                                Current Password
                              </label>
                              <input
                                type="password"
                                name="current_password"
                                className="form-control"
                                onChange={handlePasswordChange}
                                required
                              />
                            </div>

                            <div className="mb-3">
                              <label className="form-label">New Password</label>
                              <input
                                type="password"
                                name="new_password"
                                className="form-control"
                                onChange={handlePasswordChange}
                                required
                                minLength={8}
                              />
                            </div>

                            <div className="mb-3">
                              <label className="form-label">
                                Confirm New Password
                              </label>
                              <input
                                type="password"
                                name="confirm_password"
                                className={`form-control ${
                                  passwords.confirm_password &&
                                  passwords.new_password &&
                                  passwords.confirm_password !==
                                    passwords.new_password
                                    ? "is-invalid"
                                    : ""
                                }`}
                                onChange={handlePasswordChange}
                                required
                              />
                              <div className="invalid-feedback">
                                Passwords do not match.
                              </div>
                            </div>
                          </div>
                          <div className="modal-footer">
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={() => setShowModal(false)}
                            >
                              <i className="bi bi-x-circle-fill me-1"></i>Close
                            </button>
                            <button
                              type="submit"
                              className="btn btn-primary"
                              disabled={isSaving || modalSuccess}
                            >
                              {isSaving ? "Saving..." : "Save Changes"}
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
