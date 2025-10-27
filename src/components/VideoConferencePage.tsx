import React, { useState, useRef } from "react";
import { ZegoUIKitPrebuilt } from "@zegocloud/zego-uikit-prebuilt";

const APP_ID = 123456789; // 🔹 Replace with your Zego App ID
const SERVER_SECRET = "your_app_sign_here"; // 🔹 Replace with your App Sign
//http://localhost:5173?roomID=123456789
const VideoConferencePage: React.FC = () => {
  const [joined, setJoined] = useState(false);
  const [userName, setUserName] = useState("");
  const [roomID, setRoomID] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [zpInstance, setZpInstance] = useState<any>(null);

  const handleJoin = () => {
    if (!userName || !roomID) {
      alert("Please enter both Room ID and Username");
      return;
    }

    const kitToken = ZegoUIKitPrebuilt.generateKitTokenForTest(
      APP_ID,
      SERVER_SECRET,
      roomID,
      Date.now().toString(),
      userName
    );

    const zp = ZegoUIKitPrebuilt.create(kitToken);
    setZpInstance(zp);
    setJoined(true);

    zp.joinRoom({
      container: containerRef.current!,
      sharedLinks: [
        {
          name: "Copy Link",
          url: `${window.location.origin}?roomID=${roomID}`,
        },
      ],
      scenario: { mode: ZegoUIKitPrebuilt.VideoConference },
      onLeaveRoom: () => {
        setJoined(false);
      },
    });
  };

  // Custom controls for toggling mic/camera/screen share
  const toggleCamera = () => {
    if (zpInstance) {
      const isCameraOn = zpInstance.isCameraOn();
      zpInstance.turnCameraOn(!isCameraOn);
    }
  };

  const toggleMic = () => {
    if (zpInstance) {
      const isMicOn = zpInstance.isMicrophoneOn();
      zpInstance.turnMicrophoneOn(!isMicOn);
    }
  };

  const startScreenShare = () => {
    if (zpInstance) {
      zpInstance.startScreenShare();
    }
  };

  const stopScreenShare = () => {
    if (zpInstance) {
      zpInstance.stopScreenShare();
    }
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        flexDirection: "column",
        background: "#f9fafb",
      }}
    >
      {!joined ? (
        // ====== JOIN PAGE ======
        <div
          style={{
            background: "white",
            padding: "2rem",
            borderRadius: "12px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
            textAlign: "center",
          }}
        >
          <h2 style={{ marginBottom: "1rem" }}>Join Video Conference</h2>
          <input
            type="text"
            placeholder="Enter Room ID"
            value={roomID}
            onChange={(e) => setRoomID(e.target.value)}
            style={{
              padding: "0.5rem",
              marginBottom: "0.5rem",
              width: "100%",
              borderRadius: "8px",
              border: "1px solid #ccc",
            }}
          />
          <input
            type="text"
            placeholder="Enter Your Name"
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            style={{
              padding: "0.5rem",
              marginBottom: "1rem",
              width: "100%",
              borderRadius: "8px",
              border: "1px solid #ccc",
            }}
          />
          <button
            onClick={handleJoin}
            style={{
              padding: "0.7rem 2rem",
              backgroundColor: "#007bff",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
            }}
          >
            Join
          </button>
        </div>
      ) : (
        // ====== VIDEO CONFERENCE PAGE ======
        <>
          <div
            ref={containerRef}
            style={{
              width: "100%",
              height: "80vh",
              borderRadius: "12px",
              overflow: "hidden",
            }}
          />
          {/* ====== CUSTOM CONTROL BUTTONS ====== */}
          <div
            style={{
              marginTop: "1rem",
              display: "flex",
              gap: "1rem",
            }}
          >
            <button
              onClick={toggleCamera}
              style={{
                padding: "0.5rem 1.5rem",
                backgroundColor: "#4CAF50",
                color: "white",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
              }}
            >
              Toggle Camera
            </button>
            <button
              onClick={toggleMic}
              style={{
                padding: "0.5rem 1.5rem",
                backgroundColor: "#2196F3",
                color: "white",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
              }}
            >
              Toggle Mic
            </button>
            <button
              onClick={startScreenShare}
              style={{
                padding: "0.5rem 1.5rem",
                backgroundColor: "#FF9800",
                color: "white",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
              }}
            >
              Start Screen Share
            </button>
            <button
              onClick={stopScreenShare}
              style={{
                padding: "0.5rem 1.5rem",
                backgroundColor: "#f44336",
                color: "white",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
              }}
            >
              Stop Screen Share
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default VideoConferencePage;
