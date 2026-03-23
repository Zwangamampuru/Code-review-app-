/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  PhoneAuthProvider,
  signInWithCredential
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../library/firebase';
import { useNavigate } from 'react-router-dom';
import '../Style/AdminAuth.css';
import { FaEye, FaEyeSlash, FaUser, FaEnvelope, FaLock, FaPhone, FaShieldAlt, FaMobileAlt, FaGoogle, FaUserCog, FaComments, FaDatabase, FaArrowLeft, FaArrowRight, FaHome } from 'react-icons/fa';

interface AdminAuthProps {
  onAuthSuccess?: () => void;
}

interface AdminUser {
  _id?: string;
  name: string;
  surname: string;
  email: string;
  phone?: string;
  address?: string;
  password: string;
  role: string;
  permissions: string[];
  firebaseUid: string;
  chatAccess: boolean;
  chatRooms: string[];
  createdAt?: Date;
  lastLogin?: Date;
  isActive: boolean;
}

const AdminAuth: React.FC<AdminAuthProps> = ({ onAuthSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [address, setAddress] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [showPhoneVerification, setShowPhoneVerification] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const navigate = useNavigate();

  // MongoDB API URL
  const API_URL = 'http://localhost:5000';

  // Check for existing admin session on component mount
  useEffect(() => {
    const checkExistingSession = () => {
      const adminData = localStorage.getItem('admin');
      const firebaseToken = localStorage.getItem('firebaseToken');
      
      if (adminData && firebaseToken) {
        // Verify session is still valid
        verifyAdminSession(JSON.parse(adminData));
      }
    };

    checkExistingSession();
  }, []);

  const verifyAdminSession = async (adminData: any) => {
    try {
      const response = await fetch(`${API_URL}/api/admin/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ firebaseUid: adminData.firebaseUid }),
      });

      const data = await response.json();
      if (data.success) {
        // Session is valid, redirect to dashboard
        navigate('/adminDashboard');
      } else {
        // Clear invalid session
        localStorage.removeItem('admin');
        localStorage.removeItem('firebaseToken');
      }
    } catch (error) {
      console.error('Session verification failed:', error);
    }
  };

  const setupRecaptcha = () => {
    const recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      size: 'invisible',
      callback: () => {
        // reCAPTCHA solved
      },
    });

    return recaptchaVerifier;
  };

  // Register admin in MongoDB
  const registerAdminInMongoDB = async (adminData: AdminUser) => {
    try {
      const response = await fetch(`${API_URL}/api/admin/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(adminData),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to register admin in MongoDB');
      }

      return data.admin;
    } catch (error: any) {
      console.error('MongoDB registration error:', error);
      throw new Error(error.message || 'Registration failed');
    }
  };

  // Login admin in MongoDB
  const loginAdminInMongoDB = async (email: string) => {
    try {
      const response = await fetch(`${API_URL}/api/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email: email,
          password: password
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to login admin in MongoDB');
      }

      return data.admin;
    } catch (error: any) {
      console.error('MongoDB login error:', error);
      throw new Error(error.message || 'Login failed');
    }
  };

  const handleSuccess = (adminData: any, firebaseUid: string) => {
    // Store admin data in localStorage
    localStorage.setItem('admin', JSON.stringify({
      ...adminData,
      firebaseUid,
      chatAccess: adminData.chatAccess || true
    }));

    // Store Firebase token if available
    auth.currentUser?.getIdToken().then(token => {
      localStorage.setItem('firebaseToken', token);
    });

    // Store in sessionStorage for immediate access
    sessionStorage.setItem('adminSession', JSON.stringify({
      ...adminData,
      firebaseUid,
      timestamp: new Date().toISOString()
    }));

    // Call success callback
    onAuthSuccess?.();
    
    // Navigate to admin dashboard
    navigate('/adminDashboard');
  };

  const handlePhoneAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!phoneNumber) {
      setError('Phone number is required');
      return;
    }

    setLoading(true);
    try {
      const recaptchaVerifier = setupRecaptcha();
      const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;
      
      const confirmationResult = await signInWithPhoneNumber(auth, formattedPhone, recaptchaVerifier);
      setVerificationId(confirmationResult.verificationId);
      setShowPhoneVerification(true);
      setError('');
    } catch (err: any) {
      console.error('Phone auth error:', err);
      setError(err.message || 'Failed to send verification code');
    } finally {
      setLoading(false);
    }
  };

  const verifyPhoneCode = async () => {
    if (!verificationId || !verificationCode) {
      setError('Verification code is required');
      return;
    }

    setLoading(true);
    try {
      const credential = PhoneAuthProvider.credential(verificationId, verificationCode);
      const userCredential = await signInWithCredential(auth, credential);
      const firebaseUid = userCredential.user.uid;
      const userEmail = userCredential.user.email || `${phoneNumber}@phone.admin`;
      
      // Try to login to MongoDB with Firebase UID
      try {
        const response = await fetch(`${API_URL}/api/admin/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ 
            email: userEmail,
            firebaseUid: firebaseUid
          }),
        });

        const data = await response.json();
        
        if (response.ok) {
          // Login successful
          const mongoAdmin = data.admin;
          
          // Store in Firebase Firestore
          await setDoc(doc(db, 'admins', firebaseUid), {
            ...mongoAdmin,
            lastLogin: new Date().toISOString(),
            phoneNumber: userCredential.user.phoneNumber || phoneNumber,
          }, { merge: true });

          handleSuccess(mongoAdmin, firebaseUid);
        } else {
          // Register new admin
          const adminData: AdminUser = {
            name: `Admin-${Date.now().toString().slice(-4)}`,
            surname: 'User',
            email: userEmail,
            phone: phoneNumber,
            password: '', // Empty password for phone auth
            address: '',
            role: 'admin',
            permissions: ['view_chats', 'manage_chats', 'view_users', 'manage_users'],
            firebaseUid,
            chatAccess: true,
            chatRooms: ['general', 'support', 'emergency'],
            isActive: true
          };

          const newAdmin = await registerAdminInMongoDB(adminData);
          
          // Store in Firebase Firestore
          await setDoc(doc(db, 'admins', firebaseUid), {
            ...newAdmin,
            lastLogin: new Date().toISOString(),
          }, { merge: true });

          handleSuccess(newAdmin, firebaseUid);
        }
      } catch (mongoError) {
        // MongoDB error - still proceed with Firebase
        const adminData: AdminUser = {
          name: `Admin-${Date.now().toString().slice(-4)}`,
          surname: 'User',
          email: userEmail,
          phone: phoneNumber,
          password: '',
          address: '',
          role: 'admin',
          permissions: ['view_chats', 'manage_chats', 'view_users', 'manage_users'],
          firebaseUid,
          chatAccess: true,
          chatRooms: ['general', 'support', 'emergency'],
          isActive: true
        };

        // Store in Firebase Firestore only
        await setDoc(doc(db, 'admins', firebaseUid), {
          ...adminData,
          lastLogin: new Date().toISOString(),
        }, { merge: true });

        handleSuccess(adminData, firebaseUid);
      }

    } catch (err: any) {
      console.error('Verification error:', err);
      setError('Invalid verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Validation for registration
    if (!isLogin) {
      if (!name.trim()) {
        setError('Name is required for admin registration');
        return;
      }
      if (!surname.trim()) {
        setError('Surname is required for admin registration');
        return;
      }
      if (!email.trim()) {
        setError('Email is required');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match');
        return;
      }
    }

    // Validation for login
    if (isLogin) {
      if (!email.trim()) {
        setError('Email is required');
        return;
      }
      if (!password) {
        setError('Password is required');
        return;
      }
    }

    setLoading(true);
    try {
      if (isLogin) {
        // Admin login - Try MongoDB first
        try {
          const mongoAdmin = await loginAdminInMongoDB(email);
          
          // Also try to login with Firebase
          try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const firebaseUid = userCredential.user.uid;
            
            // Store in Firebase Firestore
            await setDoc(doc(db, 'admins', firebaseUid), {
              ...mongoAdmin,
              lastLogin: new Date().toISOString(),
            }, { merge: true });

            handleSuccess(mongoAdmin, firebaseUid);
          } catch (firebaseError) {
            // If Firebase fails, still use MongoDB login
            handleSuccess(mongoAdmin, mongoAdmin.firebaseUid || '');
          }
        } catch (mongoError) {
          // If MongoDB login fails, try Firebase directly
          const userCredential = await signInWithEmailAndPassword(auth, email, password);
          const firebaseUid = userCredential.user.uid;
          
          // Create admin data from Firebase
          const adminData: AdminUser = {
            name: 'Admin',
            surname: 'User',
            email: email,
            phone: '',
            address: '',
            password: password,
            firebaseUid: firebaseUid,
            role: 'admin',
            permissions: ['view_chats', 'view_users'],
            chatAccess: true,
            chatRooms: ['general'],
            isActive: true
          };
          
          try {
            // Register in MongoDB
            const newAdmin = await registerAdminInMongoDB(adminData);
            
            // Store in Firebase Firestore
            await setDoc(doc(db, 'admins', firebaseUid), {
              ...newAdmin,
              lastLogin: new Date().toISOString(),
            }, { merge: true });

            handleSuccess(newAdmin, firebaseUid);
          } catch (registerError) {
            // If MongoDB registration fails, just use Firebase
            await setDoc(doc(db, 'admins', firebaseUid), {
              ...adminData,
              lastLogin: new Date().toISOString(),
            }, { merge: true });

            handleSuccess(adminData, firebaseUid);
          }
        }

      } else {
        // Admin registration - Create in MongoDB first
        const adminData: AdminUser = {
          name: name,
          surname: surname,
          email: email,
          phone: phoneNumber || '',
          address: address || '',
          password: password,
          role: 'admin',
          permissions: [
            'view_chats', 
            'manage_chats', 
            'view_users', 
            'send_messages',
            'delete_messages',
            'block_users'
          ],
          firebaseUid: '',
          chatAccess: true,
          chatRooms: ['general', 'support', 'admin_chat'],
          isActive: true
        };

        // Register in MongoDB
        const newAdmin = await registerAdminInMongoDB(adminData);
        
        // Now register in Firebase
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const firebaseUid = userCredential.user.uid;
        
        // Update MongoDB with Firebase UID
        try {
          const updateResponse = await fetch(`${API_URL}/api/admin/${newAdmin._id}/update-firebase`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ firebaseUid: firebaseUid }),
          });
          
          const updateData = await updateResponse.json();
          
          if (!updateResponse.ok) {
            console.warn('Failed to update Firebase UID in MongoDB:', updateData.error);
          }
        } catch (updateError) {
          console.warn('Could not update Firebase UID:', updateError);
        }
        
        // Store in Firebase Firestore
        await setDoc(doc(db, 'admins', firebaseUid), {
          ...newAdmin,
          firebaseUid: firebaseUid,
          createdAt: new Date().toISOString(),
          lastLogin: new Date().toISOString(),
        }, { merge: true });

        handleSuccess({ ...newAdmin, firebaseUid: firebaseUid }, firebaseUid);
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      
      // Handle Firebase errors
      if (err.code === 'auth/email-already-in-use') {
        setError('Email already exists. Please use a different email or login.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Invalid email address.');
      } else if (err.code === 'auth/weak-password') {
        setError('Password is too weak. Use at least 6 characters.');
      } else if (err.code === 'auth/user-not-found') {
        setError('No admin account found with this email.');
      } else if (err.code === 'auth/wrong-password') {
        setError('Incorrect password. Please try again.');
      } else if (err.message.includes('Failed to login')) {
        // MongoDB login failed
        if (isLogin) {
          setError('Admin account not found. Please register first.');
        } else {
          setError('Registration failed. Please try again.');
        }
      } else if (err.message.includes('Email already registered')) {
        setError('Email already registered. Please login instead.');
      } else {
        setError(err.message || 'Authentication failed. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError('');
    setLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const firebaseUid = userCredential.user.uid;
      const userEmail = userCredential.user.email || '';
      
      // Try to login to MongoDB with Firebase UID
      try {
        const response = await fetch(`${API_URL}/api/admin/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ 
            email: userEmail,
            firebaseUid: firebaseUid
          }),
        });

        const data = await response.json();
        
        if (response.ok) {
          // Login successful
          const mongoAdmin = data.admin;
          
          // Update Firebase
          await setDoc(doc(db, 'admins', firebaseUid), {
            ...mongoAdmin,
            lastLogin: new Date().toISOString(),
            provider: 'google'
          }, { merge: true });

          handleSuccess(mongoAdmin, firebaseUid);
        } else {
          // Register new admin in MongoDB
          const adminData: AdminUser = {
            name: userCredential.user.displayName?.split(' ')[0] || 'Google',
            surname: userCredential.user.displayName?.split(' ')[1] || 'Admin',
            email: userEmail,
            phone: userCredential.user.phoneNumber || '',
            address: '',
            password: '',
            role: 'admin',
            permissions: ['view_chats', 'manage_chats', 'view_users'],
            firebaseUid,
            chatAccess: true,
            chatRooms: ['general', 'google_admins'],
            isActive: true
          };

          const newAdmin = await registerAdminInMongoDB(adminData);
          
          // Store in Firebase Firestore
          await setDoc(doc(db, 'admins', firebaseUid), {
            ...newAdmin,
            lastLogin: new Date().toISOString(),
            provider: 'google'
          }, { merge: true });

          handleSuccess(newAdmin, firebaseUid);
        }

      } catch (mongoError) {
        // MongoDB error - just use Firebase
        const adminData = {
          name: userCredential.user.displayName?.split(' ')[0] || 'Google',
          surname: userCredential.user.displayName?.split(' ')[1] || 'Admin',
          email: userEmail,
          phone: userCredential.user.phoneNumber || '',
          address: '',
          password: '',
          role: 'admin',
          permissions: ['view_chats', 'manage_chats', 'view_users'],
          firebaseUid,
          chatAccess: true,
          chatRooms: ['general', 'google_admins'],
          isActive: true
        };
        
        await setDoc(doc(db, 'admins', firebaseUid), {
          ...adminData,
          lastLogin: new Date().toISOString(),
          provider: 'google'
        }, { merge: true });

        handleSuccess(adminData, firebaseUid);
      }

    } catch (err: any) {
      console.error('Google auth error:', err);
      setError(err.message || 'Google authentication failed');
      setLoading(false);
    }
  };

  const handleSocialLogin = (platform: string) => {
    alert(`${platform} login coming soon!`);
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setError('');
    setName('');
    setSurname('');
    setAddress('');
    setPhoneNumber('');
    setPassword('');
    setConfirmPassword('');
    setVerificationCode('');
    setShowPhoneVerification(false);
    setVerificationId(null);
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  return (
    <div className="admin-auth-container">
      <div className="container">
        {/* Left Panel - Login/Signup Form */}
        <div className="login">
          <div className="login-content">
            <h1>{isLogin ? 'Admin Log in' : 'Admin Sign Up'}</h1>
            <p className="subtitle">
              {isLogin 
                ? 'Enter your credentials to access the admin dashboard'
                : 'Create a new admin account with elevated privileges'}
            </p>
            
            {showPhoneVerification ? (
              // Phone Verification Form
              <div className="phone-verification">
                <h3>Verify Phone Number</h3>
                <p>Enter the verification code sent to {phoneNumber}</p>
                
                <div className="input-with-icon">
                  <FaMobileAlt className="input-icon" />
                  <input
                    type="text"
                    placeholder="Verification Code"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    disabled={loading}
                    maxLength={6}
                    className="verification-input"
                  />
                </div>
                
                {error && <div className="error-message">{error}</div>}
                
                <div className="verification-buttons">
                  <button 
                    type="button" 
                    onClick={verifyPhoneCode}
                    disabled={loading || !verificationCode}
                    className="primary-btn"
                  >
                    {loading ? 'Verifying...' : 'Verify Code'}
                  </button>
                  <button 
                    type="button" 
                    className="secondary-btn"
                    onClick={() => setShowPhoneVerification(false)}
                    disabled={loading}
                  >
                    Back
                  </button>
                </div>
              </div>
            ) : (
              // Main Auth Form
              <>
                {/* Google Sign-in Button */}
                <div className="google-signin-container">
                  <button 
                    type="button" 
                    className="google-signin-btn"
                    onClick={handleGoogleAuth}
                    disabled={loading}
                  >
                    <FaGoogle />
                    <span>Continue with Google</span>
                  </button>
                </div>

                <div className="divider">
                  <span>Or continue with email</span>
                </div>

                <form onSubmit={handleEmailAuth}>
                  {!isLogin && (
                    <>
                      <div className="name-fields">
                        <div className="input-with-icon">
                          <FaUser className="input-icon" />
                          <input
                            type="text"
                            placeholder="First Name *"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required={!isLogin}
                            disabled={loading}
                          />
                        </div>
                        <div className="input-with-icon">
                          <FaUser className="input-icon" />
                          <input
                            type="text"
                            placeholder="Surname *"
                            value={surname}
                            onChange={(e) => setSurname(e.target.value)}
                            required={!isLogin}
                            disabled={loading}
                          />
                        </div>
                      </div>
                      
                      <div className="input-with-icon">
                        <FaHome className="input-icon" />
                        <input
                          type="text"
                          placeholder="Address (optional)"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          disabled={loading}
                        />
                      </div>
                      
                      <div className="input-with-icon">
                        <FaPhone className="input-icon" />
                        <input
                          type="tel"
                          placeholder="Phone Number (optional)"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          disabled={loading}
                        />
                      </div>
                    </>
                  )}
                  
                  <div className="input-with-icon">
                    <FaEnvelope className="input-icon" />
                    <input
                      type="email"
                      placeholder="Email *"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={loading}
                    />
                  </div>
                  
                  <div className="input-with-icon">
                    <FaLock className="input-icon" />
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Password * (min 6 characters)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      disabled={loading}
                    />
                    <button 
                      type="button" 
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      disabled={loading}
                    >
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                  
                  {!isLogin && (
                    <div className="input-with-icon">
                      <FaLock className="input-icon" />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm Password *"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required={!isLogin}
                        disabled={loading}
                      />
                      <button 
                        type="button" 
                        className="password-toggle"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        disabled={loading}
                      >
                        {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                  )}
                  
                  {isLogin && (
                    <div className="form-options">
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          disabled={loading}
                        />
                        <span>Remember me</span>
                      </label>
                      <a href="#" onClick={(e) => {
                        e.preventDefault();
                        setError('Password reset feature coming soon!');
                      }} className="forgot-password">
                        Forgot password?
                      </a>
                    </div>
                  )}
                  
                  {error && <div className="error-message">{error}</div>}
                  
                  <button type="submit" disabled={loading} className="submit-btn">
                    {loading ? (
                      <span className="loading-text">
                        <i className="fas fa-spinner fa-spin"></i> Processing...
                      </span>
                    ) : (
                      isLogin ? 'Log in to Dashboard' : 'Create Admin Account'
                    )}
                  </button>
                </form>

                {/* Phone Login Option */}
                {isLogin && (
                  <>
                    <div className="divider">
                      <span>Or sign in with phone</span>
                    </div>
                    
                    <form onSubmit={handlePhoneAuth} className="phone-login-form">
                      <div className="phone-input-group">
                        <div className="input-with-icon">
                          <FaPhone className="input-icon" />
                          <input
                            type="tel"
                            placeholder="Phone Number (e.g., +1234567890)"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            disabled={loading}
                            required
                          />
                        </div>
                        <button type="submit" disabled={loading || !phoneNumber} className="phone-send-btn">
                          {loading ? 'Sending...' : 'Send Code'}
                        </button>
                      </div>
                    </form>
                    <div id="recaptcha-container"></div>
                  </>
                )}
              </>
            )}
            
            <div className="toggle-mode">
              {isLogin ? "Don't have an admin account?" : "Already have an admin account?"}
              <button type="button" onClick={toggleMode} className="toggle-btn">
                {isLogin ? 'Sign Up here' : 'Log in here'}
              </button>
            </div>
            
            <div className="copyright">
              &copy; {new Date().getFullYear()} Admin Panel | Secure Authentication
            </div>
          </div>
        </div>
        
        {/* Right Panel - Welcome Message */}
        <div className="register">
          <div className="register-content">
            <div className="admin-icon">
              <FaShieldAlt />
            </div>
            <h2>{isLogin ? 'Welcome Back!' : 'Join Our Admin Team!'}</h2>
            <p className="welcome-text">
              {isLogin 
                ? 'Access your admin dashboard to manage users, monitor emergencies, and control platform settings.'
                : 'Create an admin account to get access to powerful management tools, analytics, and emergency response systems.'}
            </p>
            <div className="auth-features">
              <div className="feature">
                <div className="feature-icon">
                  <FaShieldAlt />
                </div>
                <div className="feature-text">
                  <h4>Secure Authentication</h4>
                  <p>Multi-factor auth & encryption</p>
                </div>
              </div>
              <div className="feature">
                <div className="feature-icon">
                  <FaMobileAlt />
                </div>
                <div className="feature-text">
                  <h4>Phone Verification</h4>
                  <p>Secure SMS verification</p>
                </div>
              </div>
              <div className="feature">
                <div className="feature-icon">
                  <FaGoogle />
                </div>
                <div className="feature-text">
                  <h4>Google Sign-in</h4>
                  <p>One-click authentication</p>
                </div>
              </div>
              <div className="feature">
                <div className="feature-icon">
                  <FaUserCog />
                </div>
                <div className="feature-text">
                  <h4>Admin Privileges</h4>
                  <p>Full system control</p>
                </div>
              </div>
              <div className="feature">
                <div className="feature-icon">
                  <FaComments />
                </div>
                <div className="feature-text">
                  <h4>Chat Access</h4>
                  <p>Real-time communication</p>
                </div>
              </div>
              <div className="feature">
                <div className="feature-icon">
                  <FaDatabase />
                </div>
                <div className="feature-text">
                  <h4>MongoDB + Firebase</h4>
                  <p>Dual database system</p>
                </div>
              </div>
            </div>
            <button className="switch-btn" onClick={toggleMode}>
              <span>{isLogin ? 'Create New Account' : 'Login to Existing Account'}</span>
              {isLogin ? <FaArrowRight /> : <FaArrowLeft />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAuth;