/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from "react";
import "../Style/AuthenStyle.css";
import { useNavigate } from "react-router-dom";
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signInWithPopup,
  GoogleAuthProvider,
  type User 
} from "firebase/auth";
import { auth, db } from "../library/firebase";
import { toast } from "react-toastify";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { useUserStore } from "../library/userStore";

// Import icons
import { 
  FaGoogle, 
  FaEye, 
  FaEyeSlash, 
  FaUser, 
  FaEnvelope, 
  FaLock, 
  FaPhone, 
  FaHome,
  FaShieldAlt,
  FaMobileAlt,
  FaUserCog,
  FaComments,
  FaDatabase,
  FaArrowRight,
  FaArrowLeft
} from "react-icons/fa";

interface FormData {
  name: string;
  surname: string;
  address: string;
  phone: string;
  email: string;
  password: string;
}

// Define types for login responses
interface MongoLoginResult {
  success: true;
  data: any;
  error?: undefined;
}

interface MongoLoginError {
  success: false;
  error: string;
  data?: undefined;
}

type MongoLoginResponse = MongoLoginResult | MongoLoginError;

interface FirebaseLoginResult {
  success: true;
  user: User;
  error?: undefined;
  code?: undefined;
}

interface FirebaseLoginError {
  success: false;
  error: any;
  code: any;
  user?: undefined;
}

type FirebaseLoginResponse = FirebaseLoginResult | FirebaseLoginError;

function RegisterLoginReview() {
  const nav = useNavigate();
  const [isSignUp, setIsSignUp] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    name: "",
    surname: "",
    address: "",
    phone: "",
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { createUserDocument } = useUserStore();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const createFirebaseUser = async (uid: string, userData: any) => {
    try {
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);
      
      if (!userSnap.exists()) {
        await setDoc(userRef, {
          email: userData.email,
          username: `${userData.name || ''} ${userData.surname || ''}`.trim(),
          name: userData.name || '',
          surname: userData.surname || '',
          phone: userData.phone || '',
          address: userData.address || '',
          avatar: '/default-avatar.png',
          role: 'user', // IMPORTANT: Set as regular user, NOT admin
          blocked: [],
          createdAt: new Date().toISOString(),
          isActive: true,
          lastLogin: new Date().toISOString(),
          isAdmin: false, // Explicitly mark as not admin
          userType: 'client' // Mark as client
        });
        console.log("✅ Created Firestore user document for client:", userData.email);
      } else {
        await setDoc(userRef, {
          lastLogin: new Date().toISOString()
        }, { merge: true });
        console.log("✅ Updated last login for client:", userData.email);
      }
    } catch (error) {
      console.error('❌ Error creating/updating Firebase user:', error);
      throw error;
    }
  };

  const handleMongoDBLogin = async (email: string, password: string): Promise<MongoLoginResponse> => {
    try {
      console.log("🔐 Attempting MongoDB CLIENT login for:", email);
      
      const response = await fetch('http://localhost:5000/login', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          email: email,
          password: password
        })
      });

      const data = await response.json();
      
      if (response.ok) {
        console.log("✅ MongoDB CLIENT login successful:", data.client);
        return {
          success: true,
          data: data.client
        };
      } else {
        console.log("❌ MongoDB CLIENT login failed:", data.error);
        return {
          success: false,
          error: data.error || 'Login failed'
        };
      }
    } catch (error: any) {
      console.error("❌ MongoDB login error:", error.message);
      return {
        success: false,
        error: error.message || 'MongoDB connection failed'
      };
    }
  };

  const handleFirebaseLogin = async (email: string, password: string): Promise<FirebaseLoginResponse> => {
    try {
      console.log("🔥 Attempting Firebase login for CLIENT:", email);
      
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      console.log("✅ Firebase login successful for CLIENT:", userCredential.user.uid);
      
      return {
        success: true,
        user: userCredential.user
      };
    } catch (error: any) {
      console.error("❌ Firebase login error:", error.code, error.message);
      return {
        success: false,
        error: error,
        code: error.code
      };
    }
  };

