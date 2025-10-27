import React, { useState } from "react";
import "bootstrap/dist/css/bootstrap.min.css";

const HomePage: React.FC = () => {
  const [showSignupModal, setShowSignupModal] = useState(false);

  const openSignupModal = () => setShowSignupModal(true);
  const closeSignupModal = () => setShowSignupModal(false);

  const handleRoleSelect = (role: string) => {
    closeSignupModal();
    if (role === "client") {
      window.location.href = "../src/components/RegisterLoginReview.tsx";
    } else {
      window.location.href = "../src/components/RegisterPage.tsx";
    }
  };

  return (
    <div>
      {/* 🌍 Navbar */}
      <nav className="top-nav navbar navbar-expand-lg navbar-light bg-light shadow-sm">
        <div className="container">
          <a href="#" className="navbar-brand fw-bold text-primary">
            ServiceConnect
          </a>
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <a href="#" className="nav-link">
                Home
              </a>
            </li>
            <li className="nav-item">
              <a href="#speakers" className="nav-link">
                Speakers
              </a>
            </li>
            <li className="nav-item">
              <a href="#topics" className="nav-link">
                Topics
              </a>
            </li>
            <li className="nav-item">
              <a href="#locations" className="nav-link">
                Locations
              </a>
            </li>
          </ul>
          <div className="d-flex gap-2">
          
            <button
              className="btn btn-danger btn-sm"
              onClick={openSignupModal}
            >
              Sign Up
            </button>
          </div>
        </div>
      </nav>

      {/* 🏕 Hero Section */}
      <header id="home" className="text-center bg-light p-5">
        <div className="container">
          <h1 className="display-3 fw-bold text-primary">ServiceConnect</h1>
          <p className="lead">Where Clients Meet Trusted Technicians</p>
          <div className="mt-4">
            <button
              type="button"
              className="btn btn-lg btn-danger m-2"
              onClick={openSignupModal}
            >
              Sign Up
            </button>
         
          </div>
        </div>
      </header>

      {/* 🎤 Speakers Section */}
      <section id="speakers" className="text-center p-5 bg-white">
        <div className="container">
          <h2 className="display-6 mb-3">Meet Our Experts</h2>
          <button className="btn btn-primary btn-lg">Our Speakers</button>
        </div>
      </section>

      {/* 📚 Topics Section */}
      <section id="topics" className="text-center p-5 bg-light">
        <div className="container">
          <h2 className="display-6 mb-3">Learn Industry Practices</h2>
          <button className="btn btn-danger btn-lg">Explore Topics</button>
        </div>
      </section>

      {/* 📍 Locations Section */}
      <div id="locations" className="text-center p-5 bg-white">
        <div className="container">
          <h2 className="display-6 mb-3">Don’t Miss Out</h2>
          <button className="btn btn-primary btn-lg" onClick={openSignupModal}>
            Join Now
          </button>
        </div>
      </div>

      {/* ⚙️ Footer */}
      <footer className="text-center py-3 bg-dark text-light">
        <p className="mb-0">
          © {new Date().getFullYear()} ServiceConnect, All Rights Reserved
        </p>
      </footer>

      {/* 🪟 Signup Modal */}
      {showSignupModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog" role="document">
            <div className="modal-content border-0">
              <div className="modal-header bg-primary text-white">
                <h5 className="modal-title">Choose Signup Type</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={closeSignupModal}
                ></button>
              </div>
              <div className="modal-body text-center p-4">
                <p className="mb-4 fs-6">
                  Select your account type to continue:
                </p>
                <button
                  className="btn btn-primary w-100 mb-3"
                  onClick={() => handleRoleSelect("client")}
                >
                  Client Signup
                </button>
                <button
                  className="btn btn-outline-primary w-100"
                  onClick={() => handleRoleSelect("technician")}
                >
                  Technician Signup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HomePage;
