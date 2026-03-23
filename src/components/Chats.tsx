import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";

import { useChatStore } from "../library/chatStore";
import { useUserStore } from "../library/userStore";
import { auth } from "../library/firebase";

import "../Style/chats.css";
import "../chatGlobal.css"; // Add this
import Chatdetails from "./details";
import FirebaseChats from "./firebaseChats";
import Chatlist from "./list";

function Chats() {
  const fetchUserInfo = useUserStore((state) => state.fetchUserInfo);
  const chatId = useChatStore((state) => state.chatId);

  useEffect(() => {
    const unSub = onAuthStateChanged(auth, (user) => {
      fetchUserInfo(user?.uid ?? null);
    });

    return () => unSub();
  }, [fetchUserInfo]);

  return (
    <div className="chats-container glass-effect-dark">
      <div className="chats-wrapper">
        <Chatlist />
        {chatId ? (
          <>
            <FirebaseChats />
            <Chatdetails />
          </>
        ) : (
          <div className="no-chat-selected">
            <div className="no-chat-content">
              <div className="no-chat-icon">💬</div>
              <h2 className="brown-text">Select a chat to start messaging</h2>
              <p className="brown-light">Choose a conversation from the list to begin chatting</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Chats;