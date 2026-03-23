/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { FaWifi, FaExclamationTriangle, FaSpinner, FaCheckCircle } from 'react-icons/fa';
import { db, auth } from '../library/firebase';
import { doc, getDoc } from 'firebase/firestore';

const ConnectionStatus: React.FC = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [firebaseStatus, setFirebaseStatus] = useState<'checking' | 'connected' | 'disconnected'>('checking');
  const [testingConnection, setTestingConnection] = useState(false);
  const [lastTestTime, setLastTestTime] = useState<Date | null>(null);

  const testFirebaseConnection = async (): Promise<void> => {
    if (testingConnection) return;
    
    setTestingConnection(true);
    try {
      // Try to get the current user's document if they're logged in
      if (auth.currentUser) {
        const userRef = doc(db, "users", auth.currentUser.uid);
        await getDoc(userRef);
        setFirebaseStatus('connected');
        setLastTestTime(new Date());
        return;
      }
      
      // If no user is logged in, try a simple query to test connection
      // Use a document that should exist for testing
      const testRef = doc(db, "test", "connection");
      const testDoc = await getDoc(testRef);
      
      if (testDoc.exists()) {
        setFirebaseStatus('connected');
      } else {
        // Document doesn't exist, but connection succeeded
        setFirebaseStatus('connected');
      }
      setLastTestTime(new Date());
      
    } catch (error: any) {
      console.log("Firebase connection test result:", error.code || error.message);
      
      // Analyze the error
      if (error.code === 'permission-denied') {
        // Permission denied = Firebase IS reachable, we just don't have permission
        // This is actually a successful connection test!
        setFirebaseStatus('connected');
        setLastTestTime(new Date());
      } else if (error.code === 'unavailable' || error.code === 'failed-precondition') {
        // These codes indicate Firebase is not reachable
        setFirebaseStatus('disconnected');
      } else {
        // For unknown errors, assume disconnected
        setFirebaseStatus('disconnected');
      }
    } finally {
      setTestingConnection(false);
    }
  };

  useEffect(() => {
    // Listen for online/offline events
    const handleOnline = () => {
      setIsOnline(true);
      // Test Firebase when coming back online
      setTimeout(() => testFirebaseConnection(), 1000);
    };
    
    const handleOffline = () => {
      setIsOnline(false);
      setFirebaseStatus('disconnected');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial test
    testFirebaseConnection();

    // Test periodically (every 2 minutes when online)
    const interval = setInterval(() => {
      if (isOnline && document.visibilityState === 'visible') {
        testFirebaseConnection();
      }
    }, 120000);

    // Test when page becomes visible
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isOnline) {
        testFirebaseConnection();
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isOnline]);

  // If everything is working, show a brief success message then hide
  if (isOnline && firebaseStatus === 'connected' && !testingConnection) {
    // Only show success for 3 seconds after connection test
    if (lastTestTime && Date.now() - lastTestTime.getTime() > 3000) {
      return null;
    }
  }

  // If testing or showing status
  return (
    <div className="connection-status glass-effect">
      <div className="status-content">
        {testingConnection ? (
          <>
            <FaSpinner className="spinner-icon" />
            <span>Testing connection...</span>
          </>
        ) : !isOnline ? (
          <>
            <FaExclamationTriangle className="offline-icon" />
            <span>You are offline. Reconnecting...</span>
          </>
        ) : firebaseStatus === 'disconnected' ? (
          <>
            <FaExclamationTriangle className="warning-icon" />
            <span>Connecting to server...</span>
          </>
        ) : firebaseStatus === 'connected' ? (
          <>
            <FaCheckCircle className="connected-icon" />
            <span>Connected to Firebase</span>
            {lastTestTime && (
              <span className="last-test">
                {Math.floor((Date.now() - lastTestTime.getTime()) / 1000)}s ago
              </span>
            )}
          </>
        ) : (
          <>
            <FaSpinner className="spinner-icon" />
            <span>Checking connection...</span>
          </>
        )}
      </div>
      
      {(firebaseStatus === 'disconnected' || !isOnline) && (
        <button 
          onClick={() => {
            if (isOnline) {
              testFirebaseConnection();
            } else {
              window.location.reload();
            }
          }} 
          className="retry-btn"
        >
          {isOnline ? 'Retry' : 'Reload'}
        </button>
      )}
    </div>
  );
};

export default ConnectionStatus;