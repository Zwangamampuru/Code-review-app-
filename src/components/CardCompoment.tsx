import { useState } from "react";
import "../Style/cardStyling.css";
interface cardprops{
    title :string;
    description :string;
    color:string;

    
}


const CardCompoment: React.FC<cardprops> =({title,description,color}) => {
     const  [flipped,setFlipped] = useState(false);
      const handleTouch =() =>{
        setFlipped(!flipped);
      }
    return (
        <div className="card ${flipped? 'flipped' : '' }" style={{  background : color , display: 'inline-block'}} onClick={handleTouch}>
            <div className="card-content">
                <h2>{title}</h2>
                <p>{description}</p>
            </div>
        </div>
    );
}

export default CardCompoment;