import "../Style/lists.css";
import "../chatGlobal.css";
import UserInfo from './userInfo';
import FirebaseChatLists from './FirebaseChatLists';

const Chatlist: React.FC = () => {
  return (
    <div className='list glass-effect-dark'>
      <UserInfo/>
      <FirebaseChatLists/>
    </div>
  );
}

export default Chatlist;