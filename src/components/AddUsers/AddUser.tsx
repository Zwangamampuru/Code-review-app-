/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from 'react';
import "./addUser.css";
import { 
  arrayUnion, 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  query, 
  serverTimestamp, 
  setDoc, 
  updateDoc, 
  where,
  limit
} from 'firebase/firestore';
import { db, auth } from '../../library/firebase';
import { useUserStore } from '../../library/userStore';
import { FaSearch, FaTimes, FaExclamationTriangle, FaSpinner } from 'react-icons/fa';
import { toast } from 'react-toastify';

interface SearchedUser {
  id: string;
  username: string;
  avatar?: string;
  email?: string;
  role?: 'admin' | 'user';
}

const AddUser = () => {
  const [user, setUser] = useState<SearchedUser | null>(null);
  const [searching, setSearching] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  const [debugInfo, setDebugInfo] = useState<string>('');
  const { currentUser } = useUserStore();

  // Debug Firebase connection
  const debugFirebaseConnection = async (): Promise<string> => {
    const debugMessages: string[] = [];
    
    try {
      debugMessages.push(`✅ Current User: ${currentUser?.id || 'None'}`);
      debugMessages.push(`✅ Authenticated: ${auth.currentUser ? 'Yes' : 'No'}`);
      
      // Test users collection
      try {
        const usersRef = collection(db, "users");
        const usersQuery = query(usersRef, limit(1));
        const usersSnapshot = await getDocs(usersQuery);
        debugMessages.push(`✅ Users collection: ${usersSnapshot.empty ? 'Empty' : 'Accessible'}`);
      } catch (error: any) {
        debugMessages.push(`❌ Users collection error: ${error.message}`);
      }

      // Test current user document
      if (currentUser?.id) {
        try {
          const userRef = doc(db, "users", currentUser.id);
          const userDoc = await getDoc(userRef);
          debugMessages.push(`✅ Current user document: ${userDoc.exists() ? 'Exists' : 'Missing'}`);
        } catch (error: any) {
          debugMessages.push(`❌ Current user error: ${error.message}`);
        }
      }

      return debugMessages.join('\n');
    } catch (error: any) {
      return `❌ Debug failed: ${error.message}`;
    }
  };

  // Test Firebase connection first
  const testFirebaseConnection = async (): Promise<boolean> => {
    try {
      // Try to read current user's document or any user document
      if (currentUser?.id) {
        const userRef = doc(db, "users", currentUser.id);
        await getDoc(userRef);
        return true;
      } else {
        // If no current user, try to query users collection
        const usersRef = collection(db, "users");
        const testQuery = query(usersRef, limit(1));
        await getDocs(testQuery);
        return true;
      }
    } catch (error: any) {
      console.error("Firebase connection test failed:", error);
      
      // Run debug for more info
      const debug = await debugFirebaseConnection();
      setDebugInfo(debug);
      
      if (error.code === 'permission-denied') {
        toast.error("Firebase permissions issue. Check security rules.");
      } else if (error.code === 'unavailable') {
        toast.error("Firebase service unavailable. Check your internet.");
      }
      
      return false;
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const username = formData.get("username") as string;
    
    if (!username.trim()) {
      toast.error("Please enter a username");
      return;
    }
    
    if (username.trim().length < 2) {
      toast.error("Please enter at least 2 characters");
      return;
    }
    
    // Clear previous errors and results
    setConnectionError(false);
    setUser(null);
    setSearching(true);
    setDebugInfo('');
    
    try {
      // Test connection first
      const isConnected = await testFirebaseConnection();
      if (!isConnected) {
        setConnectionError(true);
        toast.error("Unable to connect to Firebase. Please check configuration.");
        return;
      }

      const userRef = collection(db, "users");
      
      // More flexible search that handles case-insensitive partial matches
      const searchTerm = username.trim().toLowerCase();
      
      // Try exact match first
      const exactQuery = query(
        userRef,
        where("username", "==", searchTerm)
      );
      
      let querySnapshot = await getDocs(exactQuery);
      
      // If no exact match, try partial match
      if (querySnapshot.empty) {
        const partialQuery = query(
          userRef,
          where("username", ">=", searchTerm),
          where("username", "<=", searchTerm + "\uf8ff")
        );
        
        querySnapshot = await getDocs(partialQuery);
      }
      
      // If still empty, search by email or display name
      if (querySnapshot.empty) {
        // Try searching in name field (if exists)
        const nameQuery = query(
          userRef,
          where("name", ">=", searchTerm),
          where("name", "<=", searchTerm + "\uf8ff")
        );
        
        try {
          querySnapshot = await getDocs(nameQuery);
        } catch (emailError) {
          // Index might not exist for name field, try email
          const emailQuery = query(
            userRef,
            where("email", "==", searchTerm)
          );
          
          querySnapshot = await getDocs(emailQuery);
        }
      }
      
      if (querySnapshot.empty) {
        toast.info(`No user found with "${username}"`);
        return;
      }
      
      // Get all matching users
      const matchingUsers = querySnapshot.docs
        .map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            username: data.username || data.name || data.email?.split('@')[0] || "Unknown",
            avatar: data.avatar || data.photoURL || "/default-avatar.png",
            email: data.email || "",
            role: data.role || 'user'
          };
        })
        .filter(userData => userData.id !== currentUser?.id); // Exclude self
      
      if (matchingUsers.length === 0) {
        toast.warning("You cannot add yourself");
        return;
      }
      
      // Show the best match (exact username match first, then first result)
      const exactMatch = matchingUsers.find(u => 
        u.username.toLowerCase() === searchTerm
      );
      
      const selectedUser = exactMatch || matchingUsers[0];
      
      // Check if already in chat list
      if (currentUser) {
        const userChatsRef = doc(db, "userchats", currentUser.id);
        const userChatsSnap = await getDoc(userChatsRef);
        
        if (userChatsSnap.exists()) {
          const existingChats = userChatsSnap.data().chats || [];
          const existingChat = existingChats.find((chat: any) => 
            chat.receiverId === selectedUser.id
          );
          
          if (existingChat) {
            toast.info("You already have a chat with this user!");
            return;
          }
        }
      }
      
      setUser(selectedUser);
      
      if (matchingUsers.length > 1) {
        toast.info(`Found ${matchingUsers.length} users. Showing: ${selectedUser.username}`);
      }
      
    } catch (err: any) {
      console.error("Search error:", err);
      
      // Get debug info
      const debug = await debugFirebaseConnection();
      setDebugInfo(debug);
      
      if (err.code === 'permission-denied') {
        setConnectionError(true);
        toast.error("Permission denied. Please check Firebase rules.");
      } else if (err.code === 'failed-precondition') {
        toast.error("Search index not created. Try searching by exact username.");
        
        // Fallback: Try to get user by ID if search looks like an email
        const searchInput = (e.target as HTMLFormElement).querySelector('input[name="username"]') as HTMLInputElement;
        const searchTerm = searchInput?.value;
        if (searchTerm?.includes('@')) {
          toast.info("Try searching without @ symbol or use exact username");
        }
      } else if (err.code === 'unavailable') {
        setConnectionError(true);
        toast.error("Server unavailable. Please try again later.");
      } else {
        toast.error(err.message || "Error searching for user");
      }
      
      setUser(null);
    } finally {
      setSearching(false);
    }
  };

  const handleAdd = async () => {
    if (!user || !currentUser) {
      console.log("User or currentUser is missing");
      toast.error("Cannot add user. Please try again.");
      return;
    }

    try {
      // Create a new chat document
      const chatRef = doc(collection(db, "chats"));
      
      const chatData = {
        participants: [currentUser.id, user.id],
        participantIds: [currentUser.id, user.id],
        createdAt: serverTimestamp(),
        lastUpdated: serverTimestamp(),
        messages: [{
          senderId: currentUser.id,
          text: "Chat started",
          createdAt: serverTimestamp(),
          senderName: currentUser.username,
          senderRole: currentUser.role || 'user',
          senderAvatar: currentUser.avatar || '/default-avatar.png',
          timestamp: Date.now()
        }],
        lastMessage: "Chat started",
        createdBy: currentUser.id,
        status: 'active'
      };
      
      await setDoc(chatRef, chatData);

      // Add chat reference to current user's userchats
      const currentUserChatRef = doc(db, "userchats", currentUser.id);
      const currentUserChatSnap = await getDoc(currentUserChatRef);

      const currentUserChatData = {
        chatId: chatRef.id,
        lastMessage: "Chat started",
        receiverId: user.id,
        receiverUsername: user.username,
        receiverAvatar: user.avatar || "/default-avatar.png",
        receiverRole: user.role || 'user',
        updatedAt: Date.now(),
        createdAt: Date.now(),
        isSeen: true,
        unreadCount: 0,
        status: 'active'
      };

      let currentUserChats = [];
      if (currentUserChatSnap.exists()) {
        currentUserChats = [...currentUserChatSnap.data().chats, currentUserChatData];
      } else {
        currentUserChats = [currentUserChatData];
      }

      await setDoc(currentUserChatRef, { chats: currentUserChats });

      // Add chat reference to the other user's userchats
      const otherUserChatRef = doc(db, "userchats", user.id);
      const otherUserChatSnap = await getDoc(otherUserChatRef);

      const otherUserChatData = {
        chatId: chatRef.id,
        lastMessage: "Chat started",
        receiverId: currentUser.id,
        receiverUsername: currentUser.username,
        receiverAvatar: currentUser.avatar || "/default-avatar.png",
        receiverRole: currentUser.role || 'user',
        updatedAt: Date.now(),
        createdAt: Date.now(),
        isSeen: false,
        unreadCount: 1,
        status: 'active'
      };

      let otherUserChats = [];
      if (otherUserChatSnap.exists()) {
        otherUserChats = [...otherUserChatSnap.data().chats, otherUserChatData];
      } else {
        otherUserChats = [otherUserChatData];
      }

      await setDoc(otherUserChatRef, { chats: otherUserChats });

      // Reset and notify user
      setUser(null);
      toast.success(`Chat started with ${user.username}!`, {
        autoClose: 3000
      });
      
      // Clear the input field
      const form = document.querySelector('form');
      if (form) form.reset();

      // Auto-close modal after 2 seconds
      setTimeout(() => {
        const closeBtn = document.querySelector('.close-btn');
        if (closeBtn) (closeBtn as HTMLButtonElement).click();
      }, 2000);

    } catch (err: any) {
      console.error("Add error:", err);
      
      if (err.code === 'permission-denied') {
        toast.error("Permission denied. Cannot create chat.");
      } else {
        toast.error(err.message || "Failed to add user. Please try again.");
      }
    }
  };

  const handleCancel = () => {
    setUser(null);
    setConnectionError(false);
    setDebugInfo('');
    const form = document.querySelector('form');
    if (form) form.reset();
  };

  const handleRetryConnection = async () => {
    setConnectionError(false);
    setSearching(true);
    
    const isConnected = await testFirebaseConnection();
    if (isConnected) {
      toast.success("Connection restored!");
    } else {
      toast.error("Still having connection issues");
    }
    
    setSearching(false);
  };

  return (
    <div className='addUser glass-effect'>
      <button 
        className="close-btn"
        onClick={handleCancel}
        title="Close"
      >
        <FaTimes />
      </button>
      
      <h3 className="add-user-title brown-text">Add New Contact</h3>
      
      <form onSubmit={handleSearch}>
        <div className="search-input-wrapper">
          <FaSearch className="search-icon" />
          <input 
            type='text' 
            placeholder='Enter username, email, or name...' 
            name='username'
            required
            minLength={2}
            disabled={searching}
            className={connectionError ? 'error' : ''}
            autoComplete="off"
          />
        </div>
        <button type='submit' disabled={searching} className="search-btn">
          {searching ? (
            <>
              <FaSpinner className="spinner" /> Searching...
            </>
          ) : 'Search'}
        </button>
      </form>
      
      {connectionError && (
        <div className="connection-error">
          <FaExclamationTriangle />
          <span>Connection error. Please check:</span>
          <ul>
            <li>✓ Internet connection</li>
            <li>✓ Firebase security rules</li>
            <li>✓ Firebase project configuration</li>
            <li>✓ User authentication</li>
          </ul>
          <div className="debug-info">
            <pre>{debugInfo}</pre>
          </div>
          <div className="connection-actions">
            <button onClick={handleRetryConnection} className="retry-btn">
              <FaSpinner className={searching ? 'spinner' : 'hidden'} />
              {searching ? 'Testing...' : 'Retry Connection'}
            </button>
            <button onClick={() => window.location.reload()} className="reload-btn">
              Reload Page
            </button>
          </div>
        </div>
      )}
      
      {debugInfo && !connectionError && (
        <div className="debug-panel">
          <h4>Debug Info:</h4>
          <pre>{debugInfo}</pre>
        </div>
      )}
      
      {user && !connectionError && (
        <div className='user-card glass-effect-dark'>
          <div className='user-details'>
            <img 
              src={user.avatar || "/default-avatar.png"} 
              alt={user.username} 
              onError={(e) => {
                e.currentTarget.src = "/default-avatar.png";
              }}
            />
            <div className="user-info">
              <h4 className="brown-text">{user.username}</h4>
              {user.email && <p className='email'>{user.email}</p>}
              {user.role && (
                <span className={`role-badge ${user.role}`}>
                  {user.role === 'admin' ? '👑 Admin' : '👤 User'}
                </span>
              )}
            </div>
          </div>
          <div className="actions">
            <button onClick={handleAdd} className="add-btn">
              Start Chat
            </button>
            <button onClick={handleCancel} className="cancel-btn">
              Cancel
            </button>
          </div>
        </div>
      )}
      
      {!user && !connectionError && (
        <div className="search-hint">
          <p>🔍 Search for users by:</p>
          <ul className="hint-list">
            <li>• Username (e.g., john_doe)</li>
            <li>• Email address</li>
            <li>• Display name</li>
          </ul>
          <p className="hint-small">Minimum 2 characters required</p>
          {searching && (
            <div className="searching-indicator">
              <FaSpinner className="spinner" />
              <span>Searching in database...</span>
            </div>
          )}
        </div>
      )}
      
      <div className="search-tips">
        <p className="tips-title">💡 Tips:</p>
        <p>• Try exact username for best results</p>
        <p>• Check Firebase Console for user data</p>
        <p>• Ensure users have 'username' field in Firestore</p>
      </div>
    </div>
  );
};

export default AddUser;