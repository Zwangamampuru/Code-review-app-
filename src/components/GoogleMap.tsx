/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

interface Coordinates {
  lat: number;
  lng: number;
}

interface EmergencyPlace {
  name: string;
  address: string;
  phone: string;
  location: Coordinates;
  photoUrl?: string;
  distance?: string;
  eta?: string;
  place_id?: string;
}

interface UserProfile {
  name: string;
  email: string;
  profileImage?: string;
}

const GOOGLE_MAPS_API_KEY = "AIzaSyBG3jd3tKqIIVAvxDxL0e0-fBsfxhhrO6w";
const BACKEND_URL = "http://localhost:5000/api/emergency/navigation";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const glassCard: React.CSSProperties = {
  backdropFilter: "blur(14px)",
  background: "rgba(255,255,255,0.25)",
  borderRadius: "16px",
  padding: "16px",
  boxShadow: "0 8px 32px rgba(0,0,0,0.25)",
  color: "#000",
  width: "300px",
  zIndex: 10,
};

const navigationBar: React.CSSProperties = {
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  height: "80px",
  background: "rgba(255, 255, 255, 0.95)",
  backdropFilter: "blur(10px)",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "0 24px",
  zIndex: 1000,
  boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
  borderBottom: "1px solid rgba(255,255,255,0.2)",
};

const navButton: React.CSSProperties = {
  padding: "8px 16px",
  borderRadius: "20px",
  border: "1px solid rgba(0,0,0,0.1)",
  background: "rgba(255,255,255,0.7)",
  cursor: "pointer",
  transition: "all 0.2s",
  fontSize: "14px",
  fontWeight: 500,
  minWidth: "80px",
  textAlign: "center",
};

const navButtonHover = {
  background: "rgba(255,255,255,0.9)",
  boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
  transform: "translateY(-1px)",
};

const bottomDialog: React.CSSProperties = {
  width: "40%",
  maxHeight: "400px",
  overflowY: "auto",
  background: "rgba(255,255,255,0.95)",
  backdropFilter: "blur(12px)",
  borderRadius: "16px",
  padding: "16px",
  boxShadow: "0 4px 20px rgba(0,0,0,0.25)",
  marginBottom: "20px",
  display: "flex",
  flexDirection: "column",
};

const centerPanel: React.CSSProperties = {
  width: "300px",
  background: "rgba(255,255,255,0.9)",
  backdropFilter: "blur(15px)",
  borderRadius: "20px",
  padding: "20px",
  boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
  zIndex: 50,
  display: "flex",
  flexDirection: "column",
  gap: "16px",
  border: "1px solid rgba(255,255,255,0.3)",
  margin: "20px auto",
};

const scrollableContent: React.CSSProperties = {
  flex: 1,
  overflowY: "auto",
  paddingRight: "8px",
  marginTop: "12px",
};

const scrollbarStyle = {
  "&::-webkit-scrollbar": {
    width: "6px",
  },
  "&::-webkit-scrollbar-track": {
    background: "rgba(0,0,0,0.05)",
    borderRadius: "4px",
  },
  "&::-webkit-scrollbar-thumb": {
    background: "rgba(0,0,0,0.2)",
    borderRadius: "4px",
  },
  "&::-webkit-scrollbar-thumb:hover": {
    background: "rgba(0,0,0,0.3)",
  },
};

