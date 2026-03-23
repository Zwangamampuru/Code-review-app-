import React from 'react';
import '../Style/SignUp.css';

interface SignUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRoleSelect: (role: "client" | "admin") => void;
}

const SignUpModal: React.FC<SignUpModalProps> = ({ isOpen, onClose, onRoleSelect }) => {
  if (!isOpen) return null;

  const handleSignUp = (userType: "client" | "admin") => {
    alert(`Signing up as: ${userType}`);
    // Call the onRoleSelect prop to navigate
    onRoleSelect(userType);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}>×</button>
        
        <h2 className="modal-title">Choose Your Account Type</h2>
        <p className="modal-subtitle">Select how you want to use our community service platform</p>
        
        <div className="user-type-cards">
          <div className="user-type-card" onClick={() => handleSignUp('client')}>
            <div className="card-icon">👤</div>
            <h3>Client</h3>
            <p>I want to find volunteer opportunities and track my service hours</p>
            <ul className="features-list">
              <li>Browse volunteer opportunities</li>
              <li>Track service hours</li>
              <li>Connect with organizations</li>
              <li>Get achievements</li>
            </ul>
            <button className="select-btn client-btn">Sign Up as Client</button>
          </div>
          
          <div className="user-type-card" onClick={() => handleSignUp('admin')}>
            <div className="card-icon">⚙️</div>
            <h3>Administrator</h3>
            <p>I represent an organization and want to manage volunteer activities</p>
            <ul className="features-list">
              <li>Post volunteer opportunities</li>
              <li>Manage volunteers</li>
              <li>Track organization impact</li>
              <li>Generate reports</li>
            </ul>
            <button className="select-btn admin-btn">Sign Up as Administrator</button>
          </div>
        </div>
        
        <div className="modal-footer">
          <p className="already-account">
            Already have an account? <a href="#login">Log in here</a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignUpModal;