import React from "react";
import '../Style/cardStyling.css';
interface CardProps {
  title: string;
  description?: string;
  color?: string;
  glass?: boolean; // if true, applies glassmorphism
}

const CardCompoment: React.FC<CardProps> = ({ title, description, color = "#fff", glass = true }) => {
  const cardStyle: React.CSSProperties = {
    display:"flex",
    flexWrap: "wrap",
    justifyContent: "center", 
    padding: "20px",
    borderRadius: "15px",
    color: "#fff",
    textAlign: "center",
    minWidth: "120px",
    width:"300px",
    background: glass
      ? "rgba(255,255,255,0.15)"
      : color, // if glass, override with semi-transparent background
    backdropFilter: glass ? "blur(15px)" : undefined,
    boxShadow: glass ? "0 8px 32px 0 rgba(31, 38, 135, 0.37)" : undefined,
    border: glass ? "1px solid rgba(255,255,255,0.2)" : undefined,
  
  };

  return (
    <div style={cardStyle}>
      <h3>{title}</h3>
      {description && <p style={{ fontSize: "1.5rem", marginTop: "10px" }}>{description}</p>}
    </div>
  );
};

export default CardCompoment;