const checkUserExistsInMongoDB = async (email: string): Promise<{exists: boolean, isAdmin?: boolean}> => {
  try {
    console.log("🔍 Checking if user exists:", email);
    
    // FIRST: Check if user exists in ClientAdmin collection (clients)
    const clientCheckResponse = await fetch(`http://localhost:5000/api/user/by-email/${email}`);
    
    if (clientCheckResponse.ok) {
      console.log("✅ User found in CLIENT collection");
      return { exists: true, isAdmin: false };
    }
    
    // SECOND: If not found in clients, check if user exists in Admin collection
    try {
      const adminCheckResponse = await fetch(`http://localhost:5000/api/admin/by-email/${email}`);
      if (adminCheckResponse.ok) {
        console.log("⚠️ User found in ADMIN collection");
        return { exists: true, isAdmin: true };
      }
    } catch (adminError) {
      // Admin check failed, user is not admin
      console.log("❌ Admin check failed or user not admin");
    }
    
    // User not found in either collection
    console.log("❌ User not found in any collection");
    return { exists: false, isAdmin: false };
    
  } catch (error: any) {
    console.error("❌ Error checking MongoDB user:", error.message);
    return { exists: false, isAdmin: false };
  }
};

  const storeUserInLocalStorage = (userData: any, source: string) => {
    const userToStore = {
      id: userData.id || userData._id || userData.uid,
      email: userData.email,
      username: userData.username || `${userData.name || ''} ${userData.surname || ''}`.trim(),
      name: userData.name || '',
      surname: userData.surname || '',
      phone: userData.phone || '',
      address: userData.address || '',
      avatar: userData.avatar || '/default-avatar.png',
      firebaseUid: userData.uid || userData.firebaseUid || '',
      mongoId: userData._id || userData.mongoId || '',
      loginSource: source,
      lastLogin: new Date().toISOString(),
      isAdmin: false, // Always false for client users
      userType: 'client'
    };

    console.log(`💾 Storing CLIENT user data from ${source}:`, userToStore);
    localStorage.setItem('user', JSON.stringify(userToStore));
    return userToStore;
  };

  const handleGoogleAuth = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const firebaseUid = userCredential.user.uid;
      const userEmail = userCredential.user.email || '';
      
      console.log("🔐 Google auth successful for:", userEmail);
      
      // Check if user exists in MongoDB CLIENT collection
      const userCheck = await checkUserExistsInMongoDB(userEmail);
      
      if (!userCheck.exists) {
        // New Google user - register in MongoDB
        console.log("📝 Registering new Google user in MongoDB...");
        
        const userData = {
          name: userCredential.user.displayName?.split(' ')[0] || 'Google',
          surname: userCredential.user.displayName?.split(' ')[1] || 'User',
          email: userEmail,
          phone: userCredential.user.phoneNumber || '',
          address: '',
          password: 'google_auth_' + Date.now(), // Random password for Google users
          firebaseUid: firebaseUid,
          imgUrl: userCredential.user.photoURL || ''
        };

        // Register in MongoDB
        const mongoResponse = await fetch('http://localhost:5000/register', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify(userData)
        });

        const mongoData = await mongoResponse.json();
        
        if (!mongoResponse.ok) {
          console.warn("⚠️ MongoDB registration failed for Google user, continuing with Firebase...");
        }

        // Create Firebase user document
        await createFirebaseUser(firebaseUid, {
          ...userData,
          avatar: userCredential.user.photoURL || '/default-avatar.png'
        });

        // Store user data
        storeUserInLocalStorage({
          ...userData,
          uid: firebaseUid,
          mongoId: mongoData.client?._id || '',
          avatar: userCredential.user.photoURL || '/default-avatar.png'
        }, 'google-registration');

        toast.success("🎉 Google registration successful!");
        nav("/dashboard");
        
      } else if (userCheck.isAdmin) {
        // User is an admin - redirect to admin login
        toast.error("❌ Admin accounts must login through the admin portal");
        setLoading(false);
        return;
      } else {
        // Existing Google user - login
        console.log("✅ Existing Google user found in MongoDB");
        
        // Get user data from MongoDB
        const mongoLoginResult = await handleMongoDBLogin(userEmail, 'dummy_password_for_google');
        
        let userData;
        if (mongoLoginResult.success) {
          userData = mongoLoginResult.data;
        } else {
          // Fallback to Firebase data
          userData = {
            email: userEmail,
            name: userCredential.user.displayName?.split(' ')[0] || 'Google',
            surname: userCredential.user.displayName?.split(' ')[1] || 'User',
            phone: userCredential.user.phoneNumber || '',
            address: '',
            avatar: userCredential.user.photoURL || '/default-avatar.png'
          };
        }
        
        // Update Firebase
        await createFirebaseUser(firebaseUid, userData);
        
        // Store user data
        storeUserInLocalStorage({
          ...userData,
          uid: firebaseUid,
          firebaseUid: firebaseUid
        }, 'google-login');

        toast.success("✅ Google login successful!");
        nav("/dashboard");
      }
      
    } catch (error: any) {
      console.error("❌ Google auth error:", error);
      toast.error(error.message || "Google authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isSignUp) {
        // ========== REGISTRATION FLOW ==========
        console.log("📝 Starting CLIENT registration for:", formData.email);
        
        // 1. First check if user exists in MongoDB (CLIENT collection)
        const checkUserResponse = await fetch('http://localhost:5000/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: formData.email,
            password: formData.password
          })
        });

        const checkUserData = await checkUserResponse.json();
        
        if (checkUserResponse.ok) {
          toast.error("Email already registered. Please login instead.");
          setLoading(false);
          return;
        }

        // 2. Also check if user exists as ADMIN (prevent admin emails for client registration)
        try {
          const adminCheckResponse = await fetch('http://localhost:5000/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: formData.email,
              password: 'dummy_check'
            })
          });

          if (adminCheckResponse.ok) {
            toast.error("This email is registered as admin. Please use admin portal.");
            setLoading(false);
            return;
          }
        } catch (adminError) {
          // Admin check failed, continue with client registration
        }

        // 3. Create user in Firebase Authentication
        console.log("🔥 Creating Firebase auth user for CLIENT...");
        const firebaseRes = await createUserWithEmailAndPassword(
          auth,
          formData.email,
          formData.password
        );

        console.log("✅ Firebase auth created for CLIENT:", firebaseRes.user.uid);

        // 4. Create user document in Firestore (as CLIENT)
        console.log("💾 Creating Firestore document for CLIENT...");
        await createFirebaseUser(firebaseRes.user.uid, formData);

        // 5. Create user in MongoDB CLIENT collection
        console.log("🗄️ Creating MongoDB CLIENT document...");
        const mongoResponse = await fetch('http://localhost:5000/register', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({
            name: formData.name,
            surname: formData.surname,
            email: formData.email,
            address: formData.address,
            phone: formData.phone,
            password: formData.password,
            firebaseUid: firebaseRes.user.uid
          })
        });

        const mongoData = await mongoResponse.json();

        if (!mongoResponse.ok) {
          console.error("❌ MongoDB CLIENT registration failed:", mongoData.error);
          toast.warning("Account created in Firebase but MongoDB failed. You may need to contact support.");
        }

        // 6. Store user data locally and redirect
        const userData = storeUserInLocalStorage({
          id: firebaseRes.user.uid,
          email: formData.email,
          name: formData.name,
          surname: formData.surname,
          phone: formData.phone,
          address: formData.address,
          firebaseUid: firebaseRes.user.uid,
          mongoId: mongoData.client?._id || ''
        }, 'registration');

        toast.success("🎉 Registration successful!");
        console.log("🚀 Redirecting CLIENT to dashboard...");
        nav("/dashboard");

      } else {
        // ========== LOGIN FLOW ==========
        console.log("🔐 Starting CLIENT login for:", formData.email);
        
        // FIRST: Check if user exists in MongoDB CLIENT collection (mandatory check)
        console.log("🔍 Mandatory MongoDB CLIENT existence check...");
        const userCheck = await checkUserExistsInMongoDB(formData.email);
        
        if (userCheck.isAdmin) {
          toast.error("❌ Admin accounts must login through admin portal");
          setLoading(false);
          return;
        }
        
        if (!userCheck.exists) {
          toast.error("User not registered. Please sign up first.");
          setLoading(false);
          return;
        }
        
        console.log("✅ CLIENT exists in MongoDB, proceeding with authentication...");
        
        let loginSuccessful = false;
        let userData: any = null;
        let loginSource = '';

        // STRATEGY 1: Try MongoDB CLIENT login with credentials
        console.log("🔄 Strategy 1: Trying MongoDB CLIENT login...");
        const mongoLoginResult = await handleMongoDBLogin(formData.email, formData.password);
        
        if (mongoLoginResult.success) {
          console.log("✅ MongoDB CLIENT login succeeded");
          
          // Now try Firebase login since MongoDB login succeeded
          try {
            const firebaseLoginResult = await handleFirebaseLogin(formData.email, formData.password);
            
            if (firebaseLoginResult.success && firebaseLoginResult.user) {
              // Both MongoDB and Firebase login succeeded
              loginSource = 'mongodb+firebase';
              
              await createFirebaseUser(firebaseLoginResult.user.uid, {
                email: formData.email,
                name: mongoLoginResult.data.name,
                surname: mongoLoginResult.data.surname,
                phone: mongoLoginResult.data.phone,
                address: mongoLoginResult.data.address
              });
              
              userData = {
                ...mongoLoginResult.data,
                uid: firebaseLoginResult.user.uid,
                firebaseUid: firebaseLoginResult.user.uid
              };
              loginSuccessful = true;
              
            } else {
              // MongoDB succeeded but Firebase failed - still allow MongoDB-only login
              loginSource = 'mongodb-only';
              userData = {
                ...mongoLoginResult.data,
                id: `mongo_${mongoLoginResult.data._id}`
              };
              loginSuccessful = true;
            }
            
          } catch (firebaseError) {
            // MongoDB succeeded but Firebase error - still allow MongoDB-only login
            loginSource = 'mongodb-fallback';
            userData = {
              ...mongoLoginResult.data,
              id: `mongo_${mongoLoginResult.data._id}`
            };
            loginSuccessful = true;
          }
        }
        
        // STRATEGY 2: If MongoDB password check failed but user exists in MongoDB,
        // try Firebase as a backup (user might have different Firebase password)
        if (!loginSuccessful) {
          console.log("🔄 Strategy 2: MongoDB password failed, trying Firebase...");
          const firebaseLoginResult = await handleFirebaseLogin(formData.email, formData.password);
          
          if (firebaseLoginResult.success && firebaseLoginResult.user) {
            console.log("✅ Firebase login succeeded");
            
            // User exists in MongoDB CLIENT (we checked earlier) and Firebase login succeeded
            // We need to get MongoDB CLIENT user data
            try {
              // Get user by email from API
              const userResponse = await fetch(`http://localhost:5000/api/user/by-email/${formData.email}`);
              const userDataResult = await userResponse.json();
              
              if (userResponse.ok && userDataResult.user) {
                userData = {
                  ...userDataResult.user,
                  uid: firebaseLoginResult.user.uid,
                  firebaseUid: firebaseLoginResult.user.uid
                };
                loginSource = 'firebase-with-mongo-data';
              } else {
                // Create temporary user data from Firebase
                userData = {
                  email: formData.email,
                  uid: firebaseLoginResult.user.uid,
                  firebaseUid: firebaseLoginResult.user.uid,
                  id: firebaseLoginResult.user.uid,
                  name: '',
                  surname: '',
                  phone: '',
                  address: ''
                };
                loginSource = 'firebase-only-mongo-exists';
              }
              
              // Update/create Firestore document
              await createFirebaseUser(firebaseLoginResult.user.uid, {
                email: formData.email,
                name: userData.name,
                surname: userData.surname,
                phone: userData.phone,
                address: userData.address
              });
              
              loginSuccessful = true;
              
            } catch (error) {
              console.error("Error getting MongoDB user data:", error);
              // Continue with Firebase-only data
              userData = {
                email: formData.email,
                uid: firebaseLoginResult.user.uid,
                firebaseUid: firebaseLoginResult.user.uid,
                id: firebaseLoginResult.user.uid
              };
              loginSource = 'firebase-fallback';
              loginSuccessful = true;
            }
          }
        }
        
        // If all login attempts failed
        if (!loginSuccessful) {
          // User exists in MongoDB but credentials are wrong
          toast.error("Invalid password. Please try again.");
          setLoading(false);
          return;
        }
        
        // If login was successful, store user data and redirect
        if (loginSuccessful && userData) {
          storeUserInLocalStorage(userData, loginSource);
          
          toast.success(`✅ Login successful!`);
          console.log(`🚀 Redirecting CLIENT to dashboard...`);
          nav("/dashboard");
        } else {
          throw new Error("Login failed despite user existence check");
        }
      }
    } catch (err: any) {
      console.error("❌ Overall error:", err);
      
      if (err.code?.startsWith('auth/')) {
        switch(err.code) {
          case 'auth/email-already-in-use':
            toast.error("Email already exists. Please login instead.");
            break;
          case 'auth/user-not-found':
            toast.error("No account found. Please register first.");
            break;
          case 'auth/wrong-password':
            toast.error("Incorrect password.");
            break;
          case 'auth/invalid-email':
            toast.error("Invalid email address format.");
            break;
          case 'auth/too-many-requests':
            toast.error("Too many failed attempts. Please try again later.");
            break;
          case 'auth/user-disabled':
            toast.error("This account has been disabled. Please contact support.");
            break;
          case 'auth/network-request-failed':
            toast.error("Network error. Please check your internet connection.");
            break;
          default:
            toast.error(`Authentication error: ${err.message}`);
        }
      } else if (err.message?.includes('invalid email or password') || 
                 err.message?.includes('Invalid email or password')) {
        toast.error("Invalid email or password.");
      } else if (err.message?.includes('Email already registered')) {
        toast.error("Email already registered. Please login.");
      } else if (err.message?.includes('fetch') || err.message?.includes('network')) {
        toast.error("Network error. Please check if backend server is running.");
      } else if (err.message?.includes('User not registered')) {
        toast.error("User not registered. Please sign up first.");
      } else if (err.message?.includes('Admin accounts')) {
        toast.error(err.message);
      } else {
        toast.error(err.message || "An unexpected error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsSignUp(!isSignUp);
    setFormData({
      name: "",
      surname: "",
      address: "",
      phone: "",
      email: "",
      password: "",
    });
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  return (
    <div className="auth-container">
      <div className="container">
        {/* Left Panel - Login/Signup Form */}
        <div className="login">
          <div className="login-content">
            <h1>{isSignUp ? 'Create Account' : 'Welcome Back'}</h1>
            <p className="subtitle">
              {isSignUp 
                ? 'Join our community of safety-conscious users'
                : 'Sign in to access your safety dashboard and features'}
            </p>
            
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

            <form onSubmit={handleSubmit}>
              {isSignUp && (
                <>
                  <div className="name-fields">
                    <div className="input-with-icon">
                      <FaUser className="input-icon" />
                      <input
                        type="text"
                        name="name"
                        placeholder="First Name *"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        disabled={loading}
                      />
                    </div>
                    <div className="input-with-icon">
                      <FaUser className="input-icon" />
                      <input
                        type="text"
                        name="surname"
                        placeholder="Last Name *"
                        value={formData.surname}
                        onChange={handleChange}
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>
                  
                  <div className="input-with-icon">
                    <FaHome className="input-icon" />
                    <input
                      type="text"
                      name="address"
                      placeholder="Home Address *"
                      value={formData.address}
                      onChange={handleChange}
                      required
                      disabled={loading}
                    />
                  </div>
                  
                  <div className="input-with-icon">
                    <FaPhone className="input-icon" />
                    <input
                      type="tel"
                      name="phone"
                      placeholder="Phone Number *"
                      value={formData.phone}
                      onChange={handleChange}
                      required
                      disabled={loading}
                    />
                  </div>
                </>
              )}
              
              <div className="input-with-icon">
                <FaEnvelope className="input-icon" />
                <input
                  type="email"
                  name="email"
                  placeholder="Email Address *"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>
              
              <div className="input-with-icon">
                <FaLock className="input-icon" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Password * (min 6 characters)"
                  value={formData.password}
                  onChange={handleChange}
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
              
              {isSignUp && (
                <div className="input-with-icon">
                  <FaLock className="input-icon" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm Password *"
                    value={formData.password} // Using same password for confirmation
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    required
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
              
              {!isSignUp && (
                <div className="form-options">
                  <a href="#" onClick={(e) => {
                    e.preventDefault();
                    toast.info("Password reset feature coming soon!");
                  }} className="forgot-password">
                    Forgot password?
                  </a>
                </div>
              )}
              
              <button type="submit" disabled={loading} className="submit-btn">
                {loading ? (
                  <span className="loading-text">
                    <i className="fas fa-spinner fa-spin"></i> Processing...
                  </span>
                ) : (
                  isSignUp ? 'Create Account' : 'Sign In'
                )}
              </button>
            </form>
            
            <div className="toggle-mode">
              {isSignUp ? "Already have an account?" : "Don't have an account?"}
              <button type="button" onClick={toggleMode} className="toggle-btn">
                {isSignUp ? 'Sign In here' : 'Sign Up here'}
              </button>
            </div>
            
            <div className="copyright">
              &copy; {new Date().getFullYear()} Community Services | User Authentication
            </div>
          </div>
        </div>
        
        {/* Right Panel - Welcome Message */}
        <div className="register">
          <div className="register-content">
            <div className="admin-icon">
              <FaShieldAlt />
            </div>
            <h2>{isSignUp ? 'Join Our Safety Community!' : 'Welcome Back!'}</h2>
            <p className="welcome-text">
              {isSignUp 
                ? 'Create an account to access emergency features, safety tools, and community support.'
                : 'Access your safety dashboard, emergency contacts, and community features.'}
            </p>
            <div className="auth-features">
              <div className="feature">
                <div className="feature-icon">
                  <FaShieldAlt />
                </div>
                <div className="feature-text">
                  <h4>Emergency Safety</h4>
                  <p>Panic button & alerts</p>
                </div>
              </div>
              <div className="feature">
                <div className="feature-icon">
                  <FaMobileAlt />
                </div>
                <div className="feature-text">
                  <h4>Quick Access</h4>
                  <p>Fast emergency response</p>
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
                  <h4>User Profile</h4>
                  <p>Manage your safety settings</p>
                </div>
              </div>
              <div className="feature">
                <div className="feature-icon">
                  <FaComments />
                </div>
                <div className="feature-text">
                  <h4>Community Chat</h4>
                  <p>Connect with others</p>
                </div>
              </div>
              <div className="feature">
                <div className="feature-icon">
                  <FaDatabase />
                </div>
                <div className="feature-text">
                  <h4>Secure Data</h4>
                  <p>MongoDB + Firebase sync</p>
                </div>
              </div>
            </div>
            <div className="login-info" style={{marginTop: '20px', fontSize: '12px', color: '#666'}}>
              <strong>Note:</strong> This is for regular users only. Admins must use the admin portal.
            </div>
            <button className="switch-btn" onClick={toggleMode}>
              <span>{isSignUp ? 'Login to Existing Account' : 'Create New Account'}</span>
              {isSignUp ? <FaArrowLeft /> : <FaArrowRight />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RegisterLoginReview;