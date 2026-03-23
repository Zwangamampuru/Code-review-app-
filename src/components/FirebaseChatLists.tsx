/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import "../Style/FirebaseList.css";
import "../chatGlobal.css"; // Add this
import AddUser from "./AddUsers/AddUser";
import { useUserStore } from "../library/userStore";
import { doc, getDoc, onSnapshot, updateDoc, collection, query, where, getDocs, setDoc } from "firebase/firestore";
import { db } from "../library/firebase";
import { useChatStore } from "../library/chatStore";
import { FaSearch, FaPlus, FaUser, FaUserShield } from "react-icons/fa";
interface ChatItem {
  chatId: string;
  lastMessage: string;
  receiverId: string;
  updatedAt: number;
  isSeen: boolean;
  user: {
    id: string;
    username: string;
    avatar?: string;
    blocked: string[];
    role?: 'admin' | 'user';
    email?: string;
  };
}

function FirebaseChatLists() {
  const [chats, setChats] = useState<ChatItem[]>([]);
  const [addModal, setAddModal] = useState(false);
  const [input, setInput] = useState("");
  const [showAllUsers, setShowAllUsers] = useState(false);
  const [allUsers, setAllUsers] = useState<any[]>([]);

  const currentUser = useUserStore((state) => state.currentUser);
  const changeChat = useChatStore((state) => state.changeChat);

  // Fetch all users for admin
  const fetchAllUsers = async () => {
    if (!currentUser || currentUser.role !== 'admin') return;
    
    try {
      const usersRef = collection(db, "users");
      const q = query(usersRef, where("id", "!=", currentUser.id));
      const querySnapshot = await getDocs(q);
      
      const users = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      setAllUsers(users);
    } catch (error) {
      console.error("Error fetching all users:", error);
    }
  };

  useEffect(() => {
    if (!currentUser?.id) return;

    const unSub = onSnapshot(
      doc(db, "userchats", currentUser.id),
      async (res) => {
        const items = res.data()?.chats || [];

        const promises = items.map(async (item: any) => {
          const userDocRef = doc(db, "users", item.receiverId);
          const userDocSnap = await getDoc(userDocRef);

          const userData = userDocSnap.exists() ? userDocSnap.data() : {};
          
          return {
            ...item,
            user: {
              id: userDocSnap.id,
              username: userData.username || userData.name || "Unknown User",
              email: userData.email || "",
              avatar: userData.avatar || "/default-avatar.png",
              blocked: userData.blocked || [],
              role: userData.role || 'user'
            },
          };
        });

        const chatData = await Promise.all(promises);
        setChats(chatData.sort((a, b) => b.updatedAt - a.updatedAt));
      }
    );

    return () => unSub();
  }, [currentUser]);

  // Fetch all users when component mounts if user is admin
  useEffect(() => {
    if (currentUser?.role === 'admin') {
      fetchAllUsers();
    }
  }, [currentUser]);

  const handleSelect = async (chat: ChatItem) => {
    if (!currentUser) return;

    const userChats = chats.map(({ user, ...rest }) => rest);
    const index = userChats.findIndex((c) => c.chatId === chat.chatId);

    if (index !== -1) {
      userChats[index].isSeen = true;
    }

    try {
      await updateDoc(doc(db, "userchats", currentUser.id), {
        chats: userChats,
      });

      changeChat(chat.chatId, chat.user);
    } catch (error) {
      console.error("Error updating chat:", error);
    }
  };

  // Handle starting a new chat with a user (for admin)
  const startNewChat = async (user: any) => {
    if (!currentUser) return;

    try {
      // Check if chat already exists
      const existingChat = chats.find(chat => chat.user.id === user.id);
      if (existingChat) {
        changeChat(existingChat.chatId, existingChat.user);
        return;
      }

      // Create a new chat document
      const chatRef = doc(collection(db, "chats"));
      await setDoc(chatRef, {
        participants: [currentUser.id, user.id],
        createdAt: new Date().toISOString(),
        messages: []
      });

      // Add chat to current user's chats
      const currentUserChatRef = doc(db, "userchats", currentUser.id);
      const currentUserChatSnap = await getDoc(currentUserChatRef);

      const currentUserChatData = {
        chatId: chatRef.id,
        lastMessage: "Chat started",
        receiverId: user.id,
        updatedAt: Date.now(),
        isSeen: true
      };

      if (currentUserChatSnap.exists()) {
        await updateDoc(currentUserChatRef, {
          chats: [...(currentUserChatSnap.data().chats || []), currentUserChatData]
        });
      } else {
        await setDoc(currentUserChatRef, {
          chats: [currentUserChatData]
        });
      }

      // Add chat to other user's chats
      const otherUserChatRef = doc(db, "userchats", user.id);
      const otherUserChatSnap = await getDoc(otherUserChatRef);

      const otherUserChatData = {
        chatId: chatRef.id,
        lastMessage: "Chat started",
        receiverId: currentUser.id,
        updatedAt: Date.now(),
        isSeen: false
      };

      if (otherUserChatSnap.exists()) {
        await updateDoc(otherUserChatRef, {
          chats: [...(otherUserChatSnap.data().chats || []), otherUserChatData]
        });
      } else {
        await setDoc(otherUserChatRef, {
          chats: [otherUserChatData]
        });
      }

      // Open the new chat
      changeChat(chatRef.id, {
        id: user.id,
        username: user.username || user.name,
        email: user.email,
        avatar: user.avatar || "/default-avatar.png",
        blocked: user.blocked || [],
        role: user.role
      });

      setShowAllUsers(false);
    } catch (error) {
      console.error("Error starting new chat:", error);
    }
  };

  const filteredChats = chats.filter((c) =>
    c.user.username.toLowerCase().includes(input.toLowerCase())
  );

  const filteredAllUsers = allUsers.filter((user) =>
    user.username?.toLowerCase().includes(input.toLowerCase()) ||
    user.email?.toLowerCase().includes(input.toLowerCase()) ||
    user.name?.toLowerCase().includes(input.toLowerCase())
  );

  return (
     <div className="chatList glass-effect">
      <div className="chatList-header">
        <h3 className="brown-text">Messages</h3>
        {currentUser?.role === 'admin' && (
          <div className="admin-controls">
            <button 
              className="admin-toggle-btn brown-bg"
              onClick={() => setShowAllUsers(!showAllUsers)}
            >
              {showAllUsers ? 'Show Chats' : 'Show All Users'}
            </button>
          </div>
        )}
      </div>

      <div className="search">
        <div className="searchbar">
          <FaSearch className="search-icon brown-text" />
          <input
            type="text"
            placeholder="Search..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="brown-border"
          />
        </div>

        <button
          className="add-btn brown-bg"
          onClick={() => setAddModal(!addModal)}
          title="Add new contact"
        >
          <FaPlus />
        </button>
      </div>

      {showAllUsers && currentUser?.role === 'admin' ? (
        // Show all users for admin
        <div className="users-list">
          <div className="users-header">
            <h4>All Users ({allUsers.length})</h4>
          </div>
          {filteredAllUsers.map((user) => (
            <div
              key={user.id}
              className="user-item"
              onClick={() => startNewChat(user)}
            >
              <div className="user-avatar">
                <img
                  src={user.avatar || "/default-avatar.png"}
                  alt={user.username || user.name}
                />
                {user.role === 'admin' && (
                  <span className="admin-badge">
                    <FaUserShield />
                  </span>
                )}
              </div>
              <div className="user-info">
                <div className="user-name">
                  <span>{user.username || user.name || "User"}</span>
                  {user.role === 'admin' && <span className="role-badge">Admin</span>}
                </div>
                <p className="user-email">{user.email || "No email"}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        // Show existing chats
        <div className="chats-list">
          {filteredChats.map((chat) => (
            <div
              key={chat.chatId}
              className="chat-item"
              onClick={() => handleSelect(chat)}
              style={{
                backgroundColor: chat.isSeen ? "transparent" : "rgba(81, 131, 254, 0.1)",
              }}
            >
              <div className="chat-avatar">
                <img
                  src={
                    chat.user.blocked?.includes(currentUser!.id)
                      ? "/blocked.png"
                      : chat.user.avatar || "/default-avatar.png"
                  }
                  alt={chat.user.username}
                />
                {chat.user.role === 'admin' && (
                  <span className="admin-badge">
                    <FaUserShield />
                  </span>
                )}
              </div>

              <div className="chat-texts">
                <div className="chat-header">
                  <span className="chat-username">
                    {chat.user.blocked?.includes(currentUser!.id)
                      ? "Blocked User"
                      : chat.user.username}
                  </span>
                  <span className="chat-time">
                    {new Date(chat.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="chat-message">
                  {chat.lastMessage || "No messages yet"}
                </p>
                {!chat.isSeen && <div className="unread-badge"></div>}
              </div>
            </div>
          ))}
        </div>
      )}

      {addModal && <AddUser />}

      {filteredChats.length === 0 && !showAllUsers && (
        <div className="empty-state">
          <FaUser className="empty-icon" />
          <p>No chats yet</p>
          <button onClick={() => setAddModal(true)} className="start-chat-btn">
            Start a new chat
          </button>
        </div>
      )}

      {showAllUsers && filteredAllUsers.length === 0 && (
        <div className="empty-state">
          <FaUser className="empty-icon" />
          <p>No users found</p>
        </div>
      )}
    </div>
  );
}

export default FirebaseChatLists;