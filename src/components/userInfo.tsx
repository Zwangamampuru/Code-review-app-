import { useUserStore } from "../library/userStore";
import "../Style/userInfo.css";
import "../chatGlobal.css";

function UserInfo() {
     const { currentUser } = useUserStore();
     
    return (
        <div className="userInfo glass-effect">
           <div className="user">
             <img 
               src={currentUser?.avatar || "/default-avatar.png"} 
               alt={currentUser?.username || "User"}
             />
            <h2 className="brown-text">
              {currentUser?.username || "User"}
            </h2>
            </div>
            <div className="icons">
              <div className="status-indicator">
                <div className="status-dot online"></div>
              </div>
            </div>
        </div>
    );
}

export default UserInfo;