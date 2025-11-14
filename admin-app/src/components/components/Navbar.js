"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import "./Navbar.css";

export default function Navbar() {
  const pathname = usePathname();
  const isDashboard = pathname.startsWith("/dashboard");

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  useEffect(() => {
    // Dynamically import bootstrap JS on client
    import("bootstrap/dist/js/bootstrap.bundle.min.js").then((bootstrap) => {
      const collapseElement = document.getElementById("navbarSupportedContent");
      if (!collapseElement) return;

      // Initialize collapse
      const bsCollapse = new bootstrap.Collapse(collapseElement, { toggle: false });

      // Close collapse when link or sign-in button clicked
      const links = collapseElement.querySelectorAll(".nav-link, .signin-button");
      const handleClick = () => {
        if (window.innerWidth < 992) bsCollapse.hide();
      };
      links.forEach((link) => link.addEventListener("click", handleClick));

      // Cleanup
      return () => {
        links.forEach((link) => link.removeEventListener("click", handleClick));
      };
    });
  }, []);

  return (
    <div>
      <nav className="navbar navbar-expand-lg fixed-top shadow-sm bg-body-tertiary">
        <div className="container-fluid">
          <Link href="/" className="d-flex align-items-center text-decoration-none">
            <img src="/images/bbt_logo.png" alt="logo" className="img-fluid" width="40" height="38" />
            <span className="navbar-brand fw-bold ms-2">BBT GROUP</span>
          </Link>

          {!isDashboard && (
            <button
              className="navbar-toggler"
              type="button"
              data-bs-toggle="collapse"
              data-bs-target="#navbarSupportedContent"
              aria-controls="navbarSupportedContent"
              aria-expanded="false"
              aria-label="Toggle navigation"
            >
              <span className="navbar-toggler-icon"></span>
            </button>
          )}

          <div className="collapse navbar-collapse" id="navbarSupportedContent">
            {!isDashboard && (
              <>
                <ul className="navbar-nav me-auto mb-2 mb-lg-0">
                  <li className="nav-item">
                    <Link href="/#about" className="nav-link fw-bold">About</Link>
                  </li>
                  <li className="nav-item">
                    <Link href="/#services" className="nav-link fw-bold">Services</Link>
                  </li>
                  <li className="nav-item">
                    <Link href="/#gallery" className="nav-link fw-bold">Gallery</Link>
                  </li>
                  <li className="nav-item">
                    <Link href="/#FAQs" className="nav-link fw-bold">FAQs</Link>
                  </li>
                  <li className="nav-item">
                    <Link href="/#Contact_us" className="nav-link fw-bold">Contact</Link>
                  </li>
                </ul>

                {pathname === "/" && (
                  <div className="d-lg-none mt-3">
                    <Link href="/login" className="w-100">
                      <button className="signin-button btn w-100" type="button" style={{ borderColor: 'rgb(23, 110, 160)' }}>Admin SignIn</button>
                    </Link>
                  </div>
                )}
              </>
            )}
          </div>

          {!isDashboard && pathname === "/" && (
            <div className="d-none d-lg-flex">
              <Link href="/login">
                <button className="signin-button btn" type="button" style={{ borderColor: 'rgb(23, 110, 160)' }}>Admin SignIn</button>
              </Link>
            </div>
          )}

          {isDashboard && (
            <button
              className="logout-button btn ms-2"
              data-bs-toggle="modal"
              data-bs-target="#exampleModal"
              style={{ borderColor: 'rgba(207, 0, 0, 1)' }}
            >
              Sign Out
            </button>
          )}
        </div>
      </nav>

      <div className="modal fade" id="exampleModal" tabIndex="-1" aria-labelledby="exampleModalLabel" aria-hidden="true">
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Confirm Sign Out</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to sign out?</p>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">Close</button>
              <button type="button" className="btn btn-signout" onClick={handleLogout}>Sign out</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
