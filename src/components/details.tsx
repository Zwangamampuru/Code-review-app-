
import "../Style/details.css";
import { auth, db } from "../library/firebase";
import { useChatStore } from "../library/chatStore";
import { useUserStore } from "../library/userStore";
import { arrayRemove, arrayUnion, doc, updateDoc } from "firebase/firestore";
import { FaCog, FaShieldAlt, FaImages, FaFile, FaSignOutAlt } from 'react-icons/fa';

function Chatdetails() {
  const { user, isReceiverBlocked, changeBlock } = useChatStore();
  const currentUser = useUserStore((state) => state.currentUser);

  const handleBlock = async () => {
    if (!user || !currentUser) return;

    const userDocRef = doc(db, "users", currentUser.id);

    try {
      await updateDoc(userDocRef, {
        blocked: isReceiverBlocked
          ? arrayRemove(user.id)
          : arrayUnion(user.id),
      });

      changeBlock();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="detail">
      <div className="user">
        <img 
          src={user?.avatar || "/default-avatar.png"} 
          alt={user?.username || "User"} 
        />
        <h2>{user?.username || "Unknown User"}</h2>
        <p>Last seen recently...</p>
      </div>

      <div className="info">
        <div className="option">
          <div className="title">
            <FaCog />
            <span>Chat Settings</span>
          </div>
        </div>

        <div className="option">
          <div className="title">
            <FaShieldAlt />
            <span>Privacy & Help</span>
          </div>
        </div>

        <div className="option">
          <div className="title">
            <FaImages />
            <span>Shared photos</span>
          </div>
        </div>

        <div className="option">
          <div className="title">
            <FaFile />
            <span>Shared Files</span>
          </div>
        </div>

        <button onClick={handleBlock}>
          {isReceiverBlocked ? "Unblock User" : "Block User"}
        </button>

        <button className="logout" onClick={() => auth.signOut()}>
          <FaSignOutAlt /> Logout
        </button>
      </div>
    </div>
  );
}

export default Chatdetails;
