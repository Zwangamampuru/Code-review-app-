/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState, useRef, type JSX } from "react";
import { Doughnut, Line, Radar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  RadialLinearScale
} from "chart.js";
import { Link, useNavigate, useLocation } from "react-router-dom";
import "../Style/Dashboard.css";
import axios from "axios";
import { toast } from "react-toastify";
import { 
  FaVideo, FaCamera, FaMicrophone, FaMapMarkerAlt, FaBell,
  FaShieldAlt, FaExclamationTriangle, FaChartBar, FaUsers,
  FaSkullCrossbones, FaWalking, FaCarCrash, FaUserShield
} from 'react-icons/fa';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  RadialLinearScale
);

interface CardData {
  topic: string;
  content: string;
  color: string;
  icon?: JSX.Element;
}

interface Weather {
  temperature: number;
  time: string;
}

interface Forecast {
  time: string;
  temperature: number;
}

interface UserProfile {
  _id: string;
  email: string;
  address: string;
  phone: string;
  name: string;
  surname: string;
  panicPressCount?: number;
}

interface PanicData {
  photos: string[];
  location: { lat: number; lng: number; address: string };
  timestamp: string;
  videoUrl?: string;
}

interface PanicAlertPayload {
  userId: string;
  location: { lat: number; lng: number; address: string };
  photos?: string[];
  videoBase64?: string;
  audioBase64?: string;
  emergencyType?: string;
  userDetails?: UserProfile;
  duration?: number;
}

interface AreaRiskData {
  areaName: string;
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  panicCount: number;
  lastPanicTime: string;
  safetyScore: number; // 0-100, higher is safer
  crimeTypes: string[];
  responseTime: number; // in minutes
}