const EmergencyMapDashboard: React.FC = () => {
  const navigate = useNavigate();
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<any>(null);
  const directionsRenderer = useRef<any>(null);
  const hospitalScrollRef = useRef<HTMLDivElement>(null);
  const policeScrollRef = useRef<HTMLDivElement>(null);

  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [hospitals, setHospitals] = useState<EmergencyPlace[]>([]);
  const [polices, setPolices] = useState<EmergencyPlace[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<EmergencyPlace | null>(null);
  const [showPlaceDialog, setShowPlaceDialog] = useState(false);
  const [mapType, setMapType] = useState<"roadmap" | "satellite">("roadmap");
  const [error, setError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [hoveredButton, setHoveredButton] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: "Guest User",
    email: "guest@example.com",
    profileImage: ""
  });

  // Function to get profile image with fallback to Lorem Picsum
  const getProfileImage = () => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const userData = JSON.parse(storedUser);
        if (userData.profileImage && userData.profileImage.trim() !== '') {
          return userData.profileImage;
        }
      } catch (error) {
        console.error("Error parsing user data:", error);
      }
    }
    // Return Lorem Picsum random image
    return `https://picsum.photos/seed/${Math.random().toString(36).substring(7)}/60/60`;
  };

  // Function to get user initials for avatar
  const getUserInitials = (name: string) => {
    if (!name) return "GU";
    const names = name.split(' ');
    if (names.length >= 2) {
      return `${names[0].charAt(0)}${names[1].charAt(0)}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Load user profile on component mount
  useEffect(() => {
    const loadUserProfile = () => {
      try {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const userData = JSON.parse(storedUser);
          setUserProfile({
            name: userData.name || "Guest User",
            email: userData.email || "guest@example.com",
            profileImage: userData.profileImage || ""
          });
        }
      } catch (error) {
        console.error("Error loading user profile:", error);
      }
    };

    loadUserProfile();
  }, []);

  /* ---------------- LOAD GOOGLE MAPS ---------------- */
  const loadGoogleMaps = (): Promise<void> =>
    new Promise((resolve) => {
      if ((window as any).google?.maps) return resolve();
      const script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places`;
      script.async = true;
      script.onload = () => resolve();
      document.head.appendChild(script);
    });

  /* ---------------- INIT MAP ---------------- */
  const initMap = async () => {
    await loadGoogleMaps();
    if (!navigator.geolocation) return setError("Geolocation not supported");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: Coordinates = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);

        const map = new (window as any).google.maps.Map(mapRef.current, {
          center: coords,
          zoom: 14,
          mapTypeId: mapType,
          disableDefaultUI: true,
          zoomControl: true,
        });
        mapInstance.current = map;

        new (window as any).google.maps.Marker({
          map,
          position: coords,
          title: "You are here",
          icon: "https://maps.google.com/mapfiles/ms/icons/red-dot.png",
        });

        findNearest(map, coords, "hospital", setHospitals);
        findNearest(map, coords, "police", setPolices);
      },
      () => setError("Location access denied")
    );
  };

  /* ---------------- FIND NEAREST PLACES ---------------- */
  const findNearest = (
    map: any,
    center: Coordinates,
    type: "hospital" | "police",
    setState: React.Dispatch<React.SetStateAction<EmergencyPlace[]>>
  ) => {
    const service = new (window as any).google.maps.places.PlacesService(map);

    service.nearbySearch(
      { location: center, radius: 5000, type },
      (results: any, status: string) => {
        if (status === (window as any).google.maps.places.PlacesServiceStatus.OK) {
          const places: EmergencyPlace[] = results.slice(0, 10).map((place: any) => ({
            name: place.name,
            address: place.vicinity,
            phone: place.formatted_phone_number || "Not available",
            location: {
              lat: place.geometry.location.lat(),
              lng: place.geometry.location.lng(),
            },
            photoUrl: place.photos ? place.photos[0].getUrl({ maxWidth: 300 }) : undefined,
            place_id: place.place_id,
          }));
          setState(places);
        }
      }
    );
  };

  /* ---------------- NAVIGATE ---------------- */
  const navigateToPlace = async (place: EmergencyPlace) => {
    if (!mapInstance.current || !userLocation) return;

    const directionsService = new (window as any).google.maps.DirectionsService();
    if (directionsRenderer.current) directionsRenderer.current.setMap(null);
    directionsRenderer.current = new (window as any).google.maps.DirectionsRenderer();
    directionsRenderer.current.setMap(mapInstance.current);

    const result = await directionsService.route({
      origin: userLocation,
      destination: place.location,
      travelMode: (window as any).google.maps.TravelMode.DRIVING,
    });

    directionsRenderer.current.setDirections(result);

    const leg = result.routes[0].legs[0];
    const updatedPlace: EmergencyPlace = {
      ...place,
      distance: leg.distance?.text,
      eta: leg.duration?.text,
    };
    setSelectedPlace(updatedPlace);
    setShowPlaceDialog(true);

    // Voice navigation
    const speech = new SpeechSynthesisUtterance(
      `Navigating to ${updatedPlace.name}. Distance ${updatedPlace.distance}, estimated time ${updatedPlace.eta}`
    );
    speechSynthesis.speak(speech);

    // Send to backend
    try {
      await fetch(BACKEND_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userLocation,
          destination: updatedPlace,
          distance: updatedPlace.distance,
          eta: updatedPlace.eta,
        }),
      });
    } catch (err) {
      console.error("Failed to send navigation data:", err);
    }
  };

  /* ---------------- START GOOGLE MAPS NAVIGATION ---------------- */
  const startGoogleMapsNavigation = () => {
    if (!selectedPlace || !userLocation) return;
    
    const destination = `${selectedPlace.location.lat},${selectedPlace.location.lng}`;
    const origin = `${userLocation.lat},${userLocation.lng}`;
    
    // Open Google Maps with navigation
    const url = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`;
    window.open(url, '_blank');
    
    // Close dialog
    setShowPlaceDialog(false);
  };

  /* ---------------- CANCEL NAVIGATION ---------------- */
  const cancelNavigation = () => {
    if (directionsRenderer.current) directionsRenderer.current.setMap(null);
    setSelectedPlace(null);
    setShowPlaceDialog(false);
  };

  /* ---------------- NAVIGATION HANDLERS ---------------- */
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("mongoToken");
    localStorage.removeItem("mongoUser");
    sessionStorage.clear();
    navigate("/login");
  };

  const handleNavigateTo = (path: string) => {
    navigate(path);
  };

  /* ---------------- TOGGLE EXPAND ---------------- */
  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  useEffect(() => {
    initMap();
  }, [mapType]);

  return (
    <div style={{ 
      minHeight: "100vh", 
      position: "relative",
      background: "#f5f5f5",
      paddingTop: "80px" // Space for fixed navbar
    }}>
      {/* Navigation Bar - Fixed at top */}
      <div style={navigationBar}>
        {/* Left Section - Profile */}
        <div style={{ 
          display: "flex", 
          alignItems: "center", 
          gap: "16px",
          flex: 1
        }}>
          {/* Profile Image */}
          <div style={{ position: "relative" }}>
            <img
              src={getProfileImage()}
              alt="Profile"
              onError={(e) => {
                // Fallback to avatar with initials
                e.currentTarget.style.display = 'none';
                const parent = e.currentTarget.parentElement;
                if (parent) {
                  const initials = document.createElement('div');
                  initials.textContent = getUserInitials(userProfile.name);
                  initials.style.cssText = `
                    width: 60px;
                    height: 60px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: bold;
                    font-size: 20px;
                    border: 3px solid rgba(255,255,255,0.8);
                    boxShadow: 0 4px 12px rgba(0,0,0,0.15);
                  `;
                  parent.appendChild(initials);
                }
              }}
              style={{
                width: "60px",
                height: "60px",
                borderRadius: "50%",
                objectFit: "cover",
                border: "3px solid rgba(255,255,255,0.8)",
                boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                cursor: "pointer",
                transition: "all 0.3s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "scale(1.05)";
                e.currentTarget.style.boxShadow = "0 6px 20px rgba(0,0,0,0.2)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "scale(1)";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
              }}
              onClick={() => handleNavigateTo("/dashboard")}
            />
          </div>
          
          {/* Profile Info */}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ 
              fontSize: "16px", 
              fontWeight: "bold", 
              color: "#333",
              display: "flex",
              alignItems: "center",
              gap: "6px"
            }}>
              <span>👋</span>
              <span style={{ 
                maxWidth: "180px",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap"
              }}>
                {userProfile.name}
              </span>
            </div>
            <div style={{ 
              fontSize: "12px", 
              color: "#666",
              maxWidth: "200px",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap"
            }}>
              {userProfile.email}
            </div>
          </div>
          
          {/* Emergency Map Title */}
          <div style={{ 
            fontSize: "20px", 
            fontWeight: "bold", 
            color: "#333",
            marginLeft: "20px",
            display: "flex",
            alignItems: "center",
            gap: "10px"
          }}>
            <div style={{
              background: "linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%)",
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "20px",
              color: "white"
            }}>
              🚨
            </div>
            <div>
              <div style={{ fontSize: "16px", color: "#666" }}>Emergency</div>
              <div>Navigation Map</div>
            </div>
          </div>
        </div>
        
        {/* Right Section - Navigation Buttons */}
        <div style={{ 
          display: "flex", 
          gap: "12px",
          alignItems: "center"
        }}>
          <button
            onClick={() => handleNavigateTo("/dashboard")}
            onMouseEnter={() => setHoveredButton("home")}
            onMouseLeave={() => setHoveredButton(null)}
            style={{
              ...navButton,
              background: hoveredButton === "home" ? "#007bff" : "rgba(255,255,255,0.7)",
              color: hoveredButton === "home" ? "white" : "#333",
              ...(hoveredButton === "home" ? navButtonHover : {}),
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "10px 16px",
            }}
          >
            <span>🏠</span>
            <span>Dashboard</span>
          </button>
          
          <button
            onClick={handleLogout}
            onMouseEnter={() => setHoveredButton("logout")}
            onMouseLeave={() => setHoveredButton(null)}
            style={{
              ...navButton,
              background: hoveredButton === "logout" ? "#dc3545" : "rgba(255,255,255,0.7)",
              color: hoveredButton === "logout" ? "white" : "#333",
              ...(hoveredButton === "logout" ? navButtonHover : {}),
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "10px 16px",
            }}
          >
            <span>🚪</span>
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Place Selection Dialog */}
      {showPlaceDialog && selectedPlace && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          backgroundColor: "rgba(0,0,0,0.7)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 2000
        }}>
          <div style={{
            backgroundColor: "white",
            borderRadius: "16px",
            padding: "30px",
            maxWidth: "500px",
            width: "90%",
            textAlign: "center",
            boxShadow: "0 20px 60px rgba(0,0,0,0.3)"
          }}>
            <h2 style={{ 
              color: "#dc3545", 
              marginBottom: "20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "10px"
            }}>
              <span>📍</span>
              <span>Navigation Options</span>
            </h2>
            
            <div style={{ textAlign: "left", marginBottom: "25px" }}>
              <h3 style={{ color: "#333", marginBottom: "10px" }}>{selectedPlace.name}</h3>
              <p style={{ color: "#666", marginBottom: "8px" }}>{selectedPlace.address}</p>
              <p style={{ color: "#666", marginBottom: "8px" }}>📞 {selectedPlace.phone}</p>
              {selectedPlace.distance && (
                <p style={{ color: "#28a745", marginBottom: "8px", fontWeight: "bold" }}>
                  📏 Distance: {selectedPlace.distance}
                </p>
              )}
              {selectedPlace.eta && (
                <p style={{ color: "#007bff", marginBottom: "8px", fontWeight: "bold" }}>
                  ⏱️ ETA: {selectedPlace.eta}
                </p>
              )}
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
              <button
                onClick={startGoogleMapsNavigation}
                style={{
                  padding: "15px 20px",
                  border: "none",
                  borderRadius: "12px",
                  backgroundColor: "#28a745",
                  color: "white",
                  fontWeight: "bold",
                  cursor: "pointer",
                  fontSize: "16px",
                  width: "100%",
                  transition: "all 0.3s",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "#218838";
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = "0 8px 20px rgba(40, 167, 69, 0.4)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "#28a745";
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <span>🗺️</span>
                <span>Start Navigation in Google Maps</span>
              </button>
              
              <button
                onClick={cancelNavigation}
                style={{
                  padding: "15px 20px",
                  border: "2px solid #dc3545",
                  borderRadius: "12px",
                  backgroundColor: "transparent",
                  color: "#dc3545",
                  fontWeight: "bold",
                  cursor: "pointer",
                  fontSize: "16px",
                  width: "100%",
                  transition: "all 0.3s",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "#dc3545";
                  e.currentTarget.style.color = "white";
                  e.currentTarget.style.transform = "translateY(-2px)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "transparent";
                  e.currentTarget.style.color = "#dc3545";
                  e.currentTarget.style.transform = "translateY(0)";
                }}
              >
                <span>✕</span>
                <span>Cancel Navigation</span>
              </button>
              
              <button
                onClick={() => {
                  setShowPlaceDialog(false);
                  navigate("/dashboard");
                }}
                style={{
                  padding: "15px 20px",
                  border: "2px solid #6c757d",
                  borderRadius: "12px",
                  backgroundColor: "transparent",
                  color: "#6c757d",
                  fontWeight: "bold",
                  cursor: "pointer",
                  fontSize: "16px",
                  width: "100%",
                  transition: "all 0.3s",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "#6c757d";
                  e.currentTarget.style.color = "white";
                  e.currentTarget.style.transform = "translateY(-2px)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "transparent";
                  e.currentTarget.style.color = "#6c757d";
                  e.currentTarget.style.transform = "translateY(0)";
                }}
              >
                <span>←</span>
                <span>Back to Dashboard</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div style={{ 
        maxWidth: "1400px", 
        margin: "0 auto", 
        padding: "20px",
        minHeight: "calc(100vh - 80px)"
      }}>
        {/* Error Message */}
        {error && (
          <div
            style={{
              background: "#ff5252",
              color: "#fff",
              padding: "12px 20px",
              borderRadius: "8px",
              marginBottom: "20px",
              textAlign: "center",
            }}
          >
            {error}
          </div>
        )}

        {/* Map Container */}
        <div style={{ 
          width: "100%", 
          height: "400px", 
          borderRadius: "16px",
          overflow: "hidden",
          marginBottom: "20px",
          boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
          position: "relative"
        }}>
          <div ref={mapRef} style={{ width: "100%", height: "100%" }} />
          
          {/* Map Type Switch */}
          <button
            onClick={() => setMapType(mapType === "roadmap" ? "satellite" : "roadmap")}
            style={{
              position: "absolute",
              top: "20px",
              right: "20px",
              zIndex: 20,
              padding: "8px 16px",
              borderRadius: "20px",
              background: "rgba(255,255,255,0.9)",
              border: "1px solid rgba(0,0,0,0.1)",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: 500,
              transition: "all 0.2s",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(255,255,255,1)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
              e.currentTarget.style.transform = "translateY(-1px)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(255,255,255,0.9)";
              e.currentTarget.style.boxShadow = "none";
              e.currentTarget.style.transform = "translateY(0)";
            }}
          >
            {mapType === "roadmap" ? "🛰️ Satellite" : "🛣️ Roadmap"}
          </button>
        </div>

        {/* Center Panel with Summary */}
        <div style={centerPanel}>
          <div style={{ textAlign: "center", marginBottom: "12px" }}>
            <h3 style={{ margin: "0 0 8px 0", color: "#333", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
              <span>📍</span>
              <span>Your Location</span>
            </h3>
            {userLocation && (
              <p style={{ margin: 0, fontSize: "12px", color: "#666" }}>
                Lat: {userLocation.lat.toFixed(4)}, Lng: {userLocation.lng.toFixed(4)}
              </p>
            )}
          </div>
          
          <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
            <div style={{
              background: "rgba(220, 53, 69, 0.1)",
              padding: "12px",
              borderRadius: "12px",
              flex: 1,
              textAlign: "center",
              border: "1px solid rgba(220, 53, 69, 0.2)",
              cursor: "pointer",
              transition: "all 0.3s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 6px 20px rgba(220, 53, 69, 0.2)";
              e.currentTarget.style.background = "rgba(220, 53, 69, 0.15)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "none";
              e.currentTarget.style.background = "rgba(220, 53, 69, 0.1)";
            }}
            onClick={() => {
              if (hospitals.length > 0) {
                hospitalScrollRef.current?.scrollIntoView({ behavior: 'smooth' });
              }
            }}
            >
              <div style={{ fontSize: "24px", color: "#dc3545" }}>🏥</div>
              <div style={{ fontSize: "18px", fontWeight: "bold", color: "#dc3545" }}>{hospitals.length}</div>
              <div style={{ fontSize: "12px", color: "#666" }}>Hospitals</div>
            </div>
            
            <div style={{
              background: "rgba(13, 110, 253, 0.1)",
              padding: "12px",
              borderRadius: "12px",
              flex: 1,
              textAlign: "center",
              border: "1px solid rgba(13, 110, 253, 0.2)",
              cursor: "pointer",
              transition: "all 0.3s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 6px 20px rgba(13, 110, 253, 0.2)";
              e.currentTarget.style.background = "rgba(13, 110, 253, 0.15)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "none";
              e.currentTarget.style.background = "rgba(13, 110, 253, 0.1)";
            }}
            onClick={() => {
              if (polices.length > 0) {
                policeScrollRef.current?.scrollIntoView({ behavior: 'smooth' });
              }
            }}
            >
              <div style={{ fontSize: "24px", color: "#0d6efd" }}>👮</div>
              <div style={{ fontSize: "18px", fontWeight: "bold", color: "#0d6efd" }}>{polices.length}</div>
              <div style={{ fontSize: "12px", color: "#666" }}>Police Stations</div>
            </div>
          </div>
          
          <button
            onClick={toggleExpand}
            style={{
              padding: "12px",
              borderRadius: "12px",
              background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
              color: "white",
              border: "none",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: "bold",
              transition: "all 0.3s",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 6px 20px rgba(102, 126, 234, 0.4)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "none";
            }}
          >
            {isExpanded ? (
              <>
                <span>▼</span>
                <span>Collapse Lists</span>
              </>
            ) : (
              <>
                <span>▲</span>
                <span>Expand Lists</span>
              </>
            )}
          </button>
        </div>

        {/* Emergency Places Lists */}
        <div style={{ 
          display: "flex", 
          gap: "20px", 
          marginTop: "20px",
          flexDirection: isExpanded ? "column" : "row",
          alignItems: isExpanded ? "stretch" : "flex-start"
        }}>
          {/* Hospitals */}
          <div
            style={{
              ...bottomDialog,
              width: isExpanded ? "100%" : "40%",
              maxHeight: isExpanded ? "600px" : "400px",
              transition: "all 0.3s ease",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h4 style={{ margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "20px" }}>🏥</span>
                <span>Nearby Hospitals ({hospitals.length})</span>
              </h4>
              <span style={{ fontSize: "12px", color: "#666", backgroundColor: "rgba(220, 53, 69, 0.1)", padding: "4px 8px", borderRadius: "12px" }}>
                Click for navigation
              </span>
            </div>
            <div
              ref={hospitalScrollRef}
              style={{
                ...scrollableContent,
                maxHeight: isExpanded ? "500px" : "300px",
                ...scrollbarStyle as any,
              }}
            >
              {hospitals.map((h, i) => (
                <div
                  key={h.place_id || i}
                  style={{
                    padding: "12px",
                    borderBottom: "1px solid rgba(0,0,0,0.1)",
                    cursor: "pointer",
                    display: "flex",
                    gap: "12px",
                    alignItems: "center",
                    transition: "all 0.2s",
                    borderRadius: "8px",
                    marginBottom: "8px",
                    background: "rgba(255,255,255,0.7)",
                  }}
                  onClick={() => navigateToPlace(h)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "rgba(220, 53, 69, 0.1)";
                    e.currentTarget.style.transform = "translateX(4px)";
                    e.currentTarget.style.boxShadow = "0 4px 12px rgba(220, 53, 69, 0.1)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "rgba(255,255,255,0.7)";
                    e.currentTarget.style.transform = "translateX(0)";
                    e.currentTarget.style.boxShadow = "none";
                  }}
                >
                  {h.photoUrl ? (
                    <img
                      src={h.photoUrl}
                      alt={h.name}
                      style={{
                        width: "70px",
                        height: "70px",
                        borderRadius: "8px",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    <div style={{
                      width: "70px",
                      height: "70px",
                      borderRadius: "8px",
                      background: "linear-gradient(135deg, rgba(220, 53, 69, 0.2) 0%, rgba(220, 53, 69, 0.1) 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "24px",
                      color: "#dc3545",
                    }}>
                      🏥
                    </div>
                  )}
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontWeight: "bold", fontSize: "14px", color: "#333" }}>{h.name}</p>
                    <p style={{ margin: "4px 0", fontSize: "12px", color: "#666" }}>{h.address}</p>
                    <p style={{ margin: 0, fontSize: "12px", color: "#dc3545", display: "flex", alignItems: "center", gap: "4px" }}>
                      <span>📞</span>
                      <span>{h.phone}</span>
                    </p>
                  </div>
                  <div style={{ fontSize: "20px", color: "#dc3545", opacity: 0.7 }}>
                    →
                  </div>
                </div>
              ))}
              {hospitals.length === 0 && (
                <div style={{ textAlign: "center", padding: "40px", color: "#666" }}>
                  <div style={{ fontSize: "48px", marginBottom: "16px", opacity: 0.3 }}>🏥</div>
                  <div>No hospitals found nearby</div>
                  <div style={{ fontSize: "12px", marginTop: "8px" }}>Try expanding your search radius</div>
                </div>
              )}
            </div>
          </div>

          {/* Police Stations */}
          <div
            style={{
              ...bottomDialog,
              width: isExpanded ? "100%" : "40%",
              maxHeight: isExpanded ? "600px" : "400px",
              marginLeft: isExpanded ? "0" : "auto",
              transition: "all 0.3s ease",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h4 style={{ margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "20px" }}>👮</span>
                <span>Nearby Police Stations ({polices.length})</span>
              </h4>
              <span style={{ fontSize: "12px", color: "#666", backgroundColor: "rgba(13, 110, 253, 0.1)", padding: "4px 8px", borderRadius: "12px" }}>
                Click for navigation
              </span>
            </div>
            <div
              ref={policeScrollRef}
              style={{
                ...scrollableContent,
                maxHeight: isExpanded ? "500px" : "300px",
                ...scrollbarStyle as any,
              }}
            >
              {polices.map((p, i) => (
                <div
                  key={p.place_id || i}
                  style={{
                    padding: "12px",
                    borderBottom: "1px solid rgba(0,0,0,0.1)",
                    cursor: "pointer",
                    display: "flex",
                    gap: "12px",
                    alignItems: "center",
                    transition: "all 0.2s",
                    borderRadius: "8px",
                    marginBottom: "8px",
                    background: "rgba(255,255,255,0.7)",
                  }}
                  onClick={() => navigateToPlace(p)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "rgba(13, 110, 253, 0.1)";
                    e.currentTarget.style.transform = "translateX(-4px)";
                    e.currentTarget.style.boxShadow = "0 4px 12px rgba(13, 110, 253, 0.1)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "rgba(255,255,255,0.7)";
                    e.currentTarget.style.transform = "translateX(0)";
                    e.currentTarget.style.boxShadow = "none";
                  }}
                >
                  <div style={{ fontSize: "20px", color: "#0d6efd", opacity: 0.7 }}>
                    ←
                  </div>
                  {p.photoUrl ? (
                    <img
                      src={p.photoUrl}
                      alt={p.name}
                      style={{
                        width: "70px",
                        height: "70px",
                        borderRadius: "8px",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    <div style={{
                      width: "70px",
                      height: "70px",
                      borderRadius: "8px",
                      background: "linear-gradient(135deg, rgba(13, 110, 253, 0.2) 0%, rgba(13, 110, 253, 0.1) 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "24px",
                      color: "#0d6efd",
                    }}>
                      👮
                    </div>
                  )}
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontWeight: "bold", fontSize: "14px", color: "#333" }}>{p.name}</p>
                    <p style={{ margin: "4px 0", fontSize: "12px", color: "#666" }}>{p.address}</p>
                    <p style={{ margin: 0, fontSize: "12px", color: "#0d6efd", display: "flex", alignItems: "center", gap: "4px" }}>
                      <span>📞</span>
                      <span>{p.phone}</span>
                    </p>
                  </div>
                </div>
              ))}
              {polices.length === 0 && (
                <div style={{ textAlign: "center", padding: "40px", color: "#666" }}>
                  <div style={{ fontSize: "48px", marginBottom: "16px", opacity: 0.3 }}>👮</div>
                  <div>No police stations found nearby</div>
                  <div style={{ fontSize: "12px", marginTop: "8px" }}>Try expanding your search radius</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Spacing */}
        <div style={{ height: "50px" }}></div>
      </div>
    </div>
  );
};

export default EmergencyMapDashboard;