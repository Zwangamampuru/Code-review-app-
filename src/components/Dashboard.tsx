/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useState, useEffect } from "react";
import "../Style/Dashboard.css";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Chart as ChartJS,
  RadialLinearScale,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title
} from "chart.js";
import { Radar, Bar, Doughnut, Line, Chart } from "react-chartjs-2";
import axios from "axios";
import { 
  FaUsers, FaBell, FaChartBar, FaUserCheck, FaSignOutAlt, 
  FaVideo, FaImage, FaMapMarkerAlt, FaExclamationTriangle, 
  FaShieldAlt, FaHome, FaLocationArrow, FaChartLine, FaFileExcel, FaEye,
  FaDirections, FaCar, FaRoute,
  FaDownload, FaPlay, FaImages, FaFileVideo, FaTimes,
  FaArrowLeft, FaArrowRight, FaCheckCircle, FaClock
} from 'react-icons/fa';
import * as XLSX from 'xlsx';
import { toast } from "react-toastify";

ChartJS.register(
  RadialLinearScale,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title
);

interface UserData {
  _id: string;
  name: string;
  surname: string;
  email: string;
  phone: string;
  address: string;
  panicPressCount: number;
  loginCount: number;
  lastLogin: string;
  familyContacts?: string[];
  createdAt: string;
  imgUrl?: string;
  location?: {
    lat: number;
    lng: number;
    address: string;
  };
}

interface PanicAlert {
  _id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  userAddress: string;
  location: {
    address: string;
    lat: number;
    lng: number;
    coordinates: number[];
    placeName?: string;
  };
  timestamp: string;
  photos: string[];
  videoUrl: string;
  videoBase64: string;
  audioUrl: string;
  photosCount: number;
  duration: number;
  emergencyType: string;
  status: string;
  policeStationSelected?: {
    id: string;
    name: string;
    address: string;
    lat: number;
    lng: number;
    assignedAt: string;
    status: string;
  };
}

interface DashboardStats {
  totalUsers: number;
  totalPanicPresses: number;
  totalLogins: number;
  activeToday: number;
  crimeReports: number;
  avgLoginPerUser: number;
  activeEmergencies: number;
  resolvedEmergencies: number;
  crimeProgressLevel: string;
  monthlyBookings: number;
}

interface Weather {
  temperature: number;
  weathercode: number;
  time: string;
}

interface CrimeData {
  year: number;
  month: string;
  crimeRate: number;
  level: 'Low' | 'Medium' | 'High' | 'Critical';
  location: string;
}

interface LiveCrimeStat {
  area: string;
  crimeCount: number;
  trend: 'up' | 'down' | 'stable';
  level: 'Low' | 'Medium' | 'High' | 'Critical';
}

interface LiveLocation {
  lat: number;
  lng: number;
  address: string;
  placeName: string;
}

interface PoliceStation {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  distance: number;
  travelTime: string;
  officersCount: number;
  contact: string;
}

interface RouteInfo {
  distance: string;
  duration: string;
  polyline: any;
  steps: any[];
}

interface MediaItem {
  type: 'image' | 'video';
  url: string;
  filename: string;
  timestamp: string;
  size?: string;
  thumbnail?: string;
}

