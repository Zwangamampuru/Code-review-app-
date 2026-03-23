/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useEffect, useRef, useState } from "react";
import "../Style/SoundButton.css";

const PANIC_SOUND_URL = "/panic-sound.mp3";

const PanicCameraMapBackground: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const recordingRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(new Audio(PANIC_SOUND_URL));

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);
  const [panicActive, setPanicActive] = useState(false);
  const [showDialog, setShowDialog] = useState(true);

  useEffect(() => {
    setShowDialog(true);
  }, []);

  const handlePanic = async () => {
    try {
      setPanicActive(true);

      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(err => console.error(err));

      if (navigator.vibrate) navigator.vibrate([500, 200, 500]);

      document.body.classList.add("screen-shake", "screen-flash");

      const userStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setStream(userStream);
      if (videoRef.current) videoRef.current.srcObject = userStream;

      // Take 3 photos
      const capturedPhotos: string[] = [];
      for (let i = 0; i < 3; i++) {
        await new Promise(r => setTimeout(r, 500));
        if (canvasRef.current && videoRef.current) {
          canvasRef.current.width = videoRef.current.videoWidth;
          canvasRef.current.height = videoRef.current.videoHeight;
          const ctx = canvasRef.current.getContext("2d");
          if (!ctx) continue;
          ctx.drawImage(videoRef.current, 0, 0);
          capturedPhotos.push(canvasRef.current.toDataURL("image/png"));
        }
      }
      setPhotos(capturedPhotos);

      // Start video recording
      const recorder = new MediaRecorder(userStream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = e => chunks.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "video/mp4" });
        if (recordingRef.current) recordingRef.current.src = URL.createObjectURL(blob);
      };
      recorder.start();
      setMediaRecorder(recorder);
      setRecording(true);

    } catch (err) {
      console.error("Camera access error:", err);
      alert("Camera access denied or error occurred!");
      setPanicActive(false);
      document.body.classList.remove("screen-shake", "screen-flash");
    }
  };

  const stopRecording = () => {
    mediaRecorder?.stop();
    setRecording(false);
    setTimeout(() => {
      document.body.classList.remove("screen-shake", "screen-flash");
      setPanicActive(false);
    }, 500);
  };

  return (
    <div style={{ textAlign: "center", padding: "20px", color: "#fff", position: "relative" }}>
      {/* Google Maps Background */}
      <iframe
        className="background-map"
        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3153.086674738927!2d-122.4206793846816!3d37.77851977975809!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8085808e5b8c3e15%3A0x8f24ab0d485a9140!2sSan+Francisco%2C+CA!5e0!3m2!1sen!2sus!4v1699845092732!5m2!1sen!2sus"
        width="100%"
        height="100%"
        style={{ position: "fixed", top: 0, left: 0, border: 0, zIndex: -1 }}
        allowFullScreen
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      ></iframe>

      {/* Emergency Dialog */}
      {showDialog && (
        <div style={{
          position: "fixed",
          top: 0, left: 0,
          width: "100%", height: "100%",
          backgroundColor: "rgba(0,0,0,0.6)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 10000
        }}>
          <div style={{
            backgroundColor: "#fff",
            color: "#000",
            padding: "30px",
            borderRadius: "15px",
            maxWidth: "400px",
            textAlign: "center",
            boxShadow: "0 0 15px rgba(0,0,0,0.5)"
          }}>
            <h2>Emergency Notice</h2>
            <p>This Panic Button must be used <strong>in emergency situations only</strong>.</p>
            <button
              style={{
                padding: "10px 20px",
                border: "none",
                borderRadius: "8px",
                backgroundColor: "red",
                color: "#fff",
                fontWeight: "bold",
                cursor: "pointer"
              }}
              onClick={() => setShowDialog(false)}
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* Panic Button */}
      <div className="glass-card">
      <button className="panic-hover" onClick={handlePanic} disabled={panicActive}>
        PANIC
      </button>

      {/* Camera Preview */}
      <div style={{ marginTop: "20px" }}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          style={{ width: "300px", borderRadius: "10px", boxShadow: "0 0 15px rgba(0,0,0,0.3)" }}
        ></video>
      </div>

      <canvas ref={canvasRef} style={{ display: "none" }}></canvas>

      {/* Photos */}
      <div style={{ marginTop: "20px" }}>
        <h4>Photos:</h4>
        {photos.map((p, i) => (
          <img key={i} src={p} alt={`photo-${i}`} style={{ width: "100px", marginRight: "10px", borderRadius: "5px" }} />
        ))}
      </div>

      {/* Video Recording */}
      <div style={{ marginTop: "20px" }}>
        <h4>Video Recording:</h4>
        <video ref={recordingRef} controls style={{ width: "300px", borderRadius: "10px" }}></video>
        {recording && <br />}
        {recording && <button onClick={stopRecording} style={{ marginTop: "10px" }}>Stop Recording</button>}
      </div>
    </div>
    </div>
  );
};

export default PanicCameraMapBackground;
