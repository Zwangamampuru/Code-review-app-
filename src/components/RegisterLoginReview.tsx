import React, { useState } from "react";
import { GoogleOAuthProvider, GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import {jwtDecode} from "jwt-decode";
import "../Style/AuthenStyle.css";

interface DecodedToken {
  name: string;
  email: string;
  picture: string;
}

const GOOGLE_CLIENT_ID = "306014032949-bmbp6unhsi688bmqr2sl2m27hp90d8v4.apps.googleusercontent.com";

const AuthPage: React.FC = () => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({ email: false, password: false });
  const [user, setUser] = useState<DecodedToken | null>(null);

  const validate = () => {
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const passwordValid = password.length >= 6;

    setErrors({
      email: !emailValid,
      password: !passwordValid,
    });

    if (emailValid && passwordValid) {
      alert(isSignUp ? "✅ Signed up successfully!" : "✅ Logged in successfully!");
    } else {
      alert("⚠️ Please correct the highlighted fields.");
    }
  };

  const handleGoogleSuccess = (credentialResponse: CredentialResponse) => {
    if (credentialResponse.credential) {
      const decoded: DecodedToken = jwtDecode(credentialResponse.credential);
      setUser(decoded);
      alert(`✅ Google Login Successful! Welcome ${decoded.name}`);
    }
  };

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <div className="auth-bg">
        <div className="auth-glass">
          <h1>{isSignUp ? "Sign Up" : "Login"}</h1>

          {user ? (
            <div className="user-info">
              <img src={user.picture} alt={user.name} />
              <h3>{user.name}</h3>
              <p>{user.email}</p>
            </div>
          ) : (
            <>
              <input
                type="email"
                placeholder="Email"
                className={`auth-input ${errors.email ? "error" : !errors.email && email ? "success" : ""}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <input
                type="password"
                placeholder="Password"
                className={`auth-input ${errors.password ? "error" : !errors.password && password ? "success" : ""}`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <button className="auth-btn" onClick={validate}>
                {isSignUp ? "Sign Up" : "Login"}
              </button>

              <div className="google-btn">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => alert("❌ Google Login Failed")}
                />
              </div>

              <p className="auth-link" onClick={() => setIsSignUp(!isSignUp)}>
                {isSignUp
                  ? "Already have an account? Login"
                  : "Don't have an account? Sign Up"}
              </p>
            </>
          )}
        </div>
      </div>
    </GoogleOAuthProvider>
  );
};

export default AuthPage;