export default function AdminDashboard() {
  const location = useLocation();
  const nav = useNavigate();

  const [weather, setWeather] = useState<Weather | null>(null);
  const [city, setCity] = useState("Your Location");
  const [users, setUsers] = useState<UserData[]>([]);
  const [panicAlerts, setPanicAlerts] = useState<PanicAlert[]>([]);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalPanicPresses: 0,
    totalLogins: 0,
    activeToday: 0,
    crimeReports: 0,
    avgLoginPerUser: 0,
    activeEmergencies: 0,
    resolvedEmergencies: 0,
    crimeProgressLevel: "Analyzing...",
    monthlyBookings: 0
  });
  const [loading, setLoading] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<PanicAlert | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [crimeData, setCrimeData] = useState<CrimeData[]>([
    { year: 2024, month: "Jan", crimeRate: 45, level: 'Medium', location: "Downtown" },
    { year: 2024, month: "Feb", crimeRate: 52, level: 'High', location: "East Side" },
    { year: 2024, month: "Mar", crimeRate: 58, level: 'High', location: "West End" },
    { year: 2024, month: "Apr", crimeRate: 65, level: 'Critical', location: "North District" },
    { year: 2024, month: "May", crimeRate: 62, level: 'High', location: "South Zone" },
    { year: 2024, month: "Jun", crimeRate: 59, level: 'High', location: "Central" },
  ]);
  const [liveCrimeStats, setLiveCrimeStats] = useState<LiveCrimeStat[]>([
    { area: "Downtown", crimeCount: 24, trend: 'up', level: 'High' },
    { area: "East Side", crimeCount: 18, trend: 'stable', level: 'Medium' },
    { area: "West End", crimeCount: 32, trend: 'up', level: 'Critical' },
    { area: "North District", crimeCount: 15, trend: 'down', level: 'Medium' },
    { area: "South Zone", crimeCount: 28, trend: 'up', level: 'High' },
  ]);
  const [liveLocation, setLiveLocation] = useState<LiveLocation | null>(null);
  const [crimeTrendData, setCrimeTrendData] = useState<any>(null);
  const [policeStations, setPoliceStations] = useState<PoliceStation[]>([]);
  const [selectedUserLocation, setSelectedUserLocation] = useState<LiveLocation | null>(null);
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);
  const [showMapModal, setShowMapModal] = useState(false);
  const [nearestStation, setNearestStation] = useState<PoliceStation | null>(null);
  const [mapLoading, setMapLoading] = useState(false);
  const [showMediaViewer, setShowMediaViewer] = useState(false);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [downloadingMedia, setDownloadingMedia] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [assigningStation, setAssigningStation] = useState<string | null>(null);
  const [resolvingAlert, setResolvingAlert] = useState<string | null>(null);

  // Colors for charts
  const colors = ["#DB66AE", "#8185D6", "#89D9DF", "#E08886", "#F5A623", "#36A2EB", "#FF6384", "#FFCE56"];
  const tickColor = "#757681";

  // Function to get location name from coordinates
  const getLocationName = async (lat: number, lng: number): Promise<string> => {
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

  // Function to get profile image with fallback
  const getProfileImage = (userId: string, imgUrl?: string) => {
    if (imgUrl && imgUrl.trim() !== '' && imgUrl !== 'default') {
      return imgUrl;
    }
    return `https://picsum.photos/seed/${userId || 'default'}-${Date.now()}/50/50`;
  };

  // Function to get user initials for avatar
  const getUserInitials = (name: string, surname: string) => {
    return `${name?.charAt(0) || 'U'}${surname?.charAt(0) || 'S'}`;
  };

  // Enhanced Function to process media files from panic alerts
  const processMediaFiles = (alert: PanicAlert): MediaItem[] => {
    const media: MediaItem[] = [];
    const timestamp = new Date(alert.timestamp).getTime();
    const userName = alert.userName.replace(/\s+/g, '-');
    
    // Process photos (up to 3 pictures as requested)
    if (alert.photos && alert.photos.length > 0) {
      // Limit to 3 pictures as requested
      const photosToProcess = alert.photos.slice(0, 3);
      
      photosToProcess.forEach((photo, index) => {
        let photoData = photo;
        
        // Handle different photo formats
        if (!photoData.startsWith('data:image') && !photoData.startsWith('http')) {
          if (photoData.includes('base64,')) {
            // Has base64 prefix but missing data:image prefix
            photoData = `data:image/jpeg;${photoData}`;
          } else {
            // Raw base64 string
            photoData = `data:image/jpeg;base64,${photoData}`;
          }
        }
        
        const filename = `panic-photo-${userName}-${timestamp}-${index + 1}.jpg`;
        
        media.push({
          type: 'image',
          url: photoData,
          filename: filename,
          timestamp: alert.timestamp,
          thumbnail: photoData
        });
      });
    }
    
    // Process video
    if (alert.videoBase64) {
      let videoData = alert.videoBase64;
      
      if (!videoData.startsWith('data:video') && !videoData.startsWith('http')) {
        if (videoData.includes('base64,')) {
          videoData = `data:video/mp4;${videoData}`;
        } else {
          videoData = `data:video/mp4;base64,${videoData}`;
        }
      }
      
      const filename = `panic-video-${userName}-${timestamp}.mp4`;
      
      media.push({
        type: 'video',
        url: videoData,
        filename: filename,
        timestamp: alert.timestamp,
        thumbnail: alert.photos?.[0] || ''
      });
    } else if (alert.videoUrl && alert.videoUrl.startsWith('http')) {
      // Handle external video URL
      const filename = `panic-video-${userName}-${timestamp}.mp4`;
      
      media.push({
        type: 'video',
        url: alert.videoUrl,
        filename: filename,
        timestamp: alert.timestamp,
        thumbnail: alert.photos?.[0] || ''
      });
    }
    
    return media;
  };

  // Enhanced Function to view media files
  const viewMediaFiles = async (alert: PanicAlert) => {
    try {
      setSelectedAlert(alert);
      const processedMedia = processMediaFiles(alert);
      
      if (processedMedia.length === 0) {
        toast.info("No media files available for this alert");
        return;
      }
      
      setMediaItems(processedMedia);
      setCurrentMediaIndex(0);
      setShowMediaViewer(true);
      
    } catch (error) {
      console.error("Error loading media:", error);
      toast.error("Failed to load media files");
    }
  };

  // Enhanced Function to download media file
  const downloadMediaFile = async (media: MediaItem) => {
    try {
      setDownloadingMedia(media.filename);
      
      // Handle Base64 data URLs
      let dataUrl = media.url;
      
      // If it's already a data URL, use it directly
      if (dataUrl.startsWith('data:')) {
        // Already a data URL
      } else if (dataUrl.includes('base64,')) {
        // Has base64 prefix but missing data: prefix
        const mimeType = media.type === 'image' ? 'image/jpeg' : 'video/mp4';
        dataUrl = `data:${mimeType};base64,${dataUrl.split('base64,')[1] || dataUrl}`;
      } else {
        // Assume it's a raw base64 string
        const mimeType = media.type === 'image' ? 'image/jpeg' : 'video/mp4';
        dataUrl = `data:${mimeType};base64,${dataUrl}`;
      }
      
      // Convert data URL to Blob
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = media.filename;
      
      // Add to DOM and trigger download
      document.body.appendChild(link);
      link.click();
      
      // Clean up
      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        setDownloadingMedia(null);
        
        toast.success(`✅ Downloaded: ${media.filename}`);
      }, 100);
      
    } catch (error) {
      console.error("Error downloading file:", error);
      
      // Fallback method for Base64 strings
      try {
        const binaryString = window.atob(media.url);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const blob = new Blob([bytes], { 
          type: media.type === 'image' ? 'image/jpeg' : 'video/mp4' 
        });
        
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = media.filename;
        document.body.appendChild(link);
        link.click();
        
        setTimeout(() => {
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
          setDownloadingMedia(null);
          toast.success(`✅ Downloaded: ${media.filename}`);
        }, 100);
        
      } catch (fallbackError) {
        toast.error(`❌ Failed to download ${media.filename}`);
        setDownloadingMedia(null);
      }
    }
  };

  // Enhanced Function to download all media from alert
  const downloadAllMedia = async (alert: PanicAlert) => {
    try {
      const processedMedia = processMediaFiles(alert);
      
      if (processedMedia.length === 0) {
        toast.info("No media files to download");
        return;
      }
      
      toast.info(`📥 Downloading ${processedMedia.length} file(s)...`);
      
      // Create a zip file if there are multiple files
      if (processedMedia.length > 1) {
        // For multiple files, we'll download them sequentially
        for (let i = 0; i < processedMedia.length; i++) {
          await downloadMediaFile(processedMedia[i]);
          
          // Small delay between downloads to avoid overwhelming the browser
          if (i < processedMedia.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        }
        
        toast.success(`✅ All ${processedMedia.length} files downloaded successfully!`);
      } else {
        // Single file download
        await downloadMediaFile(processedMedia[0]);
      }
      
    } catch (error) {
      console.error("Error downloading all media:", error);
      toast.error("❌ Failed to download media files");
    }
  };

  // Function to find nearest police stations
  const findNearestPoliceStations = async (userLat: number, userLng: number): Promise<PoliceStation[]> => {
    const sampleStations: Omit<PoliceStation, 'distance' | 'travelTime'>[] = [
      {
        id: "ps1",
        name: "Central Police Station",
        address: "123 Main Street, Downtown",
        lat: userLat + 0.01,
        lng: userLng + 0.01,
        officersCount: 25,
        contact: "+1234567890"
      },
      {
        id: "ps2",
        name: "East Precinct",
        address: "456 East Avenue",
        lat: userLat + 0.02,
        lng: userLng - 0.01,
        officersCount: 18,
        contact: "+1234567891"
      },
      {
        id: "ps3",
        name: "West District Station",
        address: "789 West Boulevard",
        lat: userLat - 0.015,
        lng: userLng + 0.02,
        officersCount: 22,
        contact: "+1234567892"
      },
      {
        id: "ps4",
        name: "North Division",
        address: "101 North Road",
        lat: userLat - 0.025,
        lng: userLng - 0.015,
        officersCount: 15,
        contact: "+1234567893"
      },
      {
        id: "ps5",
        name: "South Zone Station",
        address: "202 South Lane",
        lat: userLat + 0.03,
        lng: userLng + 0.03,
        officersCount: 20,
        contact: "+1234567894"
      }
    ];

    const stationsWithDistance = await Promise.all(
      sampleStations.map(async (station) => {
        const distance = calculateDistance(userLat, userLng, station.lat, station.lng);
        const travelTime = await getTravelTime(station.lat, station.lng, userLat, userLng);
        
        return {
          ...station,
          distance,
          travelTime
        };
      })
    );

    return stationsWithDistance.sort((a, b) => a.distance - b.distance);
  };

  // Function to calculate distance between two coordinates
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Function to get travel time
  const getTravelTime = async (startLat: number, startLng: number, endLat: number, endLng: number): Promise<string> => {
    try {
      const response = await fetch(
        `https://api.openrouteservice.org/v2/directions/driving-car?api_key=5b3ce3597851110001cf6248b123b0d91e8f4bf28d25a1f19ac4a8e6&start=${startLng},${startLat}&end=${endLng},${endLat}`
      );
      
      if (!response.ok) {
        throw new Error('Routing API failed');
      }
      
      const data = await response.json();
      const duration = data.features[0]?.properties?.segments[0]?.duration || 0;
      const minutes = Math.round(duration / 60);
      return minutes < 60 ? `${minutes} mins` : `${Math.round(minutes / 60)} hours ${minutes % 60} mins`;
    } catch (error) {
      const distance = calculateDistance(startLat, startLng, endLat, endLng);
      const minutes = Math.round(distance * 2);
      return minutes < 60 ? `${minutes} mins` : `${Math.round(minutes / 60)} hours ${minutes % 60} mins`;
    }
  };

  // Function to open map with directions to user
  const openMapDirections = async (userAlert: PanicAlert) => {
    setMapLoading(true);
    try {
      if (!userAlert.location?.lat || !userAlert.location?.lng) {
        alert("No location data available for this user");
        return;
      }

      const userLocation: LiveLocation = {
        lat: userAlert.location.lat,
        lng: userAlert.location.lng,
        address: userAlert.location.address || "User Location",
        placeName: userAlert.location.placeName || "User"
      };

      setSelectedUserLocation(userLocation);
      
      const stations = await findNearestPoliceStations(userLocation.lat, userLocation.lng);
      setPoliceStations(stations);
      
      if (stations.length > 0) {
        setNearestStation(stations[0]);
        setShowMapModal(true);
      }
      
    } catch (error) {
      console.error("Error opening map directions:", error);
      alert("Failed to load map directions");
    } finally {
      setMapLoading(false);
    }
  };

  // Function to open Google Maps with directions
  const openGoogleMapsDirections = (station: PoliceStation) => {
    if (!selectedUserLocation) return;
    
    const url = `https://www.google.com/maps/dir/?api=1&origin=${station.lat},${station.lng}&destination=${selectedUserLocation.lat},${selectedUserLocation.lng}&travelmode=driving`;
    window.open(url, '_blank');
  };

  // Function to get route details
  const getRouteDetails = async (fromLat: number, fromLng: number, toLat: number, toLng: number): Promise<RouteInfo> => {
    try {
      const response = await fetch(
        `https://api.openrouteservice.org/v2/directions/driving-car?api_key=5b3ce3597851110001cf6248b123b0d91e8f4bf28d25a1f19ac4a8e6&start=${fromLng},${fromLat}&end=${toLng},${toLat}`
      );
      
      if (!response.ok) {
        throw new Error('Routing API failed');
      }
      
      const data = await response.json();
      const feature = data.features[0];
      
      return {
        distance: (feature.properties.summary.distance / 1000).toFixed(2) + ' km',
        duration: Math.round(feature.properties.summary.duration / 60) + ' mins',
        polyline: feature.geometry,
        steps: feature.properties.segments[0]?.steps || []
      };
    } catch (error) {
      const distance = calculateDistance(fromLat, fromLng, toLat, toLng);
      return {
        distance: distance.toFixed(2) + ' km',
        duration: Math.round(distance * 2) + ' mins',
        polyline: null,
        steps: []
      };
    }
  };

  // Function to assign police station to panic alert
  const assignPoliceStation = async (alertId: string, station: PoliceStation) => {
    try {
      setAssigningStation(alertId);
      const response = await axios.put(`http://localhost:5000/api/panic-alert/${alertId}/police-station`, {
        policeStation: station
      });
      
      if (response.data.success) {
        toast.success(`Police station ${station.name} assigned successfully`);
        
        // Update the alert in state
        setPanicAlerts(prev => prev.map(alert => 
          alert._id === alertId ? {
            ...alert,
            policeStationSelected: {
              id: station.id,
              name: station.name,
              address: station.address,
              lat: station.lat,
              lng: station.lng,
              assignedAt: new Date().toISOString(),
              status: 'assigned'
            }
          } : alert
        ));
        
        // Update the selected alert if it's currently open
        if (selectedAlert && selectedAlert._id === alertId) {
          setSelectedAlert(prev => prev ? {
            ...prev,
            policeStationSelected: {
              id: station.id,
              name: station.name,
              address: station.address,
              lat: station.lat,
              lng: station.lng,
              assignedAt: new Date().toISOString(),
              status: 'assigned'
            }
          } : prev);
        }
      }
    } catch (error) {
      console.error("Error assigning police station:", error);
      toast.error("Failed to assign police station");
    } finally {
      setAssigningStation(null);
    }
  };

  // Enhanced logout function
  const handleLogout = async () => {
    try {
      localStorage.removeItem('mongoToken');
      localStorage.removeItem('mongoUser');
      localStorage.removeItem('admin');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      sessionStorage.clear();
      
      try {
        await axios.post('http://localhost:5000/api/auth/logout');
      } catch (error) {
        // Ignore if backend logout fails
      }
      
      nav('/');
      
      setTimeout(() => {
        window.location.reload();
      }, 100);
      
    } catch (error) {
      console.error("Logout error:", error);
      nav('/');
    }
  };

  // Fetch all data
  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      try {
        // Fetch current location
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(async (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            const address = await getLocationName(lat, lng);
            
            setLiveLocation({
              lat,
              lng,
              address,
              placeName: address.split(',')[0] || "Current Location"
            });

            const weatherRes = await fetch(
              `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true&timezone=auto`
            );
            const weatherData = await weatherRes.json();
            setWeather(weatherData.current_weather);
            setCity(address.split(',')[0] || "Unknown");
          });
        }

        // Fetch users with panic data
        const usersResponse = await axios.get('http://localhost:5000/api/admin/users');
        
        if (usersResponse.data.success) {
          const usersData = usersResponse.data.users;
          setUsers(usersData);
          
          const totalPanicPresses = usersData.reduce((sum: number, user: UserData) => 
            sum + (user.panicPressCount || 0), 0);
          const totalLogins = usersData.reduce((sum: number, user: UserData) => 
            sum + (user.loginCount || 0), 0);
          const today = new Date().toDateString();
          const activeToday = usersData.filter((user: UserData) => 
            new Date(user.lastLogin || user.createdAt).toDateString() === today
          ).length;
          
          const crimeProgress = Math.min(100, Math.round((totalPanicPresses / Math.max(1, usersData.length)) * 10));
          let crimeProgressLevel = "Analyzing...";
          let crimeLevel: 'Low' | 'Medium' | 'High' | 'Critical' = 'Low';
          
          if (crimeProgress > 70) {
            crimeProgressLevel = "Emergency Response Active";
            crimeLevel = 'Critical';
          } else if (crimeProgress > 50) {
            crimeProgressLevel = "High Alert Monitoring";
            crimeLevel = 'High';
          } else if (crimeProgress > 30) {
            crimeProgressLevel = "Enhanced Surveillance";
            crimeLevel = 'Medium';
          } else {
            crimeProgressLevel = "Normal Patrol";
            crimeLevel = 'Low';
          }
          
          const currentMonth = new Date().getMonth();
          const monthlyBookings = usersData.reduce((sum: number, user: UserData) => {
            const userMonth = new Date(user.createdAt).getMonth();
            return userMonth === currentMonth ? sum + 1 : sum;
          }, 0);
          
          const updatedCrimeData = crimeData.map((item, index) => ({
            ...item,
            crimeRate: Math.min(100, Math.round(crimeProgress * (0.7 + index * 0.1))),
            level: crimeLevel
          }));
          setCrimeData(updatedCrimeData);
          
          setCrimeTrendData({
            labels: updatedCrimeData.map(d => d.month),
            datasets: [
              {
                label: 'Crime Rate (%)',
                data: updatedCrimeData.map(d => d.crimeRate),
                borderColor: '#FF6384',
                backgroundColor: 'rgba(255, 99, 132, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: updatedCrimeData.map(d => 
                  d.level === 'Critical' ? '#F44336' :
                  d.level === 'High' ? '#FF5722' :
                  d.level === 'Medium' ? '#FF9800' : '#4CAF50'
                )
              }
            ]
          });
          
          setDashboardStats(prev => ({
            ...prev,
            totalUsers: usersData.length,
            totalPanicPresses,
            totalLogins,
            activeToday,
            crimeReports: totalPanicPresses,
            avgLoginPerUser: usersData.length > 0 ? 
              Math.round(totalLogins / usersData.length) : 0,
            activeEmergencies: totalPanicPresses,
            crimeProgressLevel,
            monthlyBookings
          }));
        }

        // Fetch panic alerts
        const alertsResponse = await axios.get('http://localhost:5000/api/admin/panic-alerts');
        
        if (alertsResponse.data.success) {
          const alertsWithLocation = await Promise.all(
            alertsResponse.data.alerts.map(async (alert: PanicAlert) => {
              if (alert.location?.lat && alert.location?.lng) {
                const placeName = await getLocationName(alert.location.lat, alert.location.lng);
                return {
                  ...alert,
                  location: {
                    ...alert.location,
                    placeName
                  }
                };
              }
              return alert;
            })
          );
          
          setPanicAlerts(alertsWithLocation);
          
          const activeEmergencies = alertsWithLocation.filter(
            (alert: PanicAlert) => alert.status === 'active'
          ).length;
          const resolvedEmergencies = alertsWithLocation.filter(
            (alert: PanicAlert) => alert.status === 'resolved'
          ).length;
          
          setDashboardStats(prev => ({
            ...prev,
            activeEmergencies,
            resolvedEmergencies
          }));
        }

      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
    
    const interval = setInterval(fetchAllData, 30000);
    return () => clearInterval(interval);
  }, []);

  // Update alert status
  const updateAlertStatus = async (alertId: string, status: string) => {
    try {
      setResolvingAlert(alertId);
      const response = await axios.put(`http://localhost:5000/api/panic-alert/${alertId}/status`, 
        { status }
      );
      
      setPanicAlerts(prev => prev.map(alert => 
        alert._id === alertId ? { ...alert, status } : alert
      ));
      
      if (status === 'resolved') {
        setDashboardStats(prev => ({
          ...prev,
          activeEmergencies: Math.max(0, prev.activeEmergencies - 1),
          resolvedEmergencies: prev.resolvedEmergencies + 1
        }));
      }
      
      if (selectedAlert && selectedAlert._id === alertId) {
        setSelectedAlert(prev => prev ? { ...prev, status } : prev);
      }
      
      toast.success(`Alert status updated to ${status}`);
    } catch (error) {
      console.error("Error updating alert status:", error);
      toast.error("Failed to update alert status");
    } finally {
      setResolvingAlert(null);
    }
  };

  // Function to resolve alert from table
  const resolveAlert = async (alert: PanicAlert) => {
    if (alert.status === 'resolved') {
      toast.info("Alert is already resolved");
      return;
    }
    
    if (window.confirm(`Are you sure you want to mark this alert from ${alert.userName} as resolved?`)) {
      await updateAlertStatus(alert._id, 'resolved');
    }
  };

  // Export to Excel
  const exportToExcel = () => {
    try {
      const exportData = panicAlerts.map((alert, index) => ({
        'No': index + 1,
        'Client Name': alert.userName,
        'Email': alert.userEmail,
        'Phone': alert.userPhone,
        'Home Address': alert.userAddress || "Not available",
        'Time': new Date(alert.timestamp).toLocaleString(),
        'Location': alert.location?.placeName || alert.location?.address || "Unknown",
        'Coordinates': `${alert.location?.lat?.toFixed(6)}, ${alert.location?.lng?.toFixed(6)}`,
        'Photos Count': alert.photosCount,
        'Video Available': (alert.videoUrl || alert.videoBase64) ? 'Yes' : 'No',
        'Status': alert.status,
        'Emergency Type': alert.emergencyType,
        'Police Station': alert.policeStationSelected?.name || 'Not assigned',
        'Station Assigned At': alert.policeStationSelected?.assignedAt ? 
          new Date(alert.policeStationSelected.assignedAt).toLocaleString() : 'N/A'
      }));

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Panic Alerts");
      
      const fileName = `panic-alerts-${new Date().toISOString().split('T')[0]}.xlsx`;
      XLSX.writeFile(wb, fileName);
      
      toast.success(`✅ Data exported successfully to ${fileName}`);
    } catch (error) {
      console.error("Error exporting to Excel:", error);
      toast.error("❌ Failed to export data");
    }
  };

  // View alert details
  const viewAlertDetails = (alert: PanicAlert) => {
    setSelectedAlert(alert);
    setShowDetailsModal(true);
  };

  // Map Modal Component
  const MapModal = () => {
    if (!showMapModal || !selectedUserLocation || !nearestStation) return null;

    return (
      <div style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        backgroundColor: "rgba(0,0,0,0.95)",
        zIndex: 999999,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "20px"
      }}>
        <div style={{
          position: "relative",
          width: "100%",
          maxWidth: "1200px",
          backgroundColor: "#111",
          padding: "20px",
          borderRadius: "10px",
          maxHeight: "90vh",
          overflowY: "auto"
        }}>
          <button
            onClick={() => setShowMapModal(false)}
            style={{
              position: "absolute",
              top: "10px",
              right: "10px",
              background: "#FF4444",
              color: "white",
              border: "none",
              borderRadius: "50%",
              width: "30px",
              height: "30px",
              cursor: "pointer",
              zIndex: 1000000
            }}
          >
            ✕
          </button>
          
          <h4 style={{ color: "#c59309ff", marginBottom: "15px" }}>
            <FaDirections /> Navigation to {selectedAlert?.userName || "User"}
          </h4>
          
          <div style={{ display: "flex", gap: "20px", flexWrap: "wrap" }}>
            {/* Left Column: Map */}
            <div style={{ flex: "1", minWidth: "300px" }}>
              <div className="glass-card" style={{ padding: "15px", marginBottom: "15px" }}>
                <h6 style={{ color: "#c59309ff", marginBottom: "10px" }}>
                  <FaMapMarkerAlt /> User Location
                </h6>
                <p style={{ color: "#fff", marginBottom: "5px" }}>
                  <strong>Address:</strong> {selectedUserLocation.address}
                </p>
                <p style={{ color: "#fff", marginBottom: "5px" }}>
                  <strong>Coordinates:</strong> {selectedUserLocation.lat.toFixed(6)}, {selectedUserLocation.lng.toFixed(6)}
                </p>
                {selectedAlert && (
                  <p style={{ color: "#fff" }}>
                    <strong>Alert Time:</strong> {new Date(selectedAlert.timestamp).toLocaleString()}
                  </p>
                )}
              </div>
              
              {/* Google Maps Embed */}
              <div style={{ borderRadius: "10px", overflow: "hidden", marginBottom: "15px" }}>
                <iframe
                  width="100%"
                  height="300"
                  style={{ border: "none" }}
                  src={`https://www.google.com/maps/embed/v1/directions?key=AIzaSyB41DRUbKWJHPxaFjMAwdrzWzbVKartNGg&origin=${nearestStation.lat},${nearestStation.lng}&destination=${selectedUserLocation.lat},${selectedUserLocation.lng}&mode=driving`}
                  allowFullScreen
                  loading="lazy"
                  title="Navigation Map"
                ></iframe>
              </div>
              
              <div className="glass-card" style={{ padding: "15px" }}>
                <h6 style={{ color: "#c59309ff", marginBottom: "10px" }}>
                  <FaRoute /> Route Information
                </h6>
                {routeInfo ? (
                  <>
                    <p style={{ color: "#fff", marginBottom: "5px" }}>
                      <strong>Distance:</strong> {routeInfo.distance}
                    </p>
                    <p style={{ color: "#fff", marginBottom: "5px" }}>
                      <strong>Estimated Time:</strong> {routeInfo.duration}
                    </p>
                    <button
                      onClick={() => openGoogleMapsDirections(nearestStation)}
                      style={{
                        background: "#4CAF50",
                        color: "white",
                        border: "none",
                        padding: "10px 15px",
                        borderRadius: "5px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        marginTop: "10px"
                      }}
                    >
                      <FaDirections /> Open in Google Maps
                    </button>
                  </>
                ) : (
                  <p style={{ color: "#fff" }}>Loading route information...</p>
                )}
              </div>
            </div>
            
            {/* Right Column: Police Stations */}
            <div style={{ flex: "1", minWidth: "300px" }}>
              <div className="glass-card" style={{ padding: "15px" }}>
                <h6 style={{ color: "#c59309ff", marginBottom: "15px" }}>
                   Nearest Police Stations
                </h6>
                
                {policeStations.map((station, index) => (
                  <div 
                    key={station.id}
                    style={{
                      padding: "15px",
                      marginBottom: "10px",
                      borderRadius: "8px",
                      backgroundColor: station.id === nearestStation.id ? "rgba(197, 147, 9, 0.2)" : "rgba(255,255,255,0.05)",
                      border: station.id === nearestStation.id ? "1px solid #c59309ff" : "1px solid rgba(255,255,255,0.1)"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <h6 style={{ color: "#c59309ff", marginBottom: "5px" }}>
                          {index === 0 && "🚨 "}{station.name}
                        </h6>
                        <p style={{ color: "#ccc", fontSize: "0.9rem", marginBottom: "5px" }}>
                          {station.address}
                        </p>
                        <div style={{ display: "flex", gap: "15px", flexWrap: "wrap" }}>
                          <span style={{ color: "#fff", fontSize: "0.85rem" }}>
                            <FaCar /> {station.distance.toFixed(2)} km
                          </span>
                          <span style={{ color: "#fff", fontSize: "0.85rem" }}>
                            ⏱️ {station.travelTime}
                          </span>
                          <span style={{ color: "#fff", fontSize: "0.85rem" }}>
                            👮 {station.officersCount} officers
                          </span>
                        </div>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                        <button
                          onClick={() => openGoogleMapsDirections(station)}
                          style={{
                            background: station.id === nearestStation.id ? "#c59309ff" : "#36A2EB",
                            color: "white",
                            border: "none",
                            padding: "5px 10px",
                            borderRadius: "5px",
                            cursor: "pointer",
                            fontSize: "0.8rem",
                            display: "flex",
                            alignItems: "center",
                            gap: "5px"
                          }}
                        >
                          <FaDirections /> Navigate
                        </button>
                        {selectedAlert && !selectedAlert.policeStationSelected && (
                          <button
                            onClick={() => {
                              assignPoliceStation(selectedAlert._id, station);
                              setShowMapModal(false);
                            }}
                            disabled={assigningStation === selectedAlert._id}
                            style={{
                              background: "#4CAF50",
                              color: "white",
                              border: "none",
                              padding: "5px 10px",
                              borderRadius: "5px",
                              cursor: "pointer",
                              fontSize: "0.8rem",
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                              opacity: assigningStation === selectedAlert._id ? 0.7 : 1
                            }}
                          >
                            {assigningStation === selectedAlert._id ? (
                              <>
                                <div className="spinner-border spinner-border-sm" role="status">
                                  <span className="visually-hidden">Assigning...</span>
                                </div>
                                Assigning...
                              </>
                            ) : (
                              <>
                                <FaCheckCircle /> Assign
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                    <p style={{ color: "#aaa", fontSize: "0.8rem", marginTop: "10px", marginBottom: 0 }}>
                      📞 {station.contact}
                    </p>
                  </div>
                ))}
              </div>
              
              {/* Emergency Instructions */}
              <div className="glass-card" style={{ padding: "15px", marginTop: "15px" }}>
                <h6 style={{ color: "#FF4444", marginBottom: "10px" }}>
                  ⚠️ Emergency Response Protocol
                </h6>
                <ul style={{ color: "#ccc", fontSize: "0.9rem", paddingLeft: "20px", marginBottom: 0 }}>
                  <li>Dispatch nearest unit immediately</li>
                  <li>Maintain communication with user</li>
                  <li>Alert hospital if medical assistance needed</li>
                  <li>Coordinate with backup units</li>
                  <li>Update central command</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Media Viewer Modal Component
  const MediaViewerModal = () => {
    if (!showMediaViewer || mediaItems.length === 0) return null;
    
    const currentMedia = mediaItems[currentMediaIndex];
    
    return (
      <div style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        backgroundColor: "rgba(0,0,0,0.98)",
        zIndex: 1000000,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: "20px"
      }}>
        {/* Header */}
        <div style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          padding: "20px",
          background: "rgba(0,0,0,0.8)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 1000001
        }}>
          <div>
            <h4 style={{ color: "#c59309ff", margin: 0 }}>
              {selectedAlert?.userName}'s Emergency Media
            </h4>
            <p style={{ color: "#fff", margin: "5px 0 0 0", fontSize: "0.9rem" }}>
              File {currentMediaIndex + 1} of {mediaItems.length} • {currentMedia.type === 'image' ? 'Photo' : 'Video'} • {new Date(currentMedia.timestamp).toLocaleString()}
            </p>
          </div>
          <button
            onClick={() => setShowMediaViewer(false)}
            style={{
              background: "#FF4444",
              color: "white",
              border: "none",
              borderRadius: "50%",
              width: "40px",
              height: "40px",
              cursor: "pointer",
              fontSize: "20px",
              display: "flex",
              justifyContent: "center",
              alignItems: "center"
            }}
          >
            <FaTimes />
          </button>
        </div>
        
        {/* Main Content */}
        <div style={{
          flex: 1,
          width: "100%",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          marginTop: "80px",
          marginBottom: "100px"
        }}>
          {currentMedia.type === 'image' ? (
            <img
              src={currentMedia.url}
              alt={`Emergency photo ${currentMediaIndex + 1}`}
              style={{
                maxWidth: "90%",
                maxHeight: "70vh",
                borderRadius: "10px",
                boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
                objectFit: "contain"
              }}
              onError={(e) => {
                // Try alternative Base64 formats if direct loading fails
                const img = e.currentTarget as HTMLImageElement;
                if (!img.src.startsWith('data:')) {
                  img.src = `data:image/jpeg;base64,${currentMedia.url}`;
                } else if (img.src.includes('base64,')) {
                  const parts = img.src.split('base64,');
                  img.src = `data:image/jpeg;base64,${parts[1] || parts[0]}`;
                }
              }}
            />
          ) : (
            <video
              controls
              autoPlay
              style={{
                maxWidth: "90%",
                maxHeight: "70vh",
                borderRadius: "10px",
                boxShadow: "0 10px 30px rgba(0,0,0,0.5)"
              }}
              onError={(e) => {
                // Try alternative Base64 formats if direct loading fails
                const video = e.currentTarget as HTMLVideoElement;
                if (!video.src.startsWith('data:')) {
                  video.src = `data:video/mp4;base64,${currentMedia.url}`;
                } else if (video.src.includes('base64,')) {
                  const parts = video.src.split('base64,');
                  video.src = `data:video/mp4;base64,${parts[1] || parts[0]}`;
                }
              }}
            >
              <source src={currentMedia.url} type="video/mp4" />
              Your browser does not support the video tag.
            </video>
          )}
        </div>
        
        {/* Controls */}
        <div style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          padding: "20px",
          background: "rgba(0,0,0,0.8)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 1000001
        }}>
          {/* Navigation */}
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <button
              onClick={() => setCurrentMediaIndex(prev => prev === 0 ? mediaItems.length - 1 : prev - 1)}
              disabled={mediaItems.length <= 1}
              style={{
                background: "#c59309ff",
                color: "white",
                border: "none",
                padding: "10px 15px",
                borderRadius: "5px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                opacity: mediaItems.length <= 1 ? 0.5 : 1
              }}
            >
              <FaArrowLeft /> Previous
            </button>
            <span style={{ color: "#fff", minWidth: "100px", textAlign: "center" }}>
              {currentMediaIndex + 1} / {mediaItems.length}
            </span>
            <button
              onClick={() => setCurrentMediaIndex(prev => prev === mediaItems.length - 1 ? 0 : prev + 1)}
              disabled={mediaItems.length <= 1}
              style={{
                background: "#c59309ff",
                color: "white",
                border: "none",
                padding: "10px 15px",
                borderRadius: "5px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                opacity: mediaItems.length <= 1 ? 0.5 : 1
              }}
            >
              Next <FaArrowRight />
            </button>
          </div>
          
          {/* Media Info and Download */}
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <span style={{ 
              color: currentMedia.type === 'image' ? '#36A2EB' : '#FF4444',
              padding: "5px 10px",
              borderRadius: "20px",
              background: "rgba(255,255,255,0.1)",
              display: "flex",
              alignItems: "center",
              gap: "5px"
            }}>
              {currentMedia.type === 'image' ? <FaImage /> : <FaVideo />} {currentMedia.type.toUpperCase()}
            </span>
            <button
              onClick={() => downloadMediaFile(currentMedia)}
              disabled={downloadingMedia === currentMedia.filename}
              style={{
                background: "#4CAF50",
                color: "white",
                border: "none",
                padding: "10px 15px",
                borderRadius: "5px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px"
              }}
            >
              {downloadingMedia === currentMedia.filename ? (
                <>
                  <div className="spinner-border spinner-border-sm" role="status">
                    <span className="visually-hidden">Downloading...</span>
                  </div>
                  Downloading...
                </>
              ) : (
                <>
                  <FaDownload /> Download
                </>
              )}
            </button>
            <button
              onClick={() => downloadAllMedia(selectedAlert!)}
              disabled={mediaItems.length === 0}
              style={{
                background: "#36A2EB",
                color: "white",
                border: "none",
                padding: "10px 15px",
                borderRadius: "5px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px"
              }}
            >
              <FaDownload /> Download All
            </button>
          </div>
        </div>
        
        {/* Thumbnails */}
        {mediaItems.length > 1 && (
          <div style={{
            position: "absolute",
            bottom: "100px",
            left: 0,
            right: 0,
            padding: "10px 20px",
            display: "flex",
            gap: "10px",
            overflowX: "auto",
            background: "rgba(0,0,0,0.7)"
          }}>
            {mediaItems.map((item, index) => (
              <div
                key={index}
                onClick={() => setCurrentMediaIndex(index)}
                style={{
                  position: "relative",
                  cursor: "pointer",
                  border: index === currentMediaIndex ? "3px solid #c59309ff" : "1px solid #666",
                  borderRadius: "5px",
                  overflow: "hidden",
                  minWidth: "80px",
                  height: "60px",
                  flexShrink: 0
                }}
              >
                {item.type === 'image' ? (
                  <img
                    src={item.url}
                    alt={`Thumbnail ${index + 1}`}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover"
                    }}
                  />
                ) : (
                  <div style={{
                    width: "100%",
                    height: "100%",
                    background: "#333",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    color: "#fff"
                  }}>
                    <FaVideo size={24} />
                  </div>
                )}
                <div style={{
                  position: "absolute",
                  bottom: 0,
                  right: 0,
                  background: index === currentMediaIndex ? "#c59309ff" : "#666",
                  color: "white",
                  padding: "2px 5px",
                  fontSize: "10px",
                  borderRadius: "3px 0 0 0"
                }}>
                  {index + 1}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Details Modal Component
  const DetailsModal = () => {
    if (!showDetailsModal || !selectedAlert) return null;
    
    const mediaCount = (selectedAlert.photos?.length || 0) + (selectedAlert.videoUrl || selectedAlert.videoBase64 ? 1 : 0);
    const photoCount = Math.min(selectedAlert.photos?.length || 0, 3);
    
    return (
      <div style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        backgroundColor: "rgba(0,0,0,0.9)",
        zIndex: 999999,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "20px"
      }}>
        <div style={{
          position: "relative",
          width: "100%",
          maxWidth: "700px",
          backgroundColor: "#111",
          padding: "30px",
          borderRadius: "10px",
          color: "white",
          maxHeight: "90vh",
          overflowY: "auto"
        }}>
          <button
            onClick={() => setShowDetailsModal(false)}
            style={{
              position: "absolute",
              top: "10px",
              right: "10px",
              background: "#FF4444",
              color: "white",
              border: "none",
              borderRadius: "50%",
              width: "30px",
              height: "30px",
              cursor: "pointer",
              fontSize: "16px"
            }}
          >
            ✕
          </button>
          
          <h3 style={{ color: "#c59309ff", marginBottom: "20px", borderBottom: "2px solid #c59309ff", paddingBottom: "10px" }}>
            <FaEye /> Alert Details
          </h3>
          
          <div style={{ marginBottom: "20px" }}>
            <h5 style={{ color: "#c59309ff", marginBottom: "10px" }}>Client Information</h5>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
              <div>
                <p style={{ margin: "5px 0" }}><strong>Name:</strong> {selectedAlert.userName}</p>
                <p style={{ margin: "5px 0" }}><strong>Email:</strong> {selectedAlert.userEmail}</p>
              </div>
              <div>
                <p style={{ margin: "5px 0" }}><strong>Phone:</strong> {selectedAlert.userPhone}</p>
                <p style={{ margin: "5px 0" }}><strong>Home Address:</strong> {selectedAlert.userAddress || "Not available"}</p>
              </div>
            </div>
          </div>
          
          <div style={{ marginBottom: "20px" }}>
            <h5 style={{ color: "#c59309ff", marginBottom: "10px" }}>Emergency Details</h5>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
              <div>
                <p style={{ margin: "5px 0" }}><strong>Time:</strong> {new Date(selectedAlert.timestamp).toLocaleString()}</p>
                <p style={{ margin: "5px 0" }}><strong>Emergency Type:</strong> {selectedAlert.emergencyType}</p>
              </div>
              <div>
                <p style={{ margin: "5px 0" }}><strong>Status:</strong> 
                  <span style={{ 
                    color: selectedAlert.status === "resolved" ? "#4CAF50" : 
                          selectedAlert.status === "pending" ? "#FF9800" : "#FF4444",
                    marginLeft: "10px",
                    fontWeight: "bold"
                  }}>
                    {selectedAlert.status || "active"}
                  </span>
                </p>
                <p style={{ margin: "5px 0" }}><strong>Duration:</strong> {selectedAlert.duration || 0} seconds</p>
              </div>
            </div>
          </div>
          
          <div style={{ marginBottom: "20px" }}>
            <h5 style={{ color: "#c59309ff", marginBottom: "10px" }}>Location Information</h5>
            <p style={{ margin: "5px 0" }}><strong>Place Name:</strong> {selectedAlert.location?.placeName || selectedAlert.location?.address || "Unknown"}</p>
            <p style={{ margin: "5px 0" }}><strong>Address:</strong> {selectedAlert.location?.address || "Unknown"}</p>
            <p style={{ margin: "5px 0" }}><strong>Coordinates:</strong> {selectedAlert.location?.lat?.toFixed(6)}, {selectedAlert.location?.lng?.toFixed(6)}</p>
          </div>
          
          {/* Police Station Assignment */}
          <div style={{ marginBottom: "20px" }}>
            <h5 style={{ color: "#c59309ff", marginBottom: "10px" }}>Police Station Assignment</h5>
            {selectedAlert.policeStationSelected ? (
              <div style={{ 
                background: "rgba(197, 147, 9, 0.1)", 
                padding: "15px", 
                borderRadius: "8px" 
              }}>
                <p style={{ margin: "5px 0" }}>
                  <strong>Assigned Station:</strong> {selectedAlert.policeStationSelected.name}
                </p>
                <p style={{ margin: "5px 0" }}>
                  <strong>Address:</strong> {selectedAlert.policeStationSelected.address}
                </p>
                <p style={{ margin: "5px 0" }}>
                  <strong>Assigned At:</strong> {new Date(selectedAlert.policeStationSelected.assignedAt).toLocaleString()}
                </p>
                <p style={{ margin: "5px 0" }}>
                  <strong>Status:</strong> 
                  <span style={{ 
                    color: "#4CAF50",
                    marginLeft: "10px",
                    fontWeight: "bold"
                  }}>
                    {selectedAlert.policeStationSelected.status || "assigned"}
                  </span>
                </p>
                <button
                  onClick={() => {
                    const station: PoliceStation = {
                      id: selectedAlert.policeStationSelected!.id,
                      name: selectedAlert.policeStationSelected!.name,
                      address: selectedAlert.policeStationSelected!.address,
                      lat: selectedAlert.policeStationSelected!.lat,
                      lng: selectedAlert.policeStationSelected!.lng,
                      distance: 0,
                      travelTime: "",
                      officersCount: 0,
                      contact: ""
                    };
                    openGoogleMapsDirections(station);
                  }}
                  style={{
                    background: "#c59309ff",
                    color: "white",
                    border: "none",
                    padding: "8px 15px",
                    borderRadius: "5px",
                    cursor: "pointer",
                    marginTop: "10px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px"
                  }}
                >
                  <FaDirections /> Navigate to Station
                </button>
              </div>
            ) : (
              <div style={{ 
                background: "rgba(255, 68, 68, 0.1)", 
                padding: "15px", 
                borderRadius: "8px" 
              }}>
                <p style={{ margin: "5px 0", color: "#FF9800" }}>
                  <FaClock /> No police station assigned yet
                </p>
                <button
                  onClick={() => {
                    openMapDirections(selectedAlert);
                    setShowDetailsModal(false);
                  }}
                  style={{
                    background: "#36A2EB",
                    color: "white",
                    border: "none",
                    padding: "8px 15px",
                    borderRadius: "5px",
                    cursor: "pointer",
                    marginTop: "10px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px"
                  }}
                >
                  <FaDirections /> Assign Police Station
                </button>
              </div>
            )}
          </div>
          
          <div style={{ marginBottom: "25px" }}>
            <h5 style={{ color: "#c59309ff", marginBottom: "10px" }}>Media Files</h5>
            <div style={{ 
              background: "rgba(255,255,255,0.05)", 
              padding: "15px", 
              borderRadius: "8px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center"
            }}>
              <div>
                <p style={{ margin: "5px 0", display: "flex", alignItems: "center", gap: "10px" }}>
                  <FaImages style={{ color: "#36A2EB" }} /> 
                  <span>Photos: {photoCount} (max 3)</span>
                </p>
                <p style={{ margin: "5px 0", display: "flex", alignItems: "center", gap: "10px" }}>
                  <FaVideo style={{ color: "#FF4444" }} /> 
                  <span>Video: {(selectedAlert.videoUrl || selectedAlert.videoBase64) ? "Available" : "Not available"}</span>
                </p>
              </div>
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  onClick={() => {
                    viewMediaFiles(selectedAlert);
                    setShowDetailsModal(false);
                  }}
                  style={{
                    background: "#36A2EB",
                    color: "white",
                    border: "none",
                    padding: "8px 15px",
                    borderRadius: "5px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "5px"
                  }}
                >
                  <FaImages /> View
                </button>
                <button
                  onClick={() => downloadAllMedia(selectedAlert)}
                  style={{
                    background: "#4CAF50",
                    color: "white",
                    border: "none",
                    padding: "8px 15px",
                    borderRadius: "5px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "5px"
                  }}
                >
                  <FaDownload /> Download All
                </button>
              </div>
            </div>
          </div>
          
          <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", flexWrap: "wrap" }}>
            <button
              onClick={() => openMapDirections(selectedAlert)}
              style={{
                background: "#c59309ff",
                color: "white",
                border: "none",
                padding: "10px 20px",
                borderRadius: "5px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px"
              }}
            >
              <FaDirections /> Navigate to Location
            </button>
            {selectedAlert.status !== 'resolved' && (
              <button
                onClick={() => {
                  updateAlertStatus(selectedAlert._id, 'resolved');
                  setShowDetailsModal(false);
                }}
                style={{
                  background: "#4CAF50",
                  color: "white",
                  border: "none",
                  padding: "10px 20px",
                  borderRadius: "5px",
                  cursor: "pointer"
                }}
              >
                Mark as Resolved
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Admin cards data
  const adminCards = [
    { 
      topic: "Total Clients", 
      content: dashboardStats.totalUsers.toString(), 
      color: "#36A2EB",
      icon: <FaUsers size={24} />
    },
    { 
      topic: "Crime Progress Level", 
      content: dashboardStats.crimeProgressLevel, 
      color: "#FF6384",
      icon: <FaChartLine size={24} />
    },
    { 
      topic: "Panic Alerts", 
      content: dashboardStats.totalPanicPresses.toString(), 
      color: "#FF4444",
      icon: <FaBell size={24} />
    },
    { 
      topic: "Active Clients", 
      content: dashboardStats.activeToday.toString(), 
      color: "#4BC0C0",
      icon: <FaUserCheck size={24} />
    },
    { 
      topic: "Crime Level", 
      content: `${crimeData[crimeData.length - 1]?.crimeRate || 0}%`, 
      color: "#9966FF",
      icon: <FaExclamationTriangle size={24} />
    },
    { 
      topic: "Monthly Reports", 
      content: dashboardStats.monthlyBookings.toString(), 
      color: "#4CAF50",
      icon: <FaShieldAlt size={24} />
    }
  ];

  // Doughnut Chart - Crime Level Distribution
  const doughnutData = {
    labels: ["Low Crime", "Medium Crime", "High Crime", "Critical"],
    datasets: [
      {
        data: [
          liveCrimeStats.filter(s => s.level === 'Low').length * 10,
          liveCrimeStats.filter(s => s.level === 'Medium').length * 20,
          liveCrimeStats.filter(s => s.level === 'High').length * 30,
          liveCrimeStats.filter(s => s.level === 'Critical').length * 40
        ],
        backgroundColor: ['#4CAF50', '#FF9800', '#FF5722', '#F44336'],
        borderColor: ['#4CAF50', '#FF9800', '#FF5722', '#F44336'],
        borderWidth: 1
      }
    ]
  };

  const doughnutOptions = {
    responsive: true,
    plugins: {
      legend: { 
        position: "bottom" as const,
        labels: { color: tickColor }
      },
      title: {
        display: true,
        text: 'Crime Level Distribution',
        color: tickColor
      }
    }
  };

  // Bar Chart - Live Crime Statistics by Area
  const barData = {
    labels: liveCrimeStats.map(stat => stat.area),
    datasets: [
      {
        label: 'Live Crime Incidents',
        data: liveCrimeStats.map(stat => stat.crimeCount),
        backgroundColor: liveCrimeStats.map(stat => 
          stat.level === 'Critical' ? '#F44336' :
          stat.level === 'High' ? '#FF5722' :
          stat.level === 'Medium' ? '#FF9800' : '#4CAF50'
        ),
        borderColor: liveCrimeStats.map(stat => 
          stat.level === 'Critical' ? '#F44336' :
          stat.level === 'High' ? '#FF5722' :
          stat.level === 'Medium' ? '#FF9800' : '#4CAF50'
        ),
        borderWidth: 1
      }
    ]
  };

  const barOptions = {
    responsive: true,
    plugins: {
      legend: { 
        display: false
      },
      title: {
        display: true,
        text: 'Live Crime Statistics by Area',
        color: tickColor
      }
    },
    scales: {
      x: { 
        ticks: { color: tickColor }
      },
      y: { 
        beginAtZero: true,
        ticks: { color: tickColor }
      }
    }
  };

  // Radar Chart - Live Crime Metrics
  const radarData = {
    labels: liveCrimeStats.map(stat => stat.area),
    datasets: [{
      label: 'Live Crime Metrics',
      backgroundColor: 'rgba(255, 99, 132, 0.2)',
      borderColor: '#FF6384',
      pointBackgroundColor: liveCrimeStats.map(stat => 
        stat.level === 'Critical' ? '#F44336' :
        stat.level === 'High' ? '#FF5722' :
        stat.level === 'Medium' ? '#FF9800' : '#4CAF50'
      ),
      pointBorderColor: '#fff',
      pointHoverBackgroundColor: '#fff',
      pointHoverBorderColor: '#FF6384',
      data: liveCrimeStats.map(stat => stat.crimeCount)
    }]
  };

  const radarOptions = {
    responsive: true,
    plugins: {
      legend: { 
        position: "bottom" as const,
        labels: { color: tickColor }
      },
      title: {
        display: true,
        text: 'Live Crime Area Analysis',
        color: tickColor
      }
    },
    scales: {
      r: {
        angleLines: { color: tickColor + '30' },
        grid: { color: tickColor + '30' },
        pointLabels: { color: tickColor },
        ticks: { 
          display: false,
          stepSize: 10
        },
        suggestedMin: 0,
        suggestedMax: 40
      }
    }
  };

  // Crime Trend Line Graph options
  const lineOptions = {
    responsive: true,
    plugins: {
      legend: { 
        position: "top" as const,
        labels: { color: tickColor }
      },
      title: {
        display: true,
        text: 'Monthly Crime Rate Trends',
        color: tickColor
      },
      tooltip: {
        callbacks: {
          label: function(context: any) {
            const dataIndex = context.dataIndex;
            const level = crimeData[dataIndex]?.level || 'Medium';
            return `Crime Rate: ${context.parsed.y}% (${level})`;
          }
        }
      }
    },
    scales: {
      x: { 
        ticks: { color: tickColor },
        grid: { color: tickColor + '20' }
      },
      y: { 
        beginAtZero: true,
        max: 100,
        ticks: { 
          color: tickColor,
          callback: function(value: string | number) {
            return value + '%';
          }
        },
        grid: { color: tickColor + '20' }
      }
    },
    elements: {
      point: {
        radius: 5,
        hoverRadius: 8
      }
    }
  };

  return (
    <div className="dashboard-wrapper">
      {/* Media Viewer Modal */}
      <MediaViewerModal />
      
      {/* Details Modal */}
      <DetailsModal />
      
      {/* Map Modal */}
      <MapModal />
      
      {/* Google Maps Background */}
      <iframe
        className="background-map"
        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3153.086674738927!2d-122.4206793846816!3d37.77851977975809!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8085808e5b8c3e15%3A0x8f24ab0d485a9140!2sSan+Francisco%2C+CA!5e0!3m2!1sen!2sus!4v1699845092732!5m2!1sen!2sus"
        width="100%"
        height="100%"
        style={{ position: "fixed", top: 0, left: 0, border: 0, zIndex: -1 }}
        allowFullScreen
        loading="lazy"
        title="Map Background"
      ></iframe>

      <div className="container-fluid glass-container">
        <div className="row">
          {/* Sidebar */}
          <nav className="col-md-2 sidebar glass-card">
            <div className="sidebar-sticky">
              <ul className="nav flex-column">
                <li className="nav-item mb-3">
                  <div className="text-center">
                    <img
                      src="../assets/Naruto.jpg"
                      onError={(e) => {
                        e.currentTarget.src = `https://picsum.photos/seed/admin-${Date.now()}/120/120`;
                      }}
                      style={{ 
                        width: "120px", 
                        height: "120px", 
                        borderRadius: "50%", 
                        objectFit: "cover",
                        border: "3px solid #c59309ff"
                      }}
                      alt="Admin Profile"
                    />
                    <p className="mt-2" style={{color:'#c59309ff', fontWeight: 'bold'}}>
                      Admin User
                    </p>
                  </div>
                </li>
                <li className="nav-item mb-2">
                  <Link className="nav-link" to="/" style={{color:'#c59309ff', fontWeight: 'bold'}}>
                    <FaHome /> Home 
                  </Link>
                </li>
                <li className="nav-item mb-2">
                  <Link className="nav-link active" to="/adminDashboard" style={{color:'#c59309ff'}}>
                    <FaChartBar /> Admin Dashboard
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
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <FaSignOutAlt /> Logout
                  </button>
                </li>
              </ul>

              {/* Current Location & Weather */}
              <div className="weather-card glass-card mt-4">
                {liveLocation && (
                  <>
                    <h5 style={{color:'#c59309ff'}}>Current Location</h5>
                    <p style={{ fontSize: "0.9rem", color:'#c59309ff'}}>
                      <FaLocationArrow /> {liveLocation.placeName}
                    </p>
                    <p style={{ color: '#ddd', fontSize: '0.8rem' }}>
                      {liveLocation.address}
                    </p>
                  </>
                )}
                {weather && (
                  <>
                    <h5 style={{color:'#c59309ff', marginTop: '15px'}}>Current Temperature</h5>
                    <p style={{ fontSize: "1.5rem", color:'#c59309ff'}}>{Math.round(weather.temperature)}°C</p>
                    <p style={{ color: '#ddd', fontSize: '0.9rem' }}>{city}</p>
                  </>
                )}
              </div>
            </div>
          </nav>

          {/* Main Content */}
          <main className="col-md-10 ml-sm-auto px-4">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: "25px" }}>
              <h4 style={{color:'#c59309ff'}}>Emergency Response Dashboard</h4>
              <span style={{ color: '#c59309ff', fontSize: '0.9rem' }}>
                Live Update: {new Date().toLocaleTimeString()}
              </span>
            </div>

            {/* Loading indicator */}
            {loading && (
              <div className="text-center my-4">
                <div className="spinner-border text-warning" role="status">
                  <span className="visually-hidden">Loading dashboard data...</span>
                </div>
                <p className="mt-2" style={{color:'#c59309ff'}}>Loading emergency statistics...</p>
              </div>
            )}

            {/* Admin Stats Cards */}
            <div className="row mb-4" style={{ margin: "0" }}>
              {adminCards.map((card, index) => (
                <div key={index} className="col-xl-2 col-lg-4 col-md-4 col-sm-6 mb-3" style={{ padding: "5px" }}>
                  <div 
                    className="glass-card" 
                    style={{
                      padding: "15px",
                      borderRadius: "12px",
                      textAlign: "center",
                      minHeight: "130px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "center",
                      transition: "all 0.3s ease",
                      cursor: "pointer",
                      border: `2px solid ${card.color}20`,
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
                    <div style={{ color: card.color, marginBottom: "8px", display: 'flex', justifyContent: 'center' }}>
                      {card.icon}
                    </div>
                    <h6 style={{ 
                      color: card.color, 
                      marginBottom: "8px",
                      fontSize: "0.9rem",
                      fontWeight: "bold"
                    }}>
                      {card.topic}
                    </h6>
                    <div 
                      style={{
                        fontSize: card.topic.includes("Level") ? "0.9rem" : "1.5rem",
                        fontWeight: "bold",
                        color: card.color,
                        wordWrap: 'break-word',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {card.content}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Emergency Alerts Table */}
            <div className="glass-card mt-4" style={{ padding: "20px", background: 'rgba(255,255,255,0.9)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: "20px" }}>
                <h5 style={{color:'#c59309ff', margin: 0 }}>
                  Emergency Panic Alerts ({panicAlerts.length})
                </h5>
                <button 
                  onClick={exportToExcel}
                  className="btn btn-success"
                  style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <FaFileExcel /> Export to Excel
                </button>
              </div>
              
              <div style={{ overflowX: "auto" }}>
                <table className="table table-hover" style={{ color: "#333", minWidth: "1000px" }}>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Client</th>
                      <th>Phone</th>
                      <th>Time</th>
                      <th>Location</th>
                      <th>Media</th>
                      <th>Police Station</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {panicAlerts.length > 0 ? (
                      panicAlerts.map((alert, index) => {
                        const mediaCount = (alert.photos?.slice(0, 3).length || 0) + (alert.videoUrl || alert.videoBase64 ? 1 : 0);
                        const hasVideo = !!(alert.videoUrl || alert.videoBase64);
                        const photoCount = Math.min(alert.photos?.length || 0, 3);
                        
                        return (
                          <tr key={alert._id}>
                            <td>{index + 1}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <img
                                  src={getProfileImage(alert.userId, '')}
                                  style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '50%',
                                    objectFit: 'cover',
                                    border: '2px solid #c59309ff'
                                  }}
                                  alt={alert.userName}
                                  onError={(e) => {
                                    e.currentTarget.src = `https://picsum.photos/seed/${alert.userId}-${Date.now()}/40/40`;
                                  }}
                                />
                                <div>
                                  <strong>{alert.userName}</strong>
                                  <br />
                                  <small style={{ color: '#666' }}>{alert.userEmail}</small>
                                </div>
                              </div>
                            </td>
                            <td>{alert.userPhone}</td>
                            <td style={{ color: '#555' }}>{new Date(alert.timestamp).toLocaleString()}</td>
                            <td>
                              <div style={{ maxWidth: "150px", color: '#555' }}>
                                <strong>{alert.location?.placeName || alert.location?.address?.split(',')[0] || "Unknown"}</strong>
                                <br />
                                <small style={{ color: '#999' }}>
                                  {alert.location?.address || "No address provided"}
                                </small>
                              </div>
                            </td>
                            <td>
                              {mediaCount > 0 ? (
                                <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                                  <button 
                                    className="btn btn-sm btn-info"
                                    onClick={() => viewMediaFiles(alert)}
                                    style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                                  >
                                    <FaImages /> View ({mediaCount})
                                  </button>
                                  <button 
                                    className="btn btn-sm btn-success"
                                    onClick={() => downloadAllMedia(alert)}
                                    disabled={mediaCount === 0}
                                    style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                                  >
                                    <FaDownload /> Download
                                  </button>
                                  {hasVideo && (
                                    <span style={{ color: '#FF4444', cursor: 'pointer' }} title="Contains video">
                                      <FaVideo />
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span style={{ color: '#999' }}>No media</span>
                              )}
                            </td>
                            <td>
                              {alert.policeStationSelected ? (
                                <div style={{ maxWidth: "120px" }}>
                                  <span style={{ 
                                    color: "#4CAF50", 
                                    fontWeight: "bold",
                                    fontSize: "0.85rem"
                                  }}>
                                    ✓ Assigned
                                  </span>
                                  <br />
                                  <small style={{ color: "#666" }}>
                                    {alert.policeStationSelected.name}
                                  </small>
                                </div>
                              ) : (
                                <span style={{ color: "#FF9800" }}>Pending</span>
                              )}
                            </td>
                            <td>
                              <span className="badge" style={{ 
                                backgroundColor: alert.status === "resolved" ? "#4CAF50" : 
                                              alert.status === "pending" ? "#FF9800" : "#FF4444",
                                padding: "5px 10px",
                                borderRadius: "10px",
                                color: 'white',
                                fontWeight: 'bold'
                              }}>
                                {alert.status || "active"}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                                <button 
                                  className="btn btn-sm btn-info"
                                  onClick={() => viewAlertDetails(alert)}
                                  style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                                >
                                  <FaEye /> Details
                                </button>
                                <button 
                                  className="btn btn-sm btn-primary"
                                  onClick={() => openMapDirections(alert)}
                                  disabled={mapLoading}
                                  style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                                >
                                  {mapLoading ? (
                                    <>
                                      <div className="spinner-border spinner-border-sm" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                      </div>
                                      Loading...
                                    </>
                                  ) : (
                                    <>
                                      <FaDirections /> Navigate
                                    </>
                                  )}
                                </button>
                                {alert.status === 'active' && (
                                  <button 
                                    className="btn btn-sm btn-success"
                                    onClick={() => resolveAlert(alert)}
                                    disabled={resolvingAlert === alert._id}
                                    style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                                  >
                                    {resolvingAlert === alert._id ? (
                                      <>
                                        <div className="spinner-border spinner-border-sm" role="status">
                                          <span className="visually-hidden">Resolving...</span>
                                        </div>
                                        Resolving...
                                      </>
                                    ) : (
                                      <>
                                        <FaCheckCircle /> Resolve
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={9} style={{ textAlign: "center", color: '#666' }}>
                          {loading ? "Loading emergency alerts..." : "No panic alerts found"}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Additional Analytics */}
            <div className="row mt-4" style={{ margin: "0" }}>
              <div className="col-lg-4 col-md-6 mb-3">
                <div className="glass-card" style={{ padding: "20px", height: "100%", background: 'rgba(255,255,255,0.9)' }}>
                  <h5 style={{color:'#c59309ff', marginBottom: "15px", fontWeight: 'bold' }}>Live Crime Area Analysis</h5>
                  <div style={{ height: "250px" }}>
                    <Radar data={radarData} options={radarOptions} />
                  </div>
                </div>
              </div>
              <div className="col-lg-4 col-md-6 mb-3">
                <div className="glass-card" style={{ padding: "20px", height: "100%", background: 'rgba(255,255,255,0.9)' }}>
                  <h5 style={{color:'#c59309ff', marginBottom: "15px", fontWeight: 'bold' }}>Live Crime Statistics by Area</h5>
                  <div style={{ height: "250px" }}>
                    <Bar data={barData} options={barOptions} />
                  </div>
                </div>
              </div>
              <div className="col-lg-4 col-md-6 mb-3">
                <div className="glass-card" style={{ padding: "20px", height: "100%", background: 'rgba(255,255,255,0.9)' }}>
                  <h5 style={{color:'#c59309ff', marginBottom: "15px", fontWeight: 'bold' }}>Crime Level Distribution</h5>
                  <div style={{ height: "250px" }}>
                    <Doughnut data={doughnutData} options={doughnutOptions} />
                  </div>
                </div>
              </div>
            </div>

            {/* Crime Trend Graph */}
            <div className="glass-card mt-4" style={{ padding: "20px", background: 'rgba(255,255,255,0.9)' }}>
              <h5 style={{color:'#c59309ff', marginBottom: "15px", fontWeight: 'bold' }}>Monthly Crime Rate Trends</h5>
              <div style={{ height: "300px" }}>
                {crimeTrendData && <Line data={crimeTrendData} options={lineOptions} />}
              </div>
            </div>

            {/* Registered Users */}
            <div className="glass-card mt-4" style={{ padding: "20px", background: 'rgba(255,255,255,0.9)' }}>
              <h5 style={{color:'#c59309ff', marginBottom: "20px" }}>Registered Users ({users.length})</h5>
              <div style={{ overflowX: "auto" }}>
                <table className="table table-hover" style={{ color: "#333" }}>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>User</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Panic Count</th>
                      <th>Last Login</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.slice(0, 5).map((user, index) => (
                      <tr key={user._id}>
                        <td>{index + 1}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <img
                              src={getProfileImage(user._id, user.imgUrl)}
                              style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: '50%',
                                objectFit: 'cover',
                                border: '2px solid #c59309ff'
                              }}
                              alt={`${user.name} ${user.surname}`}
                              onError={(e) => {
                                e.currentTarget.src = `https://picsum.photos/seed/${user._id}-${Date.now()}/40/40`;
                              }}
                            />
                            <div>
                              <strong>{user.name} {user.surname}</strong>
                              <br />
                              <small style={{ color: '#666' }}>{user.address?.split(',')[0] || 'No address'}</small>
                            </div>
                          </div>
                        </td>
                        <td>{user.email}</td>
                        <td>{user.phone}</td>
                        <td>
                          <span style={{ 
                            fontWeight: 'bold', 
                            color: user.panicPressCount > 0 ? '#FF4444' : '#4CAF50',
                            padding: '3px 8px',
                            borderRadius: '10px',
                            background: user.panicPressCount > 0 ? 'rgba(255, 68, 68, 0.1)' : 'rgba(76, 175, 80, 0.1)'
                          }}>
                            {user.panicPressCount || 0}
                          </span>
                        </td>
                        <td>{new Date(user.lastLogin).toLocaleDateString()}</td>
                        <td>
                          <span className="badge" style={{
                            backgroundColor: user.panicPressCount > 5 ? '#FF4444' : 
                                          user.panicPressCount > 0 ? '#FF9800' : '#4CAF50',
                            padding: "5px 10px",
                            borderRadius: "10px",
                            fontSize: "0.8rem",
                            color: 'white',
                            fontWeight: 'bold'
                          }}>
                            {user.panicPressCount > 5 ? 'High Risk' : 
                            user.panicPressCount > 0 ? 'Medium Risk' : 'Low Risk'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}