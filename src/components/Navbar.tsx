import React from 'react';
import '../Style/Navbar.css';

interface NavbarProps {
  onSignUpClick: () => void;
  // Add other props here as needed
  // Example:
  // isLoggedIn?: boolean;
  // userName?: string;
}

const Navbar: React.FC<NavbarProps> = ({ onSignUpClick }) => {
  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-left">
          <div className="logo">
            <span className="logo-icon">🤝</span>
            <span className="logo-text">CommunityServe</span>
          </div>
        </div>
        
        <div className="navbar-right">
          <button 
            className="signup-btn"
            onClick={onSignUpClick}
          >
            Sign Up
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;