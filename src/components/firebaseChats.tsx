/* eslint-disable @typescript-eslint/no-unused-vars */
import { useEffect, useRef, useState } from 'react';
import EmojiPicker, { type EmojiClickData } from "emoji-picker-react";
import "../Style/firebase.css";
import { arrayUnion, arrayRemove, doc, getDoc, onSnapshot, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../library/firebase';
import upload from '../library/upload';
import { useUserStore } from '../library/userStore';
import { useChatStore } from '../library/chatStore';
import { FaPhone, FaVideo, FaInfoCircle, FaImage, FaCamera, FaMicrophone, FaSmile, FaPaperPlane, FaUserShield, FaBan, FaCheck, FaEllipsisV, FaTimes } from 'react-icons/fa';
import { toast } from 'react-toastify';

interface Message {
  senderId: string;
  text: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  createdAt: any;
  img?: string;
  senderRole?: string;
  senderName?: string;
}

interface ChatData {
  messages?: Message[];
  participants?: string[];
}

interface ChatObject {
  chatId: string;
  lastMessage: string;
  isSeen: boolean;
  updatedAt: number;
}

function FirebaseChats() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [chat, setChat] = useState<ChatData | null>(null);
  const [img, setImg] = useState<{
    file: File | null;
    url: string;
  }>({
    file: null,
    url: "",
  });
  const [isTyping, setIsTyping] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const { currentUser } = useUserStore();
  const { chatId, user, isCurrentUserBlocked, isReceiverBlocked, changeBlock } = useChatStore();
  const endRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Check if current user is admin
  const isAdmin = currentUser?.role === 'admin';

  // Handle emoji selection
  const handleEmoji = (e: EmojiClickData) => {
    setText(prev => prev + e.emoji);
    setOpen(false);
  };

  // Handle image selection
  const handleImg = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size too large! Maximum size is 5MB.');
        return;
      }
      
      setImg({
        file: file,
        url: URL.createObjectURL(file),
      });
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // Auto-scroll to bottom
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat?.messages]);

  // Listen to chat changes
  useEffect(() => {
    if (!chatId) return;

    const unsub = onSnapshot(doc(db, "chats", chatId), (res) => {
      setChat(res.data() as ChatData);
    });

    return () => {
      unsub();
    };
  }, [chatId]);

  // Handle typing indicator
  const handleTyping = () => {
    setIsTyping(true);
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
    }, 1000);
  };

  // Handle sending messages
 const handleSend = async () => {
  if ((text.trim() === "" && !img.file) || !currentUser || !chatId || isCurrentUserBlocked || isReceiverBlocked) return;

  let imgUrl: string | null = null;

  try {
    if (img.file) {
      imgUrl = await upload(img.file) as string;
    }

    const messageData = {
      senderId: currentUser.id,
      text: text.trim(),
      createdAt: new Date(),
      timestamp: Date.now(), // Add timestamp for sorting
      img: imgUrl || undefined,
      senderRole: currentUser.role || 'user',
      senderName: currentUser.username || currentUser.email?.split('@')[0],
      senderAvatar: currentUser.avatar || '/default-avatar.png'
    };

    // Get chat document to verify participants
    const chatDocRef = doc(db, "chats", chatId);
    const chatDocSnap = await getDoc(chatDocRef);
    
    if (!chatDocSnap.exists()) {
      toast.error("Chat does not exist");
      return;
    }

    const chatData = chatDocSnap.data();
    
    // Verify current user is a participant
    if (!chatData.participants?.includes(currentUser.id)) {
      toast.error("You are not a participant in this chat");
      return;
    }

    // Add message to chat
    await updateDoc(chatDocRef, {
      messages: arrayUnion(messageData),
      lastMessage: text.trim() || "📷 Image",
      lastUpdated: serverTimestamp(),
      updatedAt: Date.now()
    });

    // Update user chats for both users
    const participants = chatData.participants || [currentUser.id, user?.id];
    
    await Promise.all(participants.map(async (participantId: string) => {
      if (!participantId) return;
      
      const userChatsRef = doc(db, "userchats", participantId);
      const userChatsSnapshot = await getDoc(userChatsRef);
      
      if (userChatsSnapshot.exists()) {
        const userChatsData = userChatsSnapshot.data();
        const chatsArray = userChatsData.chats || [];
        const chatIndex = chatsArray.findIndex((c: ChatObject) => c.chatId === chatId);
        
        if (chatIndex !== -1) {
          // Update existing chat
          chatsArray[chatIndex].lastMessage = text.trim() || "📷 Image";
          chatsArray[chatIndex].updatedAt = Date.now();
          chatsArray[chatIndex].isSeen = participantId === currentUser.id;
          
          if (participantId !== currentUser.id) {
            // Increment unread count for receiver
            chatsArray[chatIndex].unreadCount = (chatsArray[chatIndex].unreadCount || 0) + 1;
          } else {
            chatsArray[chatIndex].unreadCount = 0; // Reset for sender
          }
          
          await updateDoc(userChatsRef, {
            chats: chatsArray
          });
        }
      }
    }));

    toast.success('Message sent!');
    
    // Reset form
    setImg({ file: null, url: "" });
    setText("");
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

  } catch (err) {
    console.error("Send message error:", err);
    toast.error('Failed to send message. Please try again.');
  }
};

  // Handle block user (for admin)
  const handleBlockUser = async () => {
    if (!isAdmin || !user || !currentUser) {
      toast.error('You need admin privileges to block users.');
      return;
    }

    try {
      // Get the user's document
      const userDocRef = doc(db, "users", user.id);
      const userDocSnap = await getDoc(userDocRef);
      
      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        const isCurrentlyBlocked = userData.blocked?.includes(currentUser.id);
        
        // Toggle block status
        await updateDoc(userDocRef, {
          blocked: isCurrentlyBlocked
            ? userData.blocked.filter((id: string) => id !== currentUser.id)
            : arrayUnion(currentUser.id)
        });

        // Also update the current user's blocked list
        const currentUserDocRef = doc(db, "users", currentUser.id);
        const currentUserDocSnap = await getDoc(currentUserDocRef);
        
        if (currentUserDocSnap.exists()) {
          const currentUserData = currentUserDocSnap.data();
          await updateDoc(currentUserDocRef, {
            blocked: isCurrentlyBlocked
              ? currentUserData.blocked.filter((id: string) => id !== user.id)
              : arrayUnion(user.id)
          });
        }

        toast.success(isCurrentlyBlocked 
          ? `${user.username || 'User'} has been unblocked` 
          : `${user.username || 'User'} has been blocked`);
        
        // Refresh the chat store
        changeBlock();
      }
    } catch (error) {
      console.error("Error blocking user:", error);
      toast.error('Failed to block user. Please try again.');
    }
  };

  // Handle mark as resolved (for admin)
  const handleMarkResolved = async () => {
    if (!isAdmin || !chatId) {
      toast.error('You need admin privileges to mark chats as resolved.');
      return;
    }

    try {
      // Create a resolution message
      const resolutionMessage = {
        senderId: currentUser.id,
        text: "✅ Chat marked as resolved by admin",
        createdAt: new Date(),
        senderRole: 'admin',
        senderName: currentUser.username || 'Admin'
      };

      // Add resolution message
      await updateDoc(doc(db, "chats", chatId), {
        messages: arrayUnion(resolutionMessage),
        status: 'resolved',
        resolvedAt: new Date().toISOString(),
        resolvedBy: currentUser.id
      });

      // Update last message in user chats
      const participants = [currentUser.id, user?.id].filter(Boolean) as string[];
      
      await Promise.all(participants.map(async (id) => {
        if (!id) return;
        
        const userChatsRef = doc(db, "userchats", id);
        const userChatsSnapshot = await getDoc(userChatsRef);
        
        if (userChatsSnapshot.exists()) {
          const userChatsData = userChatsSnapshot.data();
          const chatIndex = userChatsData.chats.findIndex((c: ChatObject) => c.chatId === chatId);
          
          if (chatIndex !== -1) {
            userChatsData.chats[chatIndex].lastMessage = "✅ Chat resolved";
            userChatsData.chats[chatIndex].updatedAt = Date.now();
            userChatsData.chats[chatIndex].status = 'resolved';

            await updateDoc(userChatsRef, {
              chats: userChatsData.chats
            });
          }
        }
      }));

      toast.success('Chat marked as resolved!');
      
    } catch (error) {
      console.error("Error marking chat as resolved:", error);
      toast.error('Failed to mark chat as resolved.');
    }
  };

  // Handle delete chat (admin only)
  const handleDeleteChat = async () => {
    if (!isAdmin || !chatId) {
      toast.error('You need admin privileges to delete chats.');
      return;
    }

    if (!window.confirm('Are you sure you want to delete this chat? This action cannot be undone.')) {
      return;
    }

    try {
      // In a real app, you might want to soft delete or archive
      // For now, we'll just clear the messages
      await updateDoc(doc(db, "chats", chatId), {
        messages: [],
        deletedAt: new Date().toISOString(),
        deletedBy: currentUser.id
      });

      toast.success('Chat cleared successfully!');
      setShowMenu(false);
    } catch (error) {
      console.error("Error deleting chat:", error);
      toast.error('Failed to clear chat.');
    }
  };

  // Handle export chat (admin only)
  const handleExportChat = async () => {
    if (!isAdmin || !chatId || !chat) {
      toast.error('Cannot export chat at this time.');
      return;
    }

    try {
      const chatData = {
        chatId,
        participants: [currentUser, user],
        messages: chat.messages || [],
        exportDate: new Date().toISOString(),
        exportedBy: currentUser.id
      };

      // Create a downloadable JSON file
      const dataStr = JSON.stringify(chatData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `chat-${chatId}-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success('Chat exported successfully!');
      setShowMenu(false);
    } catch (error) {
      console.error("Error exporting chat:", error);
      toast.error('Failed to export chat.');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className='fire'>
      {/* Top Bar */}
      <div className='top'>
        <div className='user'>
          <img 
            src={user?.avatar || "/default-avatar.png"} 
            alt={user?.username || "User"} 
            style={{ width: "40px", height: "40px", borderRadius: "50%", objectFit: "cover" }}
          />
          <div className='texts'>
            <div className='user-header'>
              <span>{user?.username || "Unknown User"}</span>
              {user?.role === 'admin' && (
                <span className="admin-badge">
                  <FaUserShield /> Admin
                </span>
              )}
            </div>
            <p style={{ fontSize: "0.8rem", color: "#888" }}>
              {isTyping ? "Typing..." : "Online"}
            </p>
          </div>
        </div>
        <div className='icons'>
          <FaPhone style={{ cursor: "pointer", fontSize: "20px", color: "#666" }} title="Call" />
          <FaVideo style={{ cursor: "pointer", fontSize: "20px", color: "#666", marginLeft: "15px" }} title="Video Call" />
          
          {/* Admin Menu Dropdown */}
          {isAdmin && (
            <div className="admin-menu-container" style={{ position: "relative", marginLeft: "15px" }}>
              <FaEllipsisV 
                style={{ cursor: "pointer", fontSize: "20px", color: "#666" }} 
                title="Admin Actions"
                onClick={() => setShowMenu(!showMenu)}
              />
              {showMenu && (
                <div className="admin-menu-dropdown" style={{
                  position: "absolute",
                  top: "100%",
                  right: 0,
                  background: "white",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                  borderRadius: "8px",
                  minWidth: "200px",
                  zIndex: 1000,
                  padding: "10px 0"
                }}>
                  {user && user.role !== 'admin' && (
                    <>
                      <button 
                        onClick={handleBlockUser}
                        style={{
                          width: "100%",
                          padding: "10px 20px",
                          background: "none",
                          border: "none",
                          textAlign: "left",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          color: "#ff4444"
                        }}
                      >
                        <FaBan /> {isReceiverBlocked ? "Unblock User" : "Block User"}
                      </button>
                      <button 
                        onClick={handleMarkResolved}
                        style={{
                          width: "100%",
                          padding: "10px 20px",
                          background: "none",
                          border: "none",
                          textAlign: "left",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          color: "#00C851"
                        }}
                      >
                        <FaCheck /> Mark as Resolved
                      </button>
                    </>
                  )}
                  <button 
                    onClick={handleExportChat}
                    style={{
                      width: "100%",
                      padding: "10px 20px",
                      background: "none",
                      border: "none",
                      textAlign: "left",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      color: "#2196F3"
                    }}
                  >
                    <FaPaperPlane /> Export Chat
                  </button>
                  <div style={{ height: "1px", background: "#eee", margin: "5px 0" }}></div>
                  <button 
                    onClick={handleDeleteChat}
                    style={{
                      width: "100%",
                      padding: "10px 20px",
                      background: "none",
                      border: "none",
                      textAlign: "left",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      color: "#f44336"
                    }}
                  >
                    <FaTimes /> Clear Chat History
                  </button>
                </div>
              )}
            </div>
          )}
          
          <FaInfoCircle style={{ cursor: "pointer", fontSize: "20px", color: "#666", marginLeft: "15px" }} title="Info" />
        </div>
      </div>

      {/* Messages Container */}
      <div className='center'>
        {chat?.messages?.map((message, index) => (
          <div 
            className={`message ${message.senderId === currentUser?.id ? "own" : ""} ${message.senderRole === 'admin' ? "admin-message" : ""}`} 
            key={index}
          >
            <div className='text'>
              {message.img && (
                <img 
                  src={message.img} 
                  alt="uploaded" 
                  style={{ 
                    maxWidth: "300px", 
                    maxHeight: "300px", 
                    borderRadius: "10px",
                    marginBottom: "5px"
                  }}
                />
              )}
              <p>{message.text}</p>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "5px" }}>
                <span style={{ fontSize: "0.75rem", color: "#888" }}>
                  {message.senderName && (
                    <span style={{ fontWeight: "bold", marginRight: "5px" }}>
                      {message.senderName}
                    </span>
                  )}
                  {message.createdAt?.toDate 
                    ? new Date(message.createdAt.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  }
                </span>
                {message.senderRole === 'admin' && (
                  <span style={{ fontSize: "0.7rem", color: "#4CAF50", fontWeight: "bold" }}>
                    <FaUserShield style={{ marginRight: "3px" }} />
                    Admin
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
        
        {/* Image preview when uploading */}
        {img.url && (
          <div className="message own">
            <div className='text'>
              <img 
                src={img.url} 
                alt="upload preview" 
                style={{ 
                  maxWidth: "200px", 
                  maxHeight: "200px", 
                  borderRadius: "10px",
                  marginBottom: "5px"
                }}
              />
              <p>Sending image...</p>
            </div>
          </div>
        )}
        
        <div ref={endRef}></div>
      </div>

      {/* Bottom Input Area */}
      <div className='bottom'>
        <div className='icons'>
          <input 
            type='file' 
            id="file" 
            ref={fileInputRef}
            style={{ display: "none" }} 
            onChange={handleImg} 
            accept="image/*"
          />
          <FaImage 
            style={{ cursor: "pointer", fontSize: "20px", color: "#666" }} 
            onClick={triggerFileInput}
            title="Attach Image"
          />
          <FaCamera 
            style={{ cursor: "pointer", fontSize: "20px", color: "#666", marginLeft: "15px" }} 
            title="Take Photo"
          />
          <FaMicrophone 
            style={{ cursor: "pointer", fontSize: "20px", color: "#666", marginLeft: "15px" }} 
            title="Voice Message"
          />
        </div>
        
        <textarea
          placeholder={(isCurrentUserBlocked || isReceiverBlocked) 
            ? "You cannot send a message" 
            : 'Type a message...'}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            handleTyping();
          }}
          onKeyPress={handleKeyPress}
          disabled={isCurrentUserBlocked || isReceiverBlocked}
          style={{
            flex: 1,
            padding: "12px 15px",
            borderRadius: "25px",
            border: "1px solid #ddd",
            backgroundColor: "#f5f5f5",
            fontSize: "14px",
            resize: "none",
            minHeight: "45px",
            maxHeight: "100px",
            fontFamily: "inherit",
            margin: "0 10px"
          }}
        />
        
        <div className='emoji' style={{ position: "relative" }}>
          <FaSmile 
            style={{ cursor: "pointer", fontSize: "22px", color: "#666" }} 
            onClick={() => setOpen(prev => !prev)}
            title="Emoji"
          />
          {open && (
            <div className="picker" style={{
              position: "absolute",
              bottom: "50px",
              right: "0",
              zIndex: 1000
            }}>
              <EmojiPicker 
                open={open} 
                onEmojiClick={handleEmoji}
                width={300}
                height={400}
              />
            </div>
          )}
        </div>
        
        <button 
          className="sendBtn" 
          onClick={handleSend} 
          disabled={(isCurrentUserBlocked || isReceiverBlocked) || (!text.trim() && !img.file)}
          style={{
            backgroundColor: (isCurrentUserBlocked || isReceiverBlocked) ? "#ccc" : 
                          (!text.trim() && !img.file) ? "#ccc" : "#007bff",
            color: "white",
            border: "none",
            borderRadius: "50%",
            width: "45px",
            height: "45px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: (isCurrentUserBlocked || isReceiverBlocked) || (!text.trim() && !img.file) ? "not-allowed" : "pointer",
            marginLeft: "10px"
          }}
        >
          <FaPaperPlane />
        </button>
      </div>

      {/* Status Messages */}
      {(isCurrentUserBlocked || isReceiverBlocked) && (
        <div style={{
          padding: "10px",
          textAlign: "center",
          backgroundColor: "#ffebee",
          color: "#c62828",
          fontSize: "12px",
          borderRadius: "5px",
          marginTop: "10px"
        }}>
          {isCurrentUserBlocked ? "You are blocked from sending messages" : 
           isReceiverBlocked ? "This user has blocked you" : ""}
        </div>
      )}
    </div>
  );
}

export default FirebaseChats;