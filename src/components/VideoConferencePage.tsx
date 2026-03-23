/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { FaVideo, FaMicrophone, FaPhoneSlash, FaDesktop, FaUserFriends, FaCopy, FaUserPlus, FaSearch } from "react-icons/fa";
import { doc, getDoc, setDoc, updateDoc, collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../library/firebase";
import { useUserStore } from "../library/userStore";
import "../Style/videoConference.css";

// Define the Firestore User type (with online status)
interface FirestoreUser {
  id: string;
  username: string;
  email: string;
  isOnline?: boolean;  // Make optional
  isInCall?: boolean;  // Make optional
  currentCallWith?: string;
  avatar?: string;
  lastSeen?: Date;
}

interface CallRequest {
  id: string;
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  status: 'pending' | 'accepted' | 'rejected' | 'ended';
  createdAt: Date;
  acceptedAt?: Date;
  endedAt?: Date;
}

const VideoConferencePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [currentCall, setCurrentCall] = useState<CallRequest | null>(null);
  const [isHost, setIsHost] = useState(false);
  const [isInCall, setIsInCall] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<FirestoreUser[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [incomingCall, setIncomingCall] = useState<CallRequest | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("Ready to connect");
  const [currentUserStatus, setCurrentUserStatus] = useState<{isOnline: boolean}>({ isOnline: false });
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const currentUser = useUserStore((state) => state.currentUser);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const socketRef = useRef<WebSocket | null>(null);

  // WebSocket connection
  const connectWebSocket = (userId: string, userName: string) => {
    const wsUrl = `ws://localhost:5000`;
    
    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onopen = () => {
      console.log("✅ Connected to WebSocket server");
      ws.send(JSON.stringify({
        type: 'register',
        userId: userId,
        userName: userName || "Anonymous"
      }));
      setError("");
      setCurrentUserStatus({ isOnline: true });
    };

    ws.onmessage = async (event) => {
      const data = JSON.parse(event.data);
      
      switch (data.type) {
        case "call-request":
          handleIncomingCall(data.call);
          break;
        case "call-accepted":
          handleCallAccepted(data.call);
          break;
        case "call-rejected":
          handleCallRejected(data.callId, data.reason);
          break;
        case "call-ended":
          handleCallEnded(data.callId, data.reason);
          break;
        case "offer":
          if (data.senderId !== currentUser?.id) {
            await handleOffer(data.senderId, data.offer);
          }
          break;
        case "answer":
          if (data.senderId !== currentUser?.id) {
            await handleAnswer(data.senderId, data.answer);
          }
          break;
        case "ice-candidate":
          if (data.senderId !== currentUser?.id) {
            await handleNewICECandidateMsg(data.senderId, data.candidate);
          }
          break;
        case "user-status-update":
          updateUserStatus(data.userId, data.status);
          break;
      }
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
      setError("Failed to connect to server.");
      setCurrentUserStatus({ isOnline: false });
    };

    ws.onclose = () => {
      console.log("WebSocket connection closed");
      setCurrentUserStatus({ isOnline: false });
    };

    return ws;
  };

  // Initialize local media stream
  const initLocalStream = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      setLocalStream(stream);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Error accessing media devices:", err);
      setError("Could not access camera/microphone. Please check permissions.");
    }
  };

  // Mark user as online
  const markUserAsOnline = async () => {
    if (!currentUser) return;

    try {
      await updateDoc(doc(db, "users", currentUser.id), {
        isOnline: true,
        isInCall: false,
        lastSeen: new Date()
      });
    } catch (error) {
      console.error("Error updating user status:", error);
    }
  };

  // Mark user as offline
  const markUserAsOffline = async () => {
    if (!currentUser) return;

    try {
      await updateDoc(doc(db, "users", currentUser.id), {
        isOnline: false,
        isInCall: false,
        currentCallWith: null,
        lastSeen: new Date()
      });
    } catch (error) {
      console.error("Error updating user status:", error);
    }
  };

  // Listen for available users
  useEffect(() => {
    if (!currentUser) return;

    markUserAsOnline();
    
    // Connect to WebSocket
    const ws = connectWebSocket(currentUser.id, currentUser.username || "Anonymous");
    
    // Listen for available users (excluding current user)
    const usersQuery = query(
      collection(db, "users"),
      where("isOnline", "==", true)
    );

    const unsubscribe = onSnapshot(usersQuery, (snapshot) => {
      const users: FirestoreUser[] = [];
      snapshot.forEach((doc) => {
        const userData = doc.data() as FirestoreUser;
        // Add the id from the document
        userData.id = doc.id;
        if (userData.id !== currentUser.id && !userData.isInCall) {
          users.push(userData);
        }
      });
      setAvailableUsers(users);
    });

    // Initialize local stream
    initLocalStream();

    return () => {
      unsubscribe();
      markUserAsOffline();
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({ type: "disconnect", userId: currentUser.id }));
        socketRef.current.close();
      }
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }
    };
  }, [currentUser]);

  // Filter users based on search
  const filteredUsers = availableUsers.filter(user =>
    user.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Create peer connection
  const createPeerConnection = () => {
    const peerConnection = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" }
      ]
    });

    // Add local stream tracks
    if (localStream) {
      localStream.getTracks().forEach(track => {
        peerConnection.addTrack(track, localStream);
      });
    }

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      setRemoteStream(event.streams[0]);
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
    };

    // ICE candidate handling
    peerConnection.onicecandidate = (event) => {
      if (event.candidate && socketRef.current?.readyState === WebSocket.OPEN && currentCall) {
        const targetUserId = isHost ? currentCall.toUserId : currentCall.fromUserId;
        socketRef.current.send(JSON.stringify({
          type: "ice-candidate",
          senderId: currentUser?.id,
          targetUserId: targetUserId,
          candidate: event.candidate
        }));
      }
    };

    peerConnection.oniceconnectionstatechange = () => {
      console.log("ICE connection state:", peerConnection.iceConnectionState);
      if (peerConnection.iceConnectionState === "disconnected" || 
          peerConnection.iceConnectionState === "failed") {
        setStatus("Connection lost...");
      }
    };

    peerConnectionRef.current = peerConnection;
    return peerConnection;
  };

  // Send call request
  const sendCallRequest = async (toUserId: string, toUserName: string) => {
    if (!currentUser) return;

    const callRequest: CallRequest = {
      id: Date.now().toString(),
      fromUserId: currentUser.id,
      fromUserName: currentUser.username || "Anonymous",
      toUserId,
      toUserName,
      status: 'pending',
      createdAt: new Date()
    };

    try {
      // Save to Firestore
      await setDoc(doc(db, "calls", callRequest.id), callRequest);
      
      // Update user status
      await updateDoc(doc(db, "users", currentUser.id), {
        isInCall: true,
        currentCallWith: toUserId
      });

      // Send via WebSocket
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({
          type: "call-request",
          call: callRequest
        }));
      }

      setCurrentCall(callRequest);
      setIsHost(true);
      setStatus(`Calling ${toUserName}...`);
      
    } catch (error) {
      console.error("Error sending call request:", error);
      setError("Failed to send call request");
    }
  };

  // Handle incoming call
  const handleIncomingCall = (call: CallRequest) => {
    setIncomingCall(call);
    setStatus(`${call.fromUserName} is calling...`);
  };

  // Accept call
  const acceptCall = async () => {
    if (!incomingCall || !currentUser) return;

    try {
      // Update call status
      const updatedCall = {
        ...incomingCall,
        status: 'accepted' as const,
        acceptedAt: new Date()
      };

      await updateDoc(doc(db, "calls", incomingCall.id), updatedCall);
      
      // Update user status
      await updateDoc(doc(db, "users", currentUser.id), {
        isInCall: true,
        currentCallWith: incomingCall.fromUserId
      });

      // Send acceptance via WebSocket
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({
          type: "call-accepted",
          call: updatedCall
        }));
      }

      setCurrentCall(updatedCall);
      setIncomingCall(null);
      setIsInCall(true);
      setIsHost(false);
      setStatus(`Connected with ${incomingCall.fromUserName}`);
      
      // Create peer connection for the answerer
      createPeerConnection();
      
    } catch (error) {
      console.error("Error accepting call:", error);
      setError("Failed to accept call");
    }
  };

  // Reject call
  const rejectCall = async () => {
    if (!incomingCall) return;

    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: "call-rejected",
        callId: incomingCall.id,
        reason: "User rejected the call"
      }));
    }

    setIncomingCall(null);
    setStatus("Call rejected");
  };

  // Handle call accepted
  const handleCallAccepted = (call: CallRequest) => {
    if (call.id === currentCall?.id) {
      setCurrentCall(call);
      setIsInCall(true);
      setStatus(`Connected with ${call.toUserName}`);
      
      // Create peer connection for the caller
      createPeerConnection().then(async () => {
        // Create and send offer
        if (peerConnectionRef.current && socketRef.current?.readyState === WebSocket.OPEN) {
          const offer = await peerConnectionRef.current.createOffer();
          await peerConnectionRef.current.setLocalDescription(offer);

          socketRef.current.send(JSON.stringify({
            type: "offer",
            senderId: currentUser?.id,
            targetUserId: call.toUserId,
            offer: offer
          }));
        }
      });
    }
  };

  // Handle call rejected
  const handleCallRejected = (callId: string, reason: string) => {
    if (currentCall?.id === callId) {
      setStatus(`Call rejected: ${reason}`);
      endCall();
    }
  };

  // Handle call ended
  const handleCallEnded = (callId: string, reason: string) => {
    if (currentCall?.id === callId) {
      setStatus(`Call ended: ${reason}`);
      endCall();
    }
  };

  // WebRTC handlers
  const handleOffer = async (senderId: string, offer: RTCSessionDescriptionInit) => {
    const peerConnection = createPeerConnection();
    
    try {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);

      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({
          type: "answer",
          senderId: currentUser?.id,
          targetUserId: senderId,
          answer: answer
        }));
      }
    } catch (error) {
      console.error("Error handling offer:", error);
    }
  };

  const handleAnswer = async (senderId: string, answer: RTCSessionDescriptionInit) => {
    if (peerConnectionRef.current) {
      try {
        await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
      } catch (error) {
        console.error("Error setting remote description:", error);
      }
    }
  };

  const handleNewICECandidateMsg = async (senderId: string, candidate: RTCIceCandidateInit) => {
    if (peerConnectionRef.current) {
      try {
        await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (error) {
        console.error("Error adding ICE candidate:", error);
      }
    }
  };

  // Update user status
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const updateUserStatus = (userId: string, status: any) => {
    setAvailableUsers(prev => prev.map(user => 
      user.id === userId ? { ...user, ...status } : user
    ));
  };

  // Control functions
  const toggleCamera = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsCameraOn(videoTrack.enabled);
      }
    }
  };

  const toggleMic = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMicOn(audioTrack.enabled);
      }
    }
  };

  const toggleScreenShare = async () => {
    try {
      if (!isScreenSharing) {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: false
        });

        const screenTrack = screenStream.getVideoTracks()[0];
        
        // Replace video track in peer connection
        if (peerConnectionRef.current) {
          const sender = peerConnectionRef.current.getSenders().find(s => s.track?.kind === 'video');
          if (sender) {
            sender.replaceTrack(screenTrack);
          }
        }

        setIsScreenSharing(true);

        // Handle when user stops screen sharing
        screenTrack.onended = () => {
          toggleScreenShare();
        };
      } else {
        // Switch back to camera
        if (localStream) {
          const cameraTrack = localStream.getVideoTracks()[0];
          if (peerConnectionRef.current && cameraTrack) {
            const sender = peerConnectionRef.current.getSenders().find(s => s.track?.kind === 'video');
            if (sender) {
              sender.replaceTrack(cameraTrack);
            }
          }
        }
        setIsScreenSharing(false);
      }
    } catch (err) {
      console.error("Error sharing screen:", err);
      setError("Failed to share screen.");
    }
  };

  // End call
  const endCall = async () => {
    // Close peer connection
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    // Stop local stream
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      setLocalStream(null);
    }

    // Clear remote stream
    setRemoteStream(null);
    
    // Update call status if there's an active call
    if (currentCall) {
      try {
        await updateDoc(doc(db, "calls", currentCall.id), {
          status: 'ended',
          endedAt: new Date()
        });

        // Update user status
        if (currentUser) {
          await updateDoc(doc(db, "users", currentUser.id), {
            isInCall: false,
            currentCallWith: null
          });
        }

        // Notify other user via WebSocket
        if (socketRef.current?.readyState === WebSocket.OPEN) {
          const targetUserId = isHost ? currentCall.toUserId : currentCall.fromUserId;
          socketRef.current.send(JSON.stringify({
            type: "call-ended",
            callId: currentCall.id,
            reason: "User ended the call",
            targetUserId: targetUserId
          }));
        }

      } catch (error) {
        console.error("Error updating call status:", error);
      }
    }

    // Cleanup state
    setCurrentCall(null);
    setIsInCall(false);
    setIsHost(false);
    setStatus("Ready to connect");
    
    // Re-initialize local stream for next call
    initLocalStream();
  };

  // Render user list
  const renderUserList = () => {
    if (filteredUsers.length === 0) {
      return (
        <div className="no-users-message">
          <FaUserFriends size={48} />
          <p>No users available to call</p>
          <p>Ask someone to come online to connect</p>
        </div>
      );
    }

    return filteredUsers.map((user) => (
      <div key={user.id} className="user-card">
        <div className="user-avatar">
          {user.avatar ? (
            <img src={user.avatar} alt={user.username || 'User'} />
          ) : (
            <div className="default-avatar">
              {user.username?.charAt(0).toUpperCase() || 'U'}
            </div>
          )}
        </div>
        <div className="user-info">
          <h4>{user.username || 'Unknown User'}</h4>
          <p>{user.email || 'No email'}</p>
          <span className={`status-dot ${user.isOnline ? 'online' : 'offline'}`}>
            {user.isOnline ? 'Online' : 'Offline'}
          </span>
        </div>
        <button
          onClick={() => sendCallRequest(user.id, user.username || 'User')}
          className="call-user-btn"
          disabled={user.isInCall}
          title={user.isInCall ? "User is in another call" : "Call this user"}
        >
          <FaUserPlus />
          {user.isInCall ? 'Busy' : 'Call'}
        </button>
      </div>
    ));
  };

  return (
    <div className="video-conference-page">
      <div className="conference-container">
        {isInCall ? (
          // In-call view
          <>
            <div className="video-grid">
              {/* Local video */}
              <div className="local-video-container">
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="local-video"
                />
                <div className="video-label">
                  <span>You</span>
                  <div className="status-indicators">
                    {!isCameraOn && <span className="status-indicator">📷 Off</span>}
                    {!isMicOn && <span className="status-indicator">🎤 Muted</span>}
                    {isScreenSharing && <span className="status-indicator">🖥️ Sharing</span>}
                  </div>
                </div>
              </div>

              {/* Remote video */}
              <div className="remote-video-container">
                {remoteStream ? (
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    className="remote-video"
                  />
                ) : (
                  <div className="waiting-remote">
                    <FaUserFriends size={64} />
                    <p>Waiting for video...</p>
                  </div>
                )}
                <div className="video-label">
                  <span>{currentCall ? (isHost ? currentCall.toUserName : currentCall.fromUserName) : 'Connecting...'}</span>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="controls-container">
              <div className="status-bar">
                <span className="call-status">{status}</span>
                <div className="participants-info">
                  <FaUserFriends /> <span>Connected: 2</span>
                </div>
              </div>
              
              <div className="control-buttons">
                <button 
                  onClick={toggleCamera} 
                  className={`control-btn ${isCameraOn ? 'active' : 'inactive'}`}
                >
                  <FaVideo size={20} /> {isCameraOn ? 'Camera On' : 'Camera Off'}
                </button>
                
                <button 
                  onClick={toggleMic} 
                  className={`control-btn ${isMicOn ? 'active' : 'inactive'}`}
                >
                  <FaMicrophone size={20} /> {isMicOn ? 'Mic On' : 'Mic Off'}
                </button>
                
                <button 
                  onClick={toggleScreenShare} 
                  className={`control-btn ${isScreenSharing ? 'active' : 'inactive'}`}
                >
                  <FaDesktop size={20} /> {isScreenSharing ? 'Stop Share' : 'Share Screen'}
                </button>
                
                <button onClick={endCall} className="control-btn end-call">
                  <FaPhoneSlash size={20} /> End Call
                </button>
              </div>
            </div>
          </>
        ) : (
          // Lobby view (user selection)
          <div className="lobby-container">
            <div className="lobby-header">
              <h1>🎥 Direct Video Call</h1>
              <p className="lobby-subtitle">Connect directly with other online users</p>
            </div>
            
            {/* Search bar */}
            <div className="search-container">
              <div className="search-input">
                <FaSearch className="search-icon" />
                <input
                  type="text"
                  placeholder="Search users by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="search-field"
                />
              </div>
              <div className="online-count">
                <FaUserFriends /> <span>{availableUsers.length} users online</span>
              </div>
            </div>

            {/* Incoming call notification */}
            {incomingCall && (
              <div className="incoming-call-notification">
                <div className="notification-content">
                  <div className="caller-info">
                    <div className="caller-avatar">
                      {incomingCall.fromUserName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3>{incomingCall.fromUserName}</h3>
                      <p>is calling you...</p>
                    </div>
                  </div>
                  <div className="call-actions">
                    <button onClick={acceptCall} className="accept-btn">
                      <FaUserFriends size={20} /> Accept
                    </button>
                    <button onClick={rejectCall} className="reject-btn">
                      <FaPhoneSlash size={20} /> Decline
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Status */}
            <div className="connection-status">
              <span className={`status-indicator ${currentUserStatus.isOnline ? 'connected' : 'disconnected'}`}>
                {currentUserStatus.isOnline ? '● Online' : '○ Offline'}
              </span>
              <span className="status-text">{status}</span>
            </div>

            {/* User list */}
            <div className="users-grid">
              {renderUserList()}
            </div>

            {/* Current user info */}
            <div className="current-user-card">
              <div className="current-user-info">
                <div className="user-avatar">
                  {currentUser?.avatar ? (
                    <img src={currentUser.avatar} alt={currentUser.username} />
                  ) : (
                    <div className="default-avatar">
                      {currentUser?.username?.charAt(0).toUpperCase() || 'U'}
                    </div>
                  )}
                </div>
                <div>
                  <h4>{currentUser?.username || 'You'}</h4>
                  <p>{currentUser?.email}</p>
                  <span className="user-id">ID: {currentUser?.id?.substring(0, 8)}...</span>
                </div>
              </div>
              <button onClick={initLocalStream} className="refresh-btn">
                Refresh Camera
              </button>
            </div>

            {error && <div className="error-message">{error}</div>}
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoConferencePage;