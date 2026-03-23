import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';


// Pages
import HomePage from "./components/HomePage";
//import Register from "./components/RegisterPage";
import RegisterLoginReview from "./components/RegisterLoginReview";
import Dashboard from "./components/Dashboard";
import ClientDashboard from "./components/ReviewerDashboard";
import PaymentPage from "./components/Payment";
import MapPage from "./components/GoogleMap";
import VideoConferencePage from "./components/VideoConferencePage";
import Chats from "./components/Chats";
import AdminAuth from "./components/RegisterPage";
import ErrorPage from "./components/404errorPage";
import ConnectionStatus from './components/ConnectionStatus';

const App: React.FC = () => {
  return (
    <>
      <ToastContainer 
            position="top-right"
            autoClose={3000}
            hideProgressBar={false}
            newestOnTop={false}
            closeOnClick
            rtl={false}
            pauseOnFocusLoss
            draggable
            pauseOnHover
            theme="light"
          />
          <ConnectionStatus />
      <Routes>
        {/* MAIN WHERE APP STARTS */}
        <Route index element={<HomePage />} />

        {/* REGISTRATION ROUTES */}
        <Route path="/admin" element={<AdminAuth />} />
         <Route path="/client" element={<RegisterLoginReview />} />

        {/* DASHBOARDS */}
        <Route path="/adminDashboard" element={<Dashboard />} />
        <Route path="/dashboard" element={<ClientDashboard />} />

        {/* FEATURES */}
        <Route path="/payment" element={<PaymentPage />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/video" element={<VideoConferencePage />} />
        <Route path="/chat" element={<Chats />} />

        {/* ERROR PAGE */}
        <Route path="*" element={<ErrorPage />} />
      </Routes>
    </>
  );
};

export default App;