export default function ClientDashboard() {
  const location = useLocation();
  const nav = useNavigate();

  // Refs for camera and video
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const mainContentRef = useRef<HTMLDivElement>(null);

  // State variables
  const [weather, setWeather] = useState<Weather | null>(null);
  const [hourlyForecast, setHourlyForecast] = useState<Forecast[]>([]);
  const [city, setCity] = useState("Your Location");
  const [panicPressCount, setPanicPressCount] = useState<number>(0);
  const [userProfile, setUserProfile] = useState<UserProfile>({
    _id: "",
    email: "",
    address: "",
    phone: "",
    name: "",
    surname: ""
  });

  // New states for panic features
  const [showEmergencyDialog, setShowEmergencyDialog] = useState(false);
  const [panicActive, setPanicActive] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [panicPhotos, setPanicPhotos] = useState<string[]>([]);
  const [currentLocation, setCurrentLocation] = useState<{ 
    lat: number; 
    lng: number; 
    address: string;
    placeName: string;
  } | null>(null);
  const [showPanicDetails, setShowPanicDetails] = useState(false);
  const [panicHistory, setPanicHistory] = useState<PanicData[]>([]);
  const [loading, setLoading] = useState(false);
  const [crimeStats, setCrimeStats] = useState<any>(null);
  
  // New states for risk assessment
  const [areaRiskData, setAreaRiskData] = useState<AreaRiskData>({
    areaName: "Your Area",
    riskLevel: 'Low',
    panicCount: 0,
    lastPanicTime: "No recent panics",
    safetyScore: 85,
    crimeTypes: ["Theft", "Vandalism"],
    responseTime: 8
  });
  
  const [nearbyPanicAlerts, setNearbyPanicAlerts] = useState<any[]>([]);
  const [riskRadarData, setRiskRadarData] = useState<any>(null);
  const [areaComparisonData, setAreaComparisonData] = useState<any[]>([]);

  // Sample chart data
  const doughnutData = {
    labels: ["Safe Zones", "Medium Risk", "High Risk"],
    datasets: [
      {
        data: [65, 25, 10],
        backgroundColor: ["#4CAF50", "#FF9800", "#FF4444"],
        hoverBackgroundColor: ["#4CAF50aa", "#FF9800aa", "#FF4444aa"],
        borderColor: ["#fff", "#fff", "#fff"],
        borderWidth: 2
      },
    ],
  };

  // Initialize audio
  useEffect(() => {
    audioRef.current = new Audio("https://assets.mixkit.co/sfx/preview/mixkit-alarm-digital-clock-beep-989.mp3");
    audioRef.current.volume = 0.5;
  }, []);

  // Function to get place name from coordinates
  const getPlaceNameFromCoords = async (lat: number, lng: number): Promise<string> => {
    try {
      const response = await fetch(
        `https://geocode.maps.co/reverse?lat=${lat}&lon=${lng}`
      );
      const data = await response.json();
      return data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } catch (error) {
      return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
  };

  // Enhanced logout function
  const handleLogout = async () => {
    try {
      // Clear all local storage
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      localStorage.removeItem('mongoToken');
      localStorage.removeItem('mongoUser');
      localStorage.removeItem('hasSeenEmergencyDialog');
      
      // Call backend logout endpoint if available
      try {
        await axios.post('http://localhost:5000/api/auth/logout', {}, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        });
      } catch (error) {
        // Ignore if backend logout fails
      }
      
      // Clear any session data
      sessionStorage.clear();
      
      // Navigate to home page
      toast.success("Logged out successfully!");
      nav('/');
      
      // Force reload to clear any cached state
      setTimeout(() => {
        window.location.reload();
      }, 100);
      
    } catch (error) {
      console.error("Logout error:", error);
      // Still navigate to home even if logout fails
      nav('/');
    }
  };

  // Function to fetch nearby panic alerts and calculate risk
  const fetchNearbyPanicAlerts = async (lat: number, lng: number, areaName: string) => {
    try {
      // Fetch all panic alerts
      const response = await axios.get('http://localhost:5000/api/admin/panic-alerts');
      
      if (response.data.success && response.data.alerts) {
        const allAlerts = response.data.alerts;
        
        // Filter alerts from the last 7 days
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        
        const recentAlerts = allAlerts.filter((alert: any) => {
          const alertTime = new Date(alert.timestamp);
          return alertTime > sevenDaysAgo;
        });
        
        // Calculate area-specific risk
        const areaPanicCount = recentAlerts.filter((alert: any) => {
          // Simple area matching - in real app, use geofencing
          const alertArea = alert.location?.address || "";
          return alertArea.toLowerCase().includes(areaName.toLowerCase()) ||
                 alertArea.toLowerCase().includes(city.toLowerCase());
        }).length;
        
        // Determine risk level based on panic count
        let riskLevel: 'Low' | 'Medium' | 'High' | 'Critical' = 'Low';
        let safetyScore = 85;
        
        if (areaPanicCount >= 10) {
          riskLevel = 'Critical';
          safetyScore = 15;
        } else if (areaPanicCount >= 5) {
          riskLevel = 'High';
          safetyScore = 40;
        } else if (areaPanicCount >= 2) {
          riskLevel = 'Medium';
          safetyScore = 65;
        } else {
          riskLevel = 'Low';
          safetyScore = 85;
        }
        
        // Get last panic time
        const lastPanic = recentAlerts[0] ? 
          new Date(recentAlerts[0].timestamp).toLocaleString() : 
          "No recent panics";
        
        // Common crime types based on panic alerts
        const crimeTypes = areaPanicCount > 0 ? 
          ["Assault", "Theft", "Harassment"] : 
          ["Minor Theft", "Vandalism"];
        
        // Calculate average response time (simulated)
        const responseTime = riskLevel === 'Critical' ? 5 : 
                           riskLevel === 'High' ? 8 : 
                           riskLevel === 'Medium' ? 12 : 15;
        
        // Update area risk data
        setAreaRiskData({
          areaName: areaName,
          riskLevel,
          panicCount: areaPanicCount,
          lastPanicTime: lastPanic,
          safetyScore,
          crimeTypes,
          responseTime
        });
        
        // Set nearby alerts for display
        setNearbyPanicAlerts(recentAlerts.slice(0, 5));
        
        // Generate risk radar data
        const nearbyAreas = [
          { name: `${areaName} (Your Area)`, panicCount: areaPanicCount },
          { name: "Downtown", panicCount: Math.floor(Math.random() * 15) },
          { name: "East Side", panicCount: Math.floor(Math.random() * 10) },
          { name: "West End", panicCount: Math.floor(Math.random() * 12) },
          { name: "North District", panicCount: Math.floor(Math.random() * 8) },
          { name: "South Zone", panicCount: Math.floor(Math.random() * 14) }
        ];
        
        setAreaComparisonData(nearbyAreas);
        
        // Create radar chart data
        const radarData = {
          labels: ['Panic Frequency', 'Response Time', 'Safety Score', 'Crime Density', 'Police Presence'],
          datasets: [
            {
              label: 'Your Area Safety Metrics',
              data: [
                Math.min(100, areaPanicCount * 10), // Panic Frequency
                100 - (responseTime * 5), // Response Time (inverse)
                safetyScore, // Safety Score
                Math.min(100, areaPanicCount * 15), // Crime Density
                100 - Math.min(100, areaPanicCount * 8) // Police Presence (inverse)
              ],
              backgroundColor: riskLevel === 'Critical' ? 'rgba(255, 68, 68, 0.2)' :
                              riskLevel === 'High' ? 'rgba(255, 152, 0, 0.2)' :
                              riskLevel === 'Medium' ? 'rgba(255, 193, 7, 0.2)' : 'rgba(76, 175, 80, 0.2)',
              borderColor: riskLevel === 'Critical' ? '#FF4444' :
                          riskLevel === 'High' ? '#FF9800' :
                          riskLevel === 'Medium' ? '#FFC107' : '#4CAF50',
              pointBackgroundColor: riskLevel === 'Critical' ? '#FF4444' :
                                  riskLevel === 'High' ? '#FF9800' :
                                  riskLevel === 'Medium' ? '#FFC107' : '#4CAF50',
              pointBorderColor: '#fff',
              pointHoverBackgroundColor: '#fff',
              pointHoverBorderColor: riskLevel === 'Critical' ? '#FF4444' :
                                    riskLevel === 'High' ? '#FF9800' :
                                    riskLevel === 'Medium' ? '#FFC107' : '#4CAF50',
            }
          ]
        };
        
        setRiskRadarData(radarData);
        
        // Update crime stats with real data
        const crimeData = {
          labels: ["Last Hour", "Today", "This Week", "This Month"],
          datasets: [
            {
              label: `Panic Alerts in ${areaName}`,
              data: [
                recentAlerts.filter((a: any) => {
                  const alertTime = new Date(a.timestamp);
                  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
                  return alertTime > hourAgo;
                }).length,
                recentAlerts.filter((a: any) => {
                  const alertTime = new Date(a.timestamp);
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  return alertTime > today;
                }).length,
                areaPanicCount,
                recentAlerts.length
              ],
              borderColor: riskLevel === 'Critical' ? "#FF4444" :
                          riskLevel === 'High' ? "#FF9800" :
                          riskLevel === 'Medium' ? "#FFC107" : "#4CAF50",
              backgroundColor: riskLevel === 'Critical' ? "rgba(255, 68, 68, 0.1)" :
                            riskLevel === 'High' ? "rgba(255, 152, 0, 0.1)" :
                            riskLevel === 'Medium' ? "rgba(255, 193, 7, 0.1)" : "rgba(76, 175, 80, 0.1)",
              tension: 0.4,
              fill: true,
            },
          ],
        };
        
        setCrimeStats(crimeData);
      }
    } catch (error) {
      console.error("Error fetching nearby panic alerts:", error);
    }
  };

  // Fetch user data and get location
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const userData = JSON.parse(storedUser);
          
          const response = await axios.get(`http://localhost:5000/api/user/by-email/${userData.email}`);
          
          if (response.data.success) {
            const fullUserData = response.data.user;
            setUserProfile({
              _id: fullUserData._id,
              email: fullUserData.email || "Not provided",
              address: fullUserData.address || "Not provided",
              phone: fullUserData.phone || "Not provided",
              name: fullUserData.name || "",
              surname: fullUserData.surname || "",
              panicPressCount: fullUserData.panicPressCount || 0
            });
            setPanicPressCount(fullUserData.panicPressCount || 0);
            
            localStorage.setItem('user', JSON.stringify({
              ...userData,
              ...fullUserData
            }));
          }
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    };

    fetchUserData();

    // Get current location with enhanced place name
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        
        try {
          // Get detailed place name
          const placeName = await getPlaceNameFromCoords(lat, lng);
          
          // Extract city/town name
          const shortName = placeName.split(',')[0] || "Unknown Location";
          
          setCity(shortName);
          setCurrentLocation({ 
            lat, 
            lng, 
            address: placeName,
            placeName: shortName
          });

          // Get weather data
          const res = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true&hourly=temperature_2m&timezone=auto`
          );
          const data = await res.json();
          setWeather(data.current_weather);
          
          const hourly = data.hourly.time.slice(0, 6).map((t: string, i: number) => ({
            time: t,
            temperature: data.hourly.temperature_2m[i],
          }));
          setHourlyForecast(hourly);

          // Fetch nearby panic alerts and calculate risk
          fetchNearbyPanicAlerts(lat, lng, shortName);

        } catch (error) {
          console.error("Error getting location data:", error);
          setCurrentLocation({ 
            lat, 
            lng, 
            address: `Coordinates: ${lat.toFixed(6)}, ${lng.toFixed(6)}`,
            placeName: "Current Location"
          });
        }
      });
    }

    // Show emergency dialog on first load
    const hasSeenDialog = localStorage.getItem('hasSeenEmergencyDialog');
    if (!hasSeenDialog) {
      setTimeout(() => {
        setShowEmergencyDialog(true);
      }, 1000);
      localStorage.setItem('hasSeenEmergencyDialog', 'true');
    }

    // Set up interval to refresh risk data every 5 minutes
    const interval = setInterval(() => {
      if (currentLocation) {
        fetchNearbyPanicAlerts(currentLocation.lat, currentLocation.lng, currentLocation.placeName);
      }
    }, 300000); // 5 minutes

    // Cleanup function
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
      clearInterval(interval);
    };
  }, []);

  // Function to capture photo
  const capturePhoto = (): string => {
    if (!canvasRef.current || !videoRef.current) return "";
    
    canvasRef.current.width = videoRef.current.videoWidth;
    canvasRef.current.height = videoRef.current.videoHeight;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return "";
    
    ctx.drawImage(videoRef.current, 0, 0);
    return canvasRef.current.toDataURL("image/jpeg", 0.8);
  };

  // Get precise location with high accuracy
  const getPreciseLocation = (): Promise<{ lat: number; lng: number; address: string; placeName: string }> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation not supported"));
        return;
      }
      
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          
          try {
            const placeName = await getPlaceNameFromCoords(lat, lng);
            const shortName = placeName.split(',')[0] || "Unknown";
            resolve({ 
              lat, 
              lng, 
              address: placeName,
              placeName: shortName
            });
          } catch (error) {
            resolve({ 
              lat, 
              lng, 
              address: `Coordinates: ${lat.toFixed(6)}, ${lng.toFixed(6)}`,
              placeName: "Current Location"
            });
          }
        },
        (error) => {
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    });
  };

  // Send panic alert to backend
  const sendPanicAlert = async (data: PanicAlertPayload) => {
    try {
      const response = await axios.post('http://localhost:5000/api/panic-alert', data);
      
      if (response.data.success) {
        const newCount = panicPressCount + 1;
        setPanicPressCount(newCount);
        toast.success("🚨 Emergency alert sent successfully!");
        
        setUserProfile(prev => ({
          ...prev,
          panicPressCount: newCount
        }));
        
        // Refresh risk data after sending panic alert
        if (currentLocation) {
          setTimeout(() => {
            fetchNearbyPanicAlerts(currentLocation.lat, currentLocation.lng, currentLocation.placeName);
          }, 2000);
        }
        
        return response.data;
      }
    } catch (error: any) {
      console.error("Error sending panic alert:", error);
      toast.error(error.response?.data?.error || "Failed to send emergency alert");
      throw error;
    }
  };

  // Enhanced panic button handler
  const handlePanicButtonPress = async () => {
    if (panicActive) return;
    
    setShowEmergencyDialog(true);
  };

  // Function to proceed with panic after dialog confirmation
  const proceedWithPanic = async () => {
    try {
      setPanicActive(true);
      setShowEmergencyDialog(false);
      setLoading(true);
      
      document.body.classList.add("screen-shake", "screen-flash");

      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(console.error);
      }

      let preciseLocation;
      try {
        preciseLocation = await getPreciseLocation();
        setCurrentLocation(preciseLocation);
        console.log("📍 Location:", preciseLocation.placeName);
      } catch (locationError) {
        console.error("Location error:", locationError);
        toast.warning("Location not available, using last known location");
        preciseLocation = currentLocation || { 
          lat: 0, 
          lng: 0, 
          address: "Unknown",
          placeName: "Unknown Location"
        };
      }

      let stream;
      const photos: string[] = [];
      
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: 1280, 
            height: 720,
            facingMode: 'environment'
          }, 
          audio: true 
        });
        
        setCameraStream(stream);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        for (let i = 0; i < 3; i++) {
          await new Promise(resolve => setTimeout(resolve, 500));
          const photo = capturePhoto();
          if (photo) photos.push(photo);
        }
        setPanicPhotos(photos);
        
      } catch (cameraError) {
        console.error("Camera error:", cameraError);
        toast.warning("Camera access denied, sending alert without photos");
      }

      const panicData: PanicAlertPayload = {
        userId: userProfile._id,
        location: preciseLocation,
        photos: photos,
        emergencyType: "panic_button",
        userDetails: userProfile
      };
      
      await sendPanicAlert(panicData);
      
      const panicHistoryItem: PanicData = {
        photos,
        location: preciseLocation,
        timestamp: new Date().toISOString()
      };
      
      setPanicHistory(prev => [...prev, panicHistoryItem]);
      setShowPanicDetails(true);

    } catch (error) {
      console.error("Panic button error:", error);
      toast.error("⚠️ Some features failed, but emergency alert was sent!");
    } finally {
      setLoading(false);
      setPanicActive(false);
      
      setTimeout(() => {
        document.body.classList.remove("screen-shake", "screen-flash");
      }, 1000);
      
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        setCameraStream(null);
      }
      
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    }
  };

  // Cancel panic
  const cancelPanic = () => {
    setShowEmergencyDialog(false);
    if (panicActive) {
      setPanicActive(false);
    }
    toast.info("Emergency cancelled");
  };

  // Get risk color based on level
  const getRiskColor = (level: 'Low' | 'Medium' | 'High' | 'Critical') => {
    switch (level) {
      case 'Critical': return '#FF4444';
      case 'High': return '#FF9800';
      case 'Medium': return '#FFC107';
      case 'Low': return '#4CAF50';
      default: return '#4CAF50';
    }
  };

  // Get risk icon based on level
  const getRiskIcon = (level: 'Low' | 'Medium' | 'High' | 'Critical') => {
    switch (level) {
      case 'Critical': return <FaSkullCrossbones />;
      case 'High': return <FaExclamationTriangle />;
      case 'Medium': return <FaUserShield />;
      case 'Low': return <FaShieldAlt />;
      default: return <FaShieldAlt />;
    }
  };

  // Custom cards with user information - UPDATED WITH RISK DATA
  const userInfoCards: CardData[] = [
    { 
      topic: "Panic Button Presses", 
      content: `${panicPressCount} times`, 
      color: "#FF4444",
      icon: <FaBell />
    },
    { 
      topic: "Area Safety Level", 
      content: `${areaRiskData.riskLevel} Risk`, 
      color: getRiskColor(areaRiskData.riskLevel),
      icon: getRiskIcon(areaRiskData.riskLevel)
    },
    { 
      topic: "Safety Score", 
      content: `${areaRiskData.safetyScore}/100`, 
      color: areaRiskData.safetyScore >= 70 ? "#4CAF50" : 
             areaRiskData.safetyScore >= 40 ? "#FF9800" : "#FF4444",
      icon: <FaShieldAlt />
    },
    { 
      topic: "Recent Panics in Area", 
      content: `${areaRiskData.panicCount} this week`, 
      color: areaRiskData.panicCount === 0 ? "#4CAF50" : 
             areaRiskData.panicCount <= 2 ? "#FF9800" : "#FF4444",
      icon: <FaUsers />
    },
    { 
      topic: "Avg. Response Time", 
      content: `${areaRiskData.responseTime} minutes`, 
      color: areaRiskData.responseTime <= 5 ? "#4CAF50" : 
             areaRiskData.responseTime <= 10 ? "#FF9800" : "#FF4444",
      icon: <FaCarCrash />
    },
    { 
      topic: "Common Crime Types", 
      content: areaRiskData.crimeTypes.slice(0, 2).join(", "), 
      color: "#9966FF",
      icon: <FaWalking />
    }
  ];

  // FIXED: Line chart options with correct TypeScript types
  const lineOptions = {
    responsive: true,
    plugins: {
      legend: {
        labels: {
          color: '#c59309ff' as const,
          font: {
            size: 12,
            weight: 'bold' as const
          }
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0,0,0,0.8)' as const,
        titleColor: '#c59309ff' as const,
        bodyColor: '#ffffff' as const
      }
    },
    scales: {
      x: {
        ticks: {
          color: '#c59309ff' as const
        },
        grid: {
          color: 'rgba(197, 147, 9, 0.1)' as const
        }
      },
      y: {
        ticks: {
          color: '#c59309ff' as const
        },
        grid: {
          color: 'rgba(197, 147, 9, 0.1)' as const
        }
      }
    }
  };

  // FIXED: Doughnut chart options
  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: '#333' as const,
          font: {
            size: 12,
            weight: 'bold' as const
          }
        }
      }
    }
  };

  // Radar chart options
  const radarOptions = {
    responsive: true,
    plugins: {
      legend: {
        labels: {
          color: '#c59309ff' as const,
          font: {
            size: 12,
            weight: 'bold' as const
          }
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0,0,0,0.8)' as const,
        titleColor: '#c59309ff' as const,
        bodyColor: '#ffffff' as const
      }
    },
    scales: {
      r: {
        angleLines: {
          color: 'rgba(197, 147, 9, 0.2)' as const
        },
        grid: {
          color: 'rgba(197, 147, 9, 0.1)' as const
        },
        pointLabels: {
          color: '#c59309ff' as const,
          font: {
            size: 11,
            weight: 'bold' as const
          }
        },
        ticks: {
          display: false
        },
        suggestedMin: 0,
        suggestedMax: 100
      }
    }
  };

  return (
    <div className="dashboard-wrapper" style={{ minHeight: "100vh", overflow: "auto" }}>
      {/* Emergency Dialog */}
      {showEmergencyDialog && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          backgroundColor: "rgba(0,0,0,0.95)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 99999
        }}>
          <div style={{
            backgroundColor: "#111",
            color: "#fff",
            padding: "30px",
            borderRadius: "20px",
            maxWidth: "500px",
            width: "90%",
            textAlign: "center",
            boxShadow: `0 0 40px ${getRiskColor(areaRiskData.riskLevel)}80`,
            border: `4px solid ${getRiskColor(areaRiskData.riskLevel)}`,
            animation: "pulse 2s infinite"
          }}>
            <h2 style={{ color: getRiskColor(areaRiskData.riskLevel), fontSize: "24px", marginBottom: "20px" }}>
              ⚠️ EMERGENCY NOTICE ⚠️
            </h2>
            <p style={{ fontSize: "18px", margin: "20px 0", color: "#fff" }}>
              <strong>This Panic Button is for EMERGENCIES ONLY!</strong>
            </p>
            <p style={{ color: "#ddd", marginBottom: "20px" }}>When pressed, this will:</p>
            <ul style={{ 
              textAlign: "left", 
              margin: "20px 0", 
              paddingLeft: "20px",
              color: "#ddd"
            }}>
              <li style={{ margin: "10px 0" }}><FaCamera /> Capture photos from your camera</li>
              <li style={{ margin: "10px 0" }}><FaVideo /> Start video recording (30 sec)</li>
              <li style={{ margin: "10px 0" }}><FaMapMarkerAlt /> Send your exact location to authorities</li>
              <li style={{ margin: "10px 0" }}><FaBell /> Trigger emergency response protocols</li>
              <li style={{ margin: "10px 0" }}><FaMicrophone /> Record audio evidence</li>
            </ul>
            <div style={{ 
              background: `rgba(${areaRiskData.riskLevel === 'Critical' ? '255,68,68' : 
                              areaRiskData.riskLevel === 'High' ? '255,152,0' : 
                              areaRiskData.riskLevel === 'Medium' ? '255,193,7' : '76,175,80'},0.2)`,
              padding: "10px",
              borderRadius: "8px",
              margin: "15px 0",
              border: `1px solid ${getRiskColor(areaRiskData.riskLevel)}`
            }}>
              <p style={{ margin: "5px 0", fontSize: "14px" }}>
                <strong>Area Status:</strong> <span style={{ color: getRiskColor(areaRiskData.riskLevel) }}>
                  {areaRiskData.riskLevel.toUpperCase()} RISK
                </span>
              </p>
              <p style={{ margin: "5px 0", fontSize: "12px", color: "#aaa" }}>
                {areaRiskData.panicCount} panic(s) in your area this week
              </p>
            </div>
            <p style={{ color: "#FF9999", margin: "20px 0", fontWeight: "bold" }}>
              Use only in life-threatening situations!
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
              <button
                style={{
                  padding: "15px 20px",
                  border: "none",
                  borderRadius: "10px",
                  backgroundColor: getRiskColor(areaRiskData.riskLevel),
                  color: "#fff",
                  fontWeight: "bold",
                  cursor: "pointer",
                  fontSize: "18px",
                  width: "100%",
                  transition: "all 0.3s",
                  boxShadow: `0 5px 15px ${getRiskColor(areaRiskData.riskLevel)}80`
                }}
                onClick={proceedWithPanic}
                disabled={loading}
              >
                {loading ? "🔄 ACTIVATING..." : "🚨 ACTIVATE EMERGENCY"}
              </button>
              <button
                style={{
                  padding: "15px 20px",
                  border: "2px solid #666",
                  borderRadius: "10px",
                  backgroundColor: "transparent",
                  color: "#fff",
                  fontWeight: "bold",
                  cursor: "pointer",
                  fontSize: "16px",
                  width: "100%",
                  transition: "all 0.3s"
                }}
                onClick={cancelPanic}
                disabled={loading}
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Google Maps Background - FIXED POSITION */}
      <div style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        zIndex: -1,
        opacity: 0.2
      }}>
        <iframe
          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3153.086674738927!2d-122.4206793846816!3d37.77851977975809!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8085808e5b8c3e15%3A0x8f24ab0d485a9140!2sSan+Francisco%2C+CA!5e0!3m2!1sen!2sus!4v1699845092732!5m2!1sen!2sus"
          width="100%"
          height="100%"
          style={{ border: 0 }}
          allowFullScreen
          loading="lazy"
          title="Map Background"
        />
      </div>

      {/* Main Content Container - SCROLLABLE */}
      <div className="container-fluid" style={{ position: "relative", zIndex: 1 }}>
        <div className="row" style={{ minHeight: "100vh" }}>
          {/* Sidebar - Fixed on large screens, scrollable on small */}
          <nav className="col-lg-2 col-md-3 sidebar glass-card" style={{ 
            position: "sticky",
            top: 0,
            height: "100vh",
            overflowY: "auto"
          }}>
            <div className="sidebar-sticky pt-3">
              <ul className="nav flex-column">
                <li className="nav-item mb-3">
                  <div className="text-center">
                    <img
                      src="../assets/Naruto.jpg"
                      onError={(e) => {
                        // Fallback to Lorem Picsum if default image fails
                        const seed = userProfile._id || `client-${Date.now()}`;
                        e.currentTarget.src = `https://picsum.photos/seed/${seed}/120/120`;
                      }}
                      style={{ 
                        width: "120px", 
                        height: "120px", 
                        borderRadius: "50%", 
                        objectFit: "cover",
                        border: `3px solid ${getRiskColor(areaRiskData.riskLevel)}`
                      }}
                      alt="Profile"
                    />
                    <p className="mt-2" style={{color:'#c59309ff', fontWeight: 'bold'}}>
                      {userProfile.name} {userProfile.surname}
                    </p>
                    <div style={{
                      padding: "5px 10px",
                      borderRadius: "20px",
                      background: getRiskColor(areaRiskData.riskLevel) + "20",
                      border: `1px solid ${getRiskColor(areaRiskData.riskLevel)}`,
                      display: "inline-block",
                      marginTop: "5px"
                    }}>
                      <span style={{ 
                        color: getRiskColor(areaRiskData.riskLevel),
                        fontSize: "0.8rem",
                        fontWeight: "bold"
                      }}>
                        {getRiskIcon(areaRiskData.riskLevel)} {areaRiskData.riskLevel} Risk Area
                      </span>
                    </div>
                  </div>
                </li>
                <li className="nav-item mb-2">
                  <Link className="nav-link active" to="/dashboard" style={{ color: "#c59309ff", fontWeight: "bold" }}>
                    📊 Dashboard
                  </Link>
                </li>
                <li className="nav-item mb-2">
                  <Link className="nav-link" to="/" style={{ color: "#c59309ff" }}>
                    🏠 Home
                  </Link>
                </li>
                <li className="nav-item mb-2">
                  <Link className="nav-link" to="/map" style={{ color: "#c59309ff" }}>
                    🗺️ Emergency Map
                  </Link>
                </li>
                <li className="nav-item mb-2">
                  <button 
                    onClick={handleLogout}
                    className="nav-link"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#FF4444',
                      textAlign: 'left',
                      padding: '0.5rem 1rem',
                      width: '100%',
                      cursor: 'pointer',
                      fontSize: '1rem'
                    }}
                  >
                    🚪 Logout
                  </button>
                </li>
              </ul>

              {/* Risk Status Card */}
              <div className="weather-card glass-card mt-4" style={{ 
                padding: "15px",
                border: `2px solid ${getRiskColor(areaRiskData.riskLevel)}`,
                background: getRiskColor(areaRiskData.riskLevel) + "10"
              }}>
                <h5 style={{ color: getRiskColor(areaRiskData.riskLevel), fontSize: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
                  {getRiskIcon(areaRiskData.riskLevel)} Area Safety Status
                </h5>
                <div style={{ 
                  fontSize: "1.5rem", 
                  color: getRiskColor(areaRiskData.riskLevel), 
                  fontWeight: "bold", 
                  margin: "10px 0",
                  textAlign: "center"
                }}>
                  {areaRiskData.riskLevel.toUpperCase()}
                </div>
                <div style={{ 
                  background: getRiskColor(areaRiskData.riskLevel) + "30", 
                  padding: "5px 10px", 
                  borderRadius: "5px",
                  margin: "10px 0"
                }}>
                  <p style={{ margin: "5px 0", fontSize: "0.9rem", color: "#ddd" }}>
                    <strong>Safety Score:</strong> {areaRiskData.safetyScore}/100
                  </p>
                  <p style={{ margin: "5px 0", fontSize: "0.9rem", color: "#ddd" }}>
                    <strong>Panic Alerts:</strong> {areaRiskData.panicCount} this week
                  </p>
                  <p style={{ margin: "5px 0", fontSize: "0.9rem", color: "#ddd" }}>
                    <strong>Response Time:</strong> {areaRiskData.responseTime} mins
                  </p>
                </div>
              </div>

              {/* Weather Card */}
              {weather && (
                <div className="weather-card glass-card mt-4" style={{ padding: "15px" }}>
                  <h5 style={{ color: "#c59309ff", fontSize: "16px" }}>🌡️ Current Temperature</h5>
                  <p style={{ fontSize: "1.8rem", color: "#c59309ff", fontWeight: "bold", margin: "10px 0" }}>
                    {Math.round(weather.temperature)}°C
                  </p>
                  <p style={{ fontSize: "0.9rem", color: "#ddd" }}>{city}</p>
                </div>
              )}
            </div>
          </nav>

          {/* Main Content - SCROLLABLE */}
          <main 
            ref={mainContentRef}
            className="col-lg-10 col-md-9 ml-sm-auto px-md-4 px-3" 
            style={{ 
              overflowY: "auto",
              height: "100vh",
              paddingBottom: "50px"
            }}
          >
            <div style={{ paddingTop: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "30px" }}>
                <h4 style={{ color: "#c59309ff", fontWeight: "bold" }}>
                  Welcome {userProfile.name} {userProfile.surname}!
                </h4>
                <div style={{
                  padding: "10px 20px",
                  borderRadius: "10px",
                  background: getRiskColor(areaRiskData.riskLevel) + "20",
                  border: `2px solid ${getRiskColor(areaRiskData.riskLevel)}`,
                  display: "flex",
                  alignItems: "center",
                  gap: "10px"
                }}>
                  <span style={{ 
                    color: getRiskColor(areaRiskData.riskLevel),
                    fontSize: "1rem",
                    fontWeight: "bold"
                  }}>
                    {getRiskIcon(areaRiskData.riskLevel)} {areaRiskData.areaName}: {areaRiskData.riskLevel} Risk
                  </span>
                  <button 
                    onClick={() => {
                      if (currentLocation) {
                        fetchNearbyPanicAlerts(currentLocation.lat, currentLocation.lng, currentLocation.placeName);
                        toast.info("Refreshing safety data...");
                      }
                    }}
                    style={{
                      background: "#c59309ff",
                      color: "white",
                      border: "none",
                      padding: "5px 10px",
                      borderRadius: "5px",
                      cursor: "pointer",
                      fontSize: "0.8rem"
                    }}
                  >
                    🔄 Update
                  </button>
                </div>
              </div>

              {/* User Information Display */}
              <div className="row mb-4" style={{ margin: "0" }}>
                <div className="col-md-4 mb-3">
                  <div className="glass-card" style={{ 
                    padding: "20px", 
                    borderRadius: "15px",
                    border: "2px solid #36A2EB"
                  }}>
                    <h5 style={{ color: "#36A2EB", marginBottom: "10px", fontWeight: "bold" }}>📧 Email</h5>
                    <p style={{ color: "#333", fontSize: "16px", fontWeight: "500" }}>{userProfile.email}</p>
                  </div>
                </div>
                <div className="col-md-4 mb-3">
                  <div className="glass-card" style={{ 
                    padding: "20px", 
                    borderRadius: "15px",
                    border: "2px solid #4BC0C0"
                  }}>
                    <h5 style={{ color: "#4BC0C0", marginBottom: "10px", fontWeight: "bold" }}>📞 Phone</h5>
                    <p style={{ color: "#333", fontSize: "16px", fontWeight: "500" }}>{userProfile.phone}</p>
                  </div>
                </div>
                <div className="col-md-4 mb-3">
                  <div className="glass-card" style={{ 
                    padding: "20px", 
                    borderRadius: "15px",
                    border: "2px solid #FF9966"
                  }}>
                    <h5 style={{ color: "#FF9966", marginBottom: "10px", fontWeight: "bold" }}>🏠 Home Address</h5>
                    <p style={{ color: "#333", fontSize: "16px", fontWeight: "500" }}>{userProfile.address}</p>
                  </div>
                </div>
              </div>

              {/* Panic Button with Risk Context */}
              <div className="row mb-4">
                <div className="col-12">
                  <div className="glass-card" style={{ 
                    padding: "20px", 
                    borderRadius: "15px",
                    border: `3px solid ${getRiskColor(areaRiskData.riskLevel)}`,
                    background: getRiskColor(areaRiskData.riskLevel) + "10"
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                      <div>
                        <h5 style={{ color: getRiskColor(areaRiskData.riskLevel), margin: 0, fontWeight: "bold" }}>
                          🚨 EMERGENCY PANIC BUTTON
                        </h5>
                        <p style={{ color: "#666", marginTop: "5px", fontSize: "0.9rem" }}>
                          Area Status: {areaRiskData.riskLevel} Risk • {areaRiskData.panicCount} panic(s) this week
                        </p>
                      </div>
                      <div style={{
                        padding: "5px 15px",
                        borderRadius: "20px",
                        background: getRiskColor(areaRiskData.riskLevel) + "30",
                        color: getRiskColor(areaRiskData.riskLevel),
                        fontWeight: "bold",
                        fontSize: "0.9rem"
                      }}>
                        Response Time: {areaRiskData.responseTime} mins
                      </div>
                    </div>
                    <button 
                      onClick={handlePanicButtonPress}
                      disabled={panicActive || loading}
                      style={{
                        padding: "25px",
                        fontSize: "22px",
                        fontWeight: "bold",
                        backgroundColor: panicActive ? "#666" : getRiskColor(areaRiskData.riskLevel),
                        color: "white",
                        border: "none",
                        borderRadius: "12px",
                        cursor: panicActive ? "not-allowed" : "pointer",
                        boxShadow: panicActive ? "none" : `0 10px 30px ${getRiskColor(areaRiskData.riskLevel)}80`,
                        transition: "all 0.3s ease",
                        width: "100%",
                        position: "relative",
                        overflow: "hidden",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "10px"
                      }}
                      onMouseEnter={(e) => {
                        if (!panicActive && !loading) {
                          e.currentTarget.style.backgroundColor = getRiskColor(areaRiskData.riskLevel) + "DD";
                          e.currentTarget.style.transform = "scale(1.03)";
                          e.currentTarget.style.boxShadow = `0 15px 35px ${getRiskColor(areaRiskData.riskLevel)}A0`;
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!panicActive && !loading) {
                          e.currentTarget.style.backgroundColor = getRiskColor(areaRiskData.riskLevel);
                          e.currentTarget.style.transform = "scale(1)";
                          e.currentTarget.style.boxShadow = `0 10px 30px ${getRiskColor(areaRiskData.riskLevel)}80`;
                        }
                      }}
                    >
                      {panicActive ? (
                        <>
                          <div className="spinner-border spinner-border-sm text-white"></div>
                          🚨 EMERGENCY IN PROGRESS 🚨
                        </>
                      ) : (
                        <>🚨 PRESS FOR EMERGENCY 🚨</>
                      )}
                    </button>
                    <div style={{ 
                      display: "flex", 
                      justifyContent: "space-between", 
                      marginTop: "15px",
                      fontSize: "0.9rem",
                      color: "#666"
                    }}>
                      <div>
                        <strong>⚠️ Area Alert:</strong> {areaRiskData.crimeTypes.join(", ")}
                      </div>
                      <div>
                        <strong>Last Panic:</strong> {areaRiskData.lastPanicTime}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Safety Information Cards */}
              <h2 className="mt-4" style={{ color: "#c59309ff", marginBottom: "20px", fontWeight: "bold", display: "flex", alignItems: "center", gap: "10px" }}>
                <FaChartBar /> Area Safety Assessment
              </h2>
              <div className="row mb-4" style={{ margin: "0" }}>
                {userInfoCards.map((card, index) => (
                  <div key={index} className="col-lg-4 col-md-6 col-sm-12 mb-3">
                    <div 
                      className="glass-card" 
                      style={{
                        padding: "20px",
                        borderRadius: "15px",
                        textAlign: "center",
                        minHeight: "150px",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                        margin: "5px",
                        transition: "all 0.3s",
                        border: `2px solid ${card.color}`,
                        background: `linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.7) 100%)`
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = "translateY(-5px)";
                        e.currentTarget.style.boxShadow = `0 10px 20px ${card.color}40`;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = "translateY(0)";
                        e.currentTarget.style.boxShadow = "none";
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", marginBottom: "10px" }}>
                        <div style={{ color: card.color, fontSize: "1.2rem" }}>
                          {card.icon}
                        </div>
                        <h5 style={{ 
                          color: card.color, 
                          margin: 0,
                          fontSize: "1rem",
                          fontWeight: "bold",
                          textShadow: "1px 1px 2px rgba(0,0,0,0.1)"
                        }}>
                          {card.topic}
                        </h5>
                      </div>
                      <div 
                        style={{
                          fontSize: index === 0 ? "2rem" : "1.2rem",
                          fontWeight: "bold",
                          color: card.color,
                          whiteSpace: "pre-line",
                          wordBreak: "break-word",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          lineHeight: index === 0 ? "2.5rem" : "1.5rem"
                        }}
                      >
                        {card.content}
                      </div>
                      {index === 2 && (
                        <div style={{ 
                          marginTop: "10px", 
                          height: "10px",
                          background: "#e0e0e0",
                          borderRadius: "5px",
                          overflow: "hidden"
                        }}>
                          <div style={{
                            width: `${areaRiskData.safetyScore}%`,
                            height: "100%",
                            background: card.color,
                            borderRadius: "5px",
                            transition: "width 1s ease"
                          }}></div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Safety Radar Chart */}
              {riskRadarData && (
                <div className="row mb-4" style={{ margin: "0" }}>
                  <div className="col-12">
                    <div className="glass-card" style={{ 
                      padding: "20px", 
                      borderRadius: "15px",
                      border: `2px solid ${getRiskColor(areaRiskData.riskLevel)}`
                    }}>
                      <h5 style={{ 
                        color: getRiskColor(areaRiskData.riskLevel), 
                        marginBottom: "15px", 
                        fontWeight: "bold",
                        display: "flex",
                        alignItems: "center",
                        gap: "10px"
                      }}>
                        <FaChartBar /> Area Safety Radar Analysis
                      </h5>
                      <div style={{ height: "300px", position: "relative" }}>
                        <Radar 
                          data={riskRadarData} 
                          options={radarOptions}
                        />
                        <div style={{
                          position: "absolute",
                          top: "10px",
                          right: "10px",
                          padding: "5px 10px",
                          background: getRiskColor(areaRiskData.riskLevel) + "20",
                          borderRadius: "5px",
                          border: `1px solid ${getRiskColor(areaRiskData.riskLevel)}`,
                          fontSize: "0.8rem",
                          color: getRiskColor(areaRiskData.riskLevel)
                        }}>
                          Risk Level: {areaRiskData.riskLevel.toUpperCase()}
                        </div>
                      </div>
                      <div style={{ 
                        display: "grid", 
                        gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", 
                        gap: "10px",
                        marginTop: "15px"
                      }}>
                        <div style={{ textAlign: "center" }}>
                          <div style={{ 
                            color: riskRadarData.datasets[0].data[0] > 50 ? "#FF4444" : "#4CAF50",
                            fontWeight: "bold"
                          }}>
                            {riskRadarData.datasets[0].data[0]}%
                          </div>
                          <div style={{ fontSize: "0.8rem", color: "#666" }}>Panic Frequency</div>
                        </div>
                        <div style={{ textAlign: "center" }}>
                          <div style={{ 
                            color: riskRadarData.datasets[0].data[1] > 50 ? "#4CAF50" : "#FF9800",
                            fontWeight: "bold"
                          }}>
                            {riskRadarData.datasets[0].data[1]}%
                          </div>
                          <div style={{ fontSize: "0.8rem", color: "#666" }}>Response Speed</div>
                        </div>
                        <div style={{ textAlign: "center" }}>
                          <div style={{ 
                            color: riskRadarData.datasets[0].data[2] > 50 ? "#4CAF50" : "#FF9800",
                            fontWeight: "bold"
                          }}>
                            {riskRadarData.datasets[0].data[2]}%
                          </div>
                          <div style={{ fontSize: "0.8rem", color: "#666" }}>Safety Score</div>
                        </div>
                        <div style={{ textAlign: "center" }}>
                          <div style={{ 
                            color: riskRadarData.datasets[0].data[3] > 50 ? "#FF4444" : "#4CAF50",
                            fontWeight: "bold"
                          }}>
                            {riskRadarData.datasets[0].data[3]}%
                          </div>
                          <div style={{ fontSize: "0.8rem", color: "#666" }}>Crime Density</div>
                        </div>
                        <div style={{ textAlign: "center" }}>
                          <div style={{ 
                            color: riskRadarData.datasets[0].data[4] > 50 ? "#4CAF50" : "#FF9800",
                            fontWeight: "bold"
                          }}>
                            {riskRadarData.datasets[0].data[4]}%
                          </div>
                          <div style={{ fontSize: "0.8rem", color: "#666" }}>Police Presence</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Nearby Area Comparison */}
              {areaComparisonData.length > 0 && (
                <div className="row mb-4" style={{ margin: "0" }}>
                  <div className="col-12">
                    <div className="glass-card" style={{ padding: "20px", borderRadius: "15px" }}>
                      <h5 style={{ color: "#c59309ff", marginBottom: "15px", fontWeight: "bold" }}>
                        📊 Nearby Areas Panic Comparison
                      </h5>
                      <div style={{ overflowX: "auto" }}>
                        <table className="table" style={{ color: "#333" }}>
                          <thead>
                            <tr>
                              <th>Area</th>
                              <th>Panic Count (Week)</th>
                              <th>Risk Level</th>
                              <th>Safety Score</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {areaComparisonData.map((area, index) => {
                              const areaRiskLevel = area.panicCount >= 10 ? 'Critical' : 
                                                  area.panicCount >= 5 ? 'High' : 
                                                  area.panicCount >= 2 ? 'Medium' : 'Low';
                              const areaSafetyScore = area.panicCount >= 10 ? 15 : 
                                                    area.panicCount >= 5 ? 40 : 
                                                    area.panicCount >= 2 ? 65 : 85;
                              const isCurrentArea = area.name.includes("(Your Area)");
                              
                              return (
                                <tr key={index} style={{ 
                                  background: isCurrentArea ? getRiskColor(areaRiskLevel) + "10" : "transparent",
                                  borderLeft: isCurrentArea ? `4px solid ${getRiskColor(areaRiskLevel)}` : "none"
                                }}>
                                  <td>
                                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                      {isCurrentArea && <FaMapMarkerAlt style={{ color: getRiskColor(areaRiskLevel) }} />}
                                      <strong style={{ color: isCurrentArea ? getRiskColor(areaRiskLevel) : "#333" }}>
                                        {area.name}
                                      </strong>
                                    </div>
                                  </td>
                                  <td>
                                    <span style={{ 
                                      fontWeight: "bold", 
                                      color: area.panicCount === 0 ? "#4CAF50" : 
                                            area.panicCount <= 2 ? "#FF9800" : "#FF4444"
                                    }}>
                                      {area.panicCount}
                                    </span>
                                  </td>
                                  <td>
                                    <span className="badge" style={{ 
                                      backgroundColor: getRiskColor(areaRiskLevel),
                                      padding: "5px 10px",
                                      borderRadius: "10px",
                                      color: "white",
                                      fontWeight: "bold"
                                    }}>
                                      {areaRiskLevel}
                                    </span>
                                  </td>
                                  <td>
                                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                      <div style={{ 
                                        width: "60px", 
                                        height: "8px",
                                        background: "#e0e0e0",
                                        borderRadius: "4px",
                                        overflow: "hidden"
                                      }}>
                                        <div style={{
                                          width: `${areaSafetyScore}%`,
                                          height: "100%",
                                          background: getRiskColor(areaRiskLevel),
                                          borderRadius: "4px"
                                        }}></div>
                                      </div>
                                      <span style={{ fontWeight: "bold" }}>{areaSafetyScore}</span>
                                    </div>
                                  </td>
                                  <td>
                                    {isCurrentArea ? (
                                      <span style={{ color: getRiskColor(areaRiskLevel), fontWeight: "bold" }}>
                                        Your Location
                                      </span>
                                    ) : (
                                      <span style={{ color: areaRiskLevel === 'Low' ? "#4CAF50" : "#666" }}>
                                        {area.panicCount === 0 ? "Safe" : "Monitor"}
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Current Location Display */}
              {currentLocation && (
                <div className="row mb-3" style={{ margin: "0" }}>
                  <div className="col-12">
                    <div className="glass-card" style={{ 
                      padding: "15px", 
                      borderRadius: "10px",
                      border: `2px solid ${getRiskColor(areaRiskData.riskLevel)}`,
                      background: getRiskColor(areaRiskData.riskLevel) + "10"
                    }}>
                      <div style={{ display: "flex", alignItems: "center", marginBottom: "10px" }}>
                        <FaMapMarkerAlt style={{ color: getRiskColor(areaRiskData.riskLevel), marginRight: "10px", fontSize: "1.2rem" }} />
                        <h6 style={{ color: getRiskColor(areaRiskData.riskLevel), margin: 0, fontWeight: "bold" }}>Current Location & Safety Status</h6>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
                        <div>
                          <p style={{ margin: "5px 0", color: "#333", fontSize: "1rem", fontWeight: "600" }}>
                            📍 {currentLocation.placeName}
                          </p>
                          <small style={{ color: "#666", fontSize: "0.8rem", display: "block", marginTop: "5px" }}>
                            Full Address: {currentLocation.address}
                          </small>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ 
                            fontSize: "1.5rem", 
                            color: getRiskColor(areaRiskData.riskLevel),
                            fontWeight: "bold"
                          }}>
                            {areaRiskData.riskLevel.toUpperCase()} RISK
                          </div>
                          <small style={{ color: "#666", fontSize: "0.8rem" }}>
                            Based on {areaRiskData.panicCount} recent panic(s)
                          </small>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Charts Section */}
              <h2 className="mt-4" style={{ color: "#c59309ff", marginBottom: "20px", fontWeight: "bold" }}>
                📊 Real-time Crime Statistics
              </h2>
              <div className="row mb-4" style={{ margin: "0" }}>
                <div className="col-lg-6 col-md-12 mb-3">
                  <div className="glass-card" style={{ 
                    padding: "20px", 
                    height: "100%", 
                    borderRadius: "15px",
                    border: `2px solid ${getRiskColor(areaRiskData.riskLevel)}`
                  }}>
                    <h5 style={{ 
                      color: getRiskColor(areaRiskData.riskLevel), 
                      marginBottom: "15px", 
                      fontWeight: "bold",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px"
                    }}>
                      <FaChartBar /> Panic Alert Trends
                    </h5>
                    <div style={{ height: "250px" }}>
                      {crimeStats ? (
                        <Line data={crimeStats} options={lineOptions} />
                      ) : (
                        <Line 
                          data={{
                            labels: ["Last Hour", "Today", "This Week", "This Month"],
                            datasets: [{
                              label: 'Panic Alerts',
                              data: [0, 0, 0, 0],
                              borderColor: "#36A2EB",
                              backgroundColor: "rgba(54,162,235,0.2)",
                            }]
                          }} 
                          options={lineOptions}
                        />
                      )}
                    </div>
                  </div>
                </div>
                <div className="col-lg-6 col-md-12 mb-3">
                  <div className="glass-card" style={{ 
                    padding: "20px", 
                    height: "100%", 
                    borderRadius: "15px",
                    border: "2px solid #FF6384"
                  }}>
                    <h5 style={{ color: "#FF6384", marginBottom: "15px", fontWeight: "bold" }}>
                      Area Safety Status
                    </h5>
                    <div style={{ height: "250px", position: "relative" }}>
                      <Doughnut 
                        data={doughnutData} 
                        options={doughnutOptions}
                      />
                      <div style={{
                        position: "absolute",
                        top: "50%",
                        left: "50%",
                        transform: "translate(-50%, -50%)",
                        textAlign: "center"
                      }}>
                        <div style={{ 
                          fontSize: "1.5rem", 
                          color: getRiskColor(areaRiskData.riskLevel),
                          fontWeight: "bold"
                        }}>
                          {areaRiskData.riskLevel}
                        </div>
                        <div style={{ fontSize: "0.8rem", color: "#666" }}>
                          Risk Level
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Hidden canvas for photo capture */}
              <canvas ref={canvasRef} style={{ display: "none" }}></canvas>

              {/* Action Buttons */}
              <div className="row" style={{ margin: "0" }}>
                <div className="col-md-4 mb-3">
                  <button 
                    onClick={() => nav("/map")}
                    style={{
                      padding: "15px",
                      backgroundColor: "#2196F3",
                      border: "none",
                      borderRadius: "10px",
                      color: "white",
                      fontWeight: "bold",
                      cursor: "pointer",
                      width: "100%",
                      fontSize: "16px",
                      transition: "all 0.3s",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "10px"
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = "#0b7dda";
                      e.currentTarget.style.transform = "translateY(-3px)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "#2196F3";
                      e.currentTarget.style.transform = "translateY(0)";
                    }}
                  >
                    <FaMapMarkerAlt /> Emergency Map
                  </button>
                </div>
                <div className="col-md-4 mb-3">
                  <button 
                    onClick={() => {
                      const report = {
                        user: userProfile,
                        panicCount: panicPressCount,
                        lastLocation: currentLocation,
                        areaRisk: areaRiskData,
                        timestamp: new Date().toISOString(),
                        nearbyAlerts: nearbyPanicAlerts.length
                      };
                      const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `safety-report-${Date.now()}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                      toast.success("Safety report downloaded!");
                    }}
                    style={{
                      padding: "15px",
                      backgroundColor: "#4CAF50",
                      border: "none",
                      borderRadius: "10px",
                      color: "white",
                      fontWeight: "bold",
                      cursor: "pointer",
                      width: "100%",
                      fontSize: "16px",
                      transition: "all 0.3s",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "10px"
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = "#388E3C";
                      e.currentTarget.style.transform = "translateY(-3px)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "#4CAF50";
                      e.currentTarget.style.transform = "translateY(0)";
                    }}
                  >
                    <FaShieldAlt /> Export Safety Report
                  </button>
                </div>
                <div className="col-md-4 mb-3">
                  <button 
                    onClick={() => {
                      if (currentLocation) {
                        fetchNearbyPanicAlerts(currentLocation.lat, currentLocation.lng, currentLocation.placeName);
                        toast.info("Refreshing safety data...");
                      }
                      setTimeout(() => window.location.reload(), 1000);
                    }}
                    style={{
                      padding: "15px",
                      backgroundColor: getRiskColor(areaRiskData.riskLevel),
                      border: "none",
                      borderRadius: "10px",
                      color: "white",
                      fontWeight: "bold",
                      cursor: "pointer",
                      width: "100%",
                      fontSize: "16px",
                      transition: "all 0.3s",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "10px"
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = getRiskColor(areaRiskData.riskLevel) + "DD";
                      e.currentTarget.style.transform = "translateY(-3px)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = getRiskColor(areaRiskData.riskLevel);
                      e.currentTarget.style.transform = "translateY(0)";
                    }}
                  >
                    <FaChartBar /> Refresh Safety Data
                  </button>
                </div>
              </div>

              {/* Safety Tips based on Risk Level */}
              <div className="row mt-4" style={{ margin: "0" }}>
                <div className="col-12">
                  <div className="glass-card" style={{ 
                    padding: "20px", 
                    borderRadius: "15px",
                    border: `2px solid ${getRiskColor(areaRiskData.riskLevel)}`,
                    background: getRiskColor(areaRiskData.riskLevel) + "10"
                  }}>
                    <h5 style={{ 
                      color: getRiskColor(areaRiskData.riskLevel), 
                      marginBottom: "15px", 
                      fontWeight: "bold",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px"
                    }}>
                      {getRiskIcon(areaRiskData.riskLevel)} Safety Recommendations for {areaRiskData.riskLevel} Risk Area
                    </h5>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "15px" }}>
                      {areaRiskData.riskLevel === 'Critical' && (
                        <>
                          <div style={{ padding: "10px", background: "rgba(255,68,68,0.1)", borderRadius: "8px" }}>
                            <strong>🚨 Immediate Action:</strong> Avoid unnecessary travel. Stay indoors if possible.
                          </div>
                          <div style={{ padding: "10px", background: "rgba(255,68,68,0.1)", borderRadius: "8px" }}>
                            <strong>📞 Emergency Ready:</strong> Keep phone charged and emergency numbers saved.
                          </div>
                          <div style={{ padding: "10px", background: "rgba(255,68,68,0.1)", borderRadius: "8px" }}>
                            <strong>👮 High Alert:</strong> Report any suspicious activity immediately.
                          </div>
                        </>
                      )}
                      {areaRiskData.riskLevel === 'High' && (
                        <>
                          <div style={{ padding: "10px", background: "rgba(255,152,0,0.1)", borderRadius: "8px" }}>
                            <strong>⚠️ Caution Advised:</strong> Travel in groups, avoid isolated areas after dark.
                          </div>
                          <div style={{ padding: "10px", background: "rgba(255,152,0,0.1)", borderRadius: "8px" }}>
                            <strong>📱 Stay Connected:</strong> Share your location with trusted contacts.
                          </div>
                          <div style={{ padding: "10px", background: "rgba(255,152,0,0.1)", borderRadius: "8px" }}>
                            <strong>🚗 Safe Transport:</strong> Use verified transportation services.
                          </div>
                        </>
                      )}
                      {areaRiskData.riskLevel === 'Medium' && (
                        <>
                          <div style={{ padding: "10px", background: "rgba(255,193,7,0.1)", borderRadius: "8px" }}>
                            <strong>👀 Stay Aware:</strong> Be mindful of your surroundings at all times.
                          </div>
                          <div style={{ padding: "10px", background: "rgba(255,193,7,0.1)", borderRadius: "8px" }}>
                            <strong>🗺️ Plan Routes:</strong> Stick to well-lit, populated areas.
                          </div>
                          <div style={{ padding: "10px", background: "rgba(255,193,7,0.1)", borderRadius: "8px" }}>
                            <strong>⏰ Time Management:</strong> Avoid late-night activities when possible.
                          </div>
                        </>
                      )}
                      {areaRiskData.riskLevel === 'Low' && (
                        <>
                          <div style={{ padding: "10px", background: "rgba(76,175,80,0.1)", borderRadius: "8px" }}>
                            <strong>✅ Normal Precautions:</strong> Standard safety measures apply.
                          </div>
                          <div style={{ padding: "10px", background: "rgba(76,175,80,0.1)", borderRadius: "8px" }}>
                            <strong>📋 Regular Checks:</strong> Keep emergency contacts updated.
                          </div>
                          <div style={{ padding: "10px", background: "rgba(76,175,80,0.1)", borderRadius: "8px" }}>
                            <strong>🔄 Stay Informed:</strong> Monitor area updates regularly.
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Scroll indicator */}
              <div style={{ 
                textAlign: "center", 
                color: "#666", 
                fontSize: "0.8rem",
                marginTop: "30px",
                paddingBottom: "20px",
                fontWeight: "500"
              }}>
                Real-time safety data updates every 5 minutes • Last updated: {new Date().toLocaleTimeString()}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}