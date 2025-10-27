import React, { useState } from "react";
import { motion } from "framer-motion";
import "../Style/payment.css";

const CreditCardCheckout: React.FC = () => {
  const [cardNumber, setCardNumber] = useState<string>("");
  const [cardHolder, setCardHolder] = useState<string>("");
  const [expiry, setExpiry] = useState<string>("");
  const [cvv, setCvv] = useState<string>("");
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [cardColor, setCardColor] = useState<string>("#A99156");
  const [showSuccess, setShowSuccess] = useState<boolean>(false);

  const [errors, setErrors] = useState<{
    cardNumber?: boolean;
    cardHolder?: boolean;
    expiry?: boolean;
    cvv?: boolean;
  }>({});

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

    const newErrors = {
      cardNumber: !cardNumValid,
      cardHolder: !nameValid,
      expiry: !expiryValid,
      cvv: !cvvValid,
    };

    setErrors(newErrors);

    const hasErrors = Object.values(newErrors).some(Boolean);
    if (hasErrors) {
      setCardColor("red");
      alert("⚠️ Invalid details — please correct the fields in red.");
    } else {
      setCardColor("green");
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        window.location.href = "/BookingConfirmPage"; // redirect
      }, 2000);
    }
  };

  const handleFocus = () => setIsFlipped(true);
  const handleBlur = () => setIsFlipped(false);

  return (
    <div className="checkout-container">
      <div className="card-wrapper">
        <motion.div
          className="credit-card"
          style={{ backgroundColor: cardColor }}
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="card-front">
            <h2>{cardNumber || "**** **** **** ****"}</h2>
            <p>{cardHolder || "Cardholder Name"}</p>
            <p>{expiry || "MM/YY"}</p>
          </div>

          <div className="card-back">
            <p>CVV: {cvv || "***"}</p>
          </div>
        </motion.div>
      </div>

      <div className="form">
        <input
          type="text"
          placeholder="Card Number (Visa only)"
          className={errors.cardNumber ? "error" : ""}
          maxLength={16}
          value={cardNumber}
          onChange={(e) => setCardNumber(e.target.value)}
        />
        <input
          type="text"
          placeholder="Cardholder Name"
          className={errors.cardHolder ? "error" : ""}
          value={cardHolder}
          onChange={(e) => setCardHolder(e.target.value)}
        />
        <input
          type="text"
          placeholder="Expiry (MM/YY)"
          className={errors.expiry ? "error" : ""}
          maxLength={5}
          value={expiry}
          onChange={(e) => setExpiry(e.target.value)}
        />
        <input
          type="password"
          placeholder="CVV"
          className={errors.cvv ? "error" : ""}
          maxLength={3}
          value={cvv}
          onChange={(e) => setCvv(e.target.value)}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />

        <button onClick={validateInputs}>Pay Now</button>

        <button
          className="bank-btn"
          onClick={() =>
            window.open("https://www.onlinebanking.example.com", "_blank")
          }
        >
          Pay via Bank App
        </button>
      </div>

      {/* ✅ Success Animation */}
      {showSuccess && (
        <motion.div
          className="success-popup"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 10 }}
        >
          <div className="checkmark">&#10003;</div>
          <p>Payment Successful!</p>
        </motion.div>
      )}
    </div>
  );
};

export default CreditCardCheckout;
