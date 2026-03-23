/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import "../Style/payment.css";
const GOOGLE_MAPS_API_KEY = "AIzaSyC4dabJ26Jdk90VR2vOgkRZrjYFZeMb-44"; // Replace with your key

const CreditCardWithMap: React.FC = () => {
  const [cardNumber, setCardNumber] = useState<string>("");
  const [cardHolder, setCardHolder] = useState<string>("");
  const [expiry, setExpiry] = useState<string>("");
  const [cvv, setCvv] = useState<string>("");
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [cardColor, setCardColor] = useState<string>("#A99156");
  const [showSuccess, setShowSuccess] = useState<boolean>(false);

  const [lat, setLat] = useState<number>(-26.2041);
  const [lng, setLng] = useState<number>(28.0473);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
      });
    }
  }, []);

  const validateInputs = () => {
    const cardNumValid = /^4[0-9]{15}$/.test(cardNumber.replace(/\s/g, ""));
    const expiryValid = (() => {
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) return false;
      const [month, year] = expiry.split("/").map(Number);
      const now = new Date();
      const expiryDate = new Date(2000 + year, month);
      const currentDate = new Date(now.getFullYear(), now.getMonth() + 1);
      return expiryDate >= currentDate;
    })();
    const cvvValid = /^\d{3}$/.test(cvv);
    const nameValid = cardHolder.trim().length > 0;

    const hasErrors = !cardNumValid || !expiryValid || !cvvValid || !nameValid;
    if (hasErrors) {
      setCardColor("red");
      alert("⚠️ Invalid card details!");
    } else {
      setCardColor("#A99156"); // keep gold-brown even after success
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    }
  };

  const handleFocus = () => setIsFlipped(true);
  const handleBlur = () => setIsFlipped(false);

  return (
    <div className="checkout-container">
      {/* Google Map Background */}
      <iframe
        title="map-background"
        src={`https://www.google.com/maps?q=${lat},${lng}&hl=es;z=14&output=embed`}
        className="map-background"
        frameBorder="0"
      ></iframe>

      {/* Credit Card */}
      <div className="card-wrapper">
        <motion.div
          className="credit-card"
          style={{ backgroundColor: cardColor }}
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="card-front">
            <div className="card-logo">VISA</div>
            <h2>{cardNumber || "**** **** **** ****"}</h2>
            <p>{cardHolder || "Cardholder Name"}</p>
            <p>{expiry || "MM/YY"}</p>
          </div>
          <div className="card-back" style={{ backgroundColor: cardColor }}>
            <p>CVV: {cvv || "***"}</p>
            <div className="card-logo-back">VISA</div>
          </div>
        </motion.div>
      </div>

      {/* Form */}
      <div className="form">
        <input
          type="text"
          placeholder="Card Number (Visa only)"
          maxLength={16}
          value={cardNumber}
          onChange={(e) => setCardNumber(e.target.value)}
        />
        <input
          type="text"
          placeholder="Cardholder Name"
          value={cardHolder}
          onChange={(e) => setCardHolder(e.target.value)}
        />
        <input
          type="text"
          placeholder="Expiry (MM/YY)"
          maxLength={5}
          value={expiry}
          onChange={(e) => setExpiry(e.target.value)}
        />
        <input
          type="password"
          placeholder="CVV"
          maxLength={3}
          value={cvv}
          onChange={(e) => setCvv(e.target.value)}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
        <button onClick={validateInputs}>Pay Now</button>
      </div>

      {showSuccess && <div className="success-popup">Payment Successful!</div>}
    </div>
  );
};

export default CreditCardWithMap;
