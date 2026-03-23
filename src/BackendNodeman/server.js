const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const http = require('http');
const WebSocket = require('ws');
const app = express();

// Middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// CORS
app.use(cors({
    origin: ["http://localhost:3000", "http://localhost:5173", "http://localhost:5174", "http://localhost:5175"],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
}));

console.log("✅ CORS enabled");

// Import models
const ClientAdminModel = require("./models/model");
const AdminModel = require('./models/adminModel');
const PanicAlertModel = require("./models/PanicModel");
const NavigationLog = require("./models/mapmodels");

// MongoDB Connection
const mongoURI = `mongodb+srv://mine:minewert012@communityservesdb.nxqlf7h.mongodb.net/CommunityServices?retryWrites=true&w=majority`;

console.log("🚀 Starting Backend...");

mongoose.connect(mongoURI)
    .then(() => {
        console.log("✅ MongoDB Connected!");
        
        // Create HTTP server
        const server = http.createServer(app);
        
        // Create WebSocket server on same server
        const wss = new WebSocket.Server({ server });
        
        const rooms = new Map();
        
        wss.on('connection', (ws, req) => {
            console.log('✅ New WebSocket connection');
            
            ws.on('message', (message) => {
                try {
                    const data = JSON.parse(message);
                    
                    switch (data.type) {
                        case 'join':
                            if (!rooms.has(data.roomId)) {
                                rooms.set(data.roomId, new Set());
                            }
                            rooms.get(data.roomId).add({
                                ws: ws,
                                userId: data.userId,
                                userName: data.userName
                            });
                            
                            console.log(`👤 User ${data.userName} joined room ${data.roomId}`);
                            
                            rooms.get(data.roomId).forEach(client => {
                                if (client.ws !== ws && client.ws.readyState === WebSocket.OPEN) {
                                    client.ws.send(JSON.stringify({
                                        type: 'user-joined',
                                        userId: data.userId,
                                        userName: data.userName,
                                        roomId: data.roomId
                                    }));
                                }
                            });
                            break;
                            
                        case 'offer':
                        case 'answer':
                        case 'ice-candidate':
                            rooms.get(data.roomId)?.forEach(client => {
                                if (client.userId === data.targetUserId && 
                                    client.ws.readyState === WebSocket.OPEN) {
                                    client.ws.send(JSON.stringify({
                                        ...data,
                                        senderId: data.userId
                                    }));
                                }
                            });
                            break;
                            
                        case 'chat-message':
                            rooms.get(data.roomId)?.forEach(client => {
                                if (client.ws.readyState === WebSocket.OPEN) {
                                    client.ws.send(JSON.stringify({
                                        type: 'chat-message',
                                        message: data.message,
                                        senderId: data.userId,
                                        senderName: data.userName,
                                        timestamp: new Date().toISOString()
                                    }));
                                }
                            });
                            break;
                            
                        case 'leave':
                            rooms.get(data.roomId)?.forEach(client => {
                                if (client.userId === data.userId) {
                                    rooms.get(data.roomId)?.delete(client);
                                }
                            });
                            
                            rooms.get(data.roomId)?.forEach(client => {
                                if (client.ws.readyState === WebSocket.OPEN) {
                                    client.ws.send(JSON.stringify({
                                        type: 'user-left',
                                        userId: data.userId
                                    }));
                                }
                            });
                            
                            console.log(`👋 User ${data.userId} left room ${data.roomId}`);
                            break;
                    }
                } catch (error) {
                    console.error('WebSocket message error:', error);
                }
            });
            
            ws.on('close', () => {
                rooms.forEach((clients, roomId) => {
                    clients.forEach(client => {
                        if (client.ws === ws) {
                            clients.delete(client);
                            console.log(`🧹 Cleaned up connection for ${client.userId}`);
                            
                            clients.forEach(otherClient => {
                                if (otherClient.ws.readyState === WebSocket.OPEN) {
                                    otherClient.ws.send(JSON.stringify({
                                        type: 'user-left',
                                        userId: client.userId
                                    }));
                                }
                            });
                        }
                    });
                    
                    if (clients.size === 0) {
                        rooms.delete(roomId);
                    }
                });
            });
        });
        
        // Use port 5001 instead of 5000
        const PORT = 5000;
        server.listen(PORT, () => {
            console.log(`🎯 Backend running: http://localhost:${PORT}`);
            console.log("📝 Ready for registrations!");
        });
    })
    .catch(err => {
        console.error("❌ MongoDB Connection Failed:", err.message);
        process.exit(1);
    });

// ========== REGISTRATION ENDPOINT ==========
app.post('/register', async (req, res) => {
    try {
        console.log("📥 Registration for:", req.body.email);
        
        const existingUser = await ClientAdminModel.findOne({ email: req.body.email });
        if (existingUser) {
            console.log("❌ Email already exists");
            return res.status(400).json({
                success: false,
                error: "Email already registered"
            });
        }

        const clientData = {
            name: req.body.name,
            surname: req.body.surname,
            email: req.body.email,
            address: req.body.address || "",
            phone: req.body.phone || "",
            password: req.body.password,
            imgUrl: req.body.imgUrl || "",
            firebaseUid: req.body.firebaseUid || ""
        };

        console.log("💾 Saving user...");
        
        const newClient = await ClientAdminModel.create(clientData);
        
        console.log("✅ User saved:", newClient._id);
        
        const userResponse = newClient.toObject();
        delete userResponse.password;
        
        console.log("✅ Registration successful");
        
        res.status(201).json({
            success: true,
            message: "Registration successful",
            client: userResponse
        });
        
    } catch (error) {
        console.error("❌ Registration error:", error.message);
        res.status(500).json({
            success: false,
            error: "Registration failed",
            details: error.message
        });
    }
});

// ========== LOGIN ENDPOINT ==========
app.post('/login', async (req, res) => {
    try {
        console.log("🔐 Login attempt:", req.body.email);
        
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                error: "Email and password required"
            });
        }
        
        const client = await ClientAdminModel.findOne({ email });
        if (!client) {
            return res.status(401).json({ 
                success: false,
                error: 'Invalid email or password' 
            });
        }
        
        if (client.password !== password) {
            return res.status(401).json({ 
                success: false,
                error: 'Invalid email or password' 
            });
        }
        
        // Update login count and last login
        client.loginCount = (client.loginCount || 0) + 1;
        client.lastLogin = new Date();
        await client.save();
        
        const userResponse = client.toObject();
        delete userResponse.password;
        
        console.log("✅ Login successful");
        
        res.json({
            success: true,
            message: "Login successful",
            client: userResponse
        });
        
    } catch (error) {
        console.error("❌ Login error:", error.message);
        res.status(500).json({ 
            success: false,
            error: 'Login failed',
            details: error.message
        });
    }
});

// ========== GET USER BY EMAIL ==========
app.get('/api/user/by-email/:email', async (req, res) => {
    try {
        const user = await ClientAdminModel.findOne({ email: req.params.email })
            .select('-password -__v');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                error: "User not found"
            });
        }
        
        res.json({
            success: true,
            user: user
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: "Failed to fetch user"
        });
    }
});

// ========== GET USER PROFILE ==========
app.get('/api/user/profile/:userId', async (req, res) => {
    try {
        const userId = req.params.userId;
        
        const user = await ClientAdminModel.findById(userId).select('-password -__v');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                error: "User not found"
            });
        }
        
        // Get panic history
        const panicHistory = await PanicAlertModel.find({ userId: userId })
            .sort({ timestamp: -1 })
            .limit(10);
        
        res.json({
            success: true,
            user: {
                ...user.toObject(),
                panicHistory: panicHistory,
                panicPressCount: panicHistory.length
            }
        });
        
    } catch (error) {
        console.error("User profile error:", error);
        res.status(500).json({
            success: false,
            error: "Failed to fetch user profile"
        });
    }
});

// ========== PANIC ALERT ENDPOINT ==========
app.post('/api/panic-alert', async (req, res) => {
    try {
        const { 
            userId, 
            location, 
            photos = [], 
            emergencyType,
            userDetails 
        } = req.body;

        const user = await ClientAdminModel.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: "User not found"
            });
        }

        // Function to extract area name from address
        const extractAreaName = (address) => {
            if (!address) return "Unknown Area";
            
            // Try to extract neighborhood/city from address
            const parts = address.split(',');
            if (parts.length >= 2) {
                return parts[parts.length - 2].trim(); // Usually the city/neighborhood
            }
            return address.split(' ')[0] || "Unknown Area";
        };

        // Function to extract city from address
        const extractCity = (address) => {
            if (!address) return "Unknown City";
            
            const parts = address.split(',');
            if (parts.length >= 2) {
                return parts[parts.length - 1].trim(); // Usually the city
            }
            return "Unknown City";
        };

        // Create panic alert WITH AREA DATA
        const panicAlert = new PanicAlertModel({
            userId: user._id,
            userName: `${user.name} ${user.surname}`,
            userEmail: user.email,
            userPhone: user.phone,
            userAddress: user.address,
            location: {
                type: 'Point',
                coordinates: [location.lng || 0, location.lat || 0],
                address: location.address || "Unknown",
                lat: location.lat,
                lng: location.lng,
                areaName: extractAreaName(location.address || user.address),
                city: extractCity(location.address || user.address)
            },
            photos: photos,
            photosCount: photos.length,
            emergencyType: emergencyType || 'panic_button',
            status: 'active'
        });

        await panicAlert.save();

        // Update user stats
        user.panicPressCount = (user.panicPressCount || 0) + 1;
        user.lastPanicAlert = new Date();
        await user.save();

        res.json({
            success: true,
            message: "Emergency alert saved successfully",
            alertId: panicAlert._id,
            area: panicAlert.location.areaName
        });

    } catch (error) {
        console.error("❌ Panic alert error:", error);
        res.status(500).json({
            success: false,
            error: "Failed to save emergency alert"
        });
    }
});
// ========== GET ALL PANIC ALERTS FOR ADMIN ==========
app.get('/api/admin/panic-alerts', async (req, res) => {
    try {
        const alerts = await PanicAlertModel.find({})
            .sort({ timestamp: -1 })
            .populate('userId', 'name surname email phone address panicPressCount');
        
        res.json({
            success: true,
            count: alerts.length,
            alerts: alerts
        });
    } catch (error) {
        console.error("Error fetching panic alerts:", error);
        res.status(500).json({
            success: false,
            error: "Failed to fetch panic alerts"
        });
    }
});

// ========== GET ALL USERS WITH PANIC DATA ==========
app.get('/api/admin/users-with-panic', async (req, res) => {
    try {
        const users = await ClientAdminModel.find({}, '-password -__v')
            .sort({ panicPressCount: -1, createdAt: -1 });
        
        const usersWithPanicData = users.map(user => ({
            ...user.toObject(),
            hasPressedPanic: (user.panicPressCount || 0) > 0,
            lastPanicTime: user.lastPanicAlert
        }));
        
        res.json({
            success: true,
            count: usersWithPanicData.length,
            users: usersWithPanicData
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: "Failed to fetch users with panic data"
        });
    }
});

// ========== GET ALL USERS ==========
app.get('/api/admin/users', async (req, res) => {
    try {
        const users = await ClientAdminModel.find({}, '-password -__v')
            .sort({ createdAt: -1 });
        
        res.json({
            success: true,
            count: users.length,
            users: users
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: "Failed to fetch users"
        });
    }
});

// ========== UPDATE PANIC ALERT STATUS ==========
app.put('/api/panic-alert/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        
        const alert = await PanicAlertModel.findByIdAndUpdate(
            req.params.id,
            { status: status },
            { new: true }
        );

        res.json({
            success: true,
            message: `Alert status updated to ${status}`,
            alert: alert
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: "Failed to update alert status"
        });
    }
});

// ========== GET USER'S PANIC HISTORY ==========
app.get('/api/user/panic-history/:userId', async (req, res) => {
    try {
        const alerts = await PanicAlertModel.find({ userId: req.params.userId })
            .sort({ timestamp: -1 });

        res.json({
            success: true,
            count: alerts.length,
            alerts: alerts
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: "Failed to fetch panic history"
        });
    }
});

// ========== HEALTH CHECK ==========
app.get('/health', (req, res) => {
    res.json({
        status: 'Backend is running',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        time: new Date().toISOString()
    });
});

// ========== GET ALL USERS ==========
app.get('/users', async (req, res) => {
    try {
        const users = await ClientAdminModel.find({}, '-password -__v');
        res.json({
            success: true,
            count: users.length,
            users: users
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: "Failed to fetch users"
        });
    }
});

// ========== TEST ROUTE ==========
app.get('/test', (req, res) => {
    res.json({ 
        message: 'Backend is working!',
        timestamp: new Date().toISOString()
    });
});

// ========== ADMIN ENDPOINTS ==========
// ========== ADMIN REGISTRATION (UPDATED) ==========
app.post('/api/admin/register', async (req, res) => {
    try {
        console.log("📥 Admin registration for:", req.body.email);
        
        const existingAdmin = await AdminModel.findOne({ email: req.body.email });
        if (existingAdmin) {
            return res.status(400).json({
                success: false,
                error: "Email already registered as admin"
            });
        }

        const adminData = {
            name: req.body.name,
            surname: req.body.surname,
            email: req.body.email,
            password: req.body.password || "",
            phone: req.body.phone || "",
            address: req.body.address || "",
            role: req.body.role || 'admin',
            permissions: req.body.permissions || ['view_chats', 'manage_chats', 'view_users'],
            firebaseUid: req.body.firebaseUid || "",
            chatAccess: req.body.chatAccess !== undefined ? req.body.chatAccess : true,
            chatRooms: req.body.chatRooms || ['general', 'support'],
            isActive: true,
            lastLogin: new Date()
        };

        console.log("💾 Saving admin...");
        
        const newAdmin = await AdminModel.create(adminData);
        
        console.log("✅ Admin saved:", newAdmin._id);
        
        // Remove password from response
        const adminResponse = newAdmin.toObject();
        delete adminResponse.password;
        
        res.status(201).json({
            success: true,
            message: "Admin registration successful",
            admin: adminResponse
        });
        
    } catch (error) {
        console.error("❌ Admin registration error:", error.message);
        res.status(500).json({
            success: false,
            error: "Admin registration failed",
            details: error.message
        });
    }
});

// ========== ADMIN LOGIN (UPDATED) ==========
app.post('/api/admin/login', async (req, res) => {
    try {
        console.log("🔐 Admin login attempt:", req.body.email);
        
        const { email, password, firebaseUid } = req.body;
        
        if (!email) {
            return res.status(400).json({
                success: false,
                error: "Email required"
            });
        }
        
        let admin;
        
        // Check if login is via Firebase UID or password
        if (firebaseUid) {
            // Firebase authentication
            admin = await AdminModel.findOne({ $or: [{ email }, { firebaseUid }] });
            
            if (!admin) {
                return res.status(401).json({ 
                    success: false,
                    error: 'Admin account not found' 
                });
            }
            
            // Update Firebase UID if not set
            if (!admin.firebaseUid) {
                admin.firebaseUid = firebaseUid;
                await admin.save();
            }
            
        } else {
            // Password authentication
            if (!password) {
                return res.status(400).json({
                    success: false,
                    error: "Password required for email login"
                });
            }
            
            admin = await AdminModel.findOne({ email });
            
            if (!admin) {
                return res.status(401).json({ 
                    success: false,
                    error: 'Admin account not found' 
                });
            }
            
            // Check password
            if (admin.password !== password) {
                return res.status(401).json({ 
                    success: false,
                    error: 'Invalid password' 
                });
            }
        }
        
        admin.lastLogin = new Date();
        await admin.save();
        
        // Remove password from response
        const adminResponse = admin.toObject();
        delete adminResponse.password;
        
        console.log("✅ Admin login successful");
        
        res.json({
            success: true,
            message: "Admin login successful",
            admin: adminResponse
        });
        
    } catch (error) {
        console.error("❌ Admin login error:", error.message);
        res.status(500).json({ 
            success: false,
            error: 'Admin login failed',
            details: error.message
        });
    }
});

// ========== VERIFY ADMIN SESSION ==========
app.post('/api/admin/verify', async (req, res) => {
    try {
        const { firebaseUid } = req.body;
        
        if (!firebaseUid) {
            return res.status(400).json({
                success: false,
                error: "Firebase UID required"
            });
        }
        
        const admin = await AdminModel.findOne({ firebaseUid });
        
        if (!admin) {
            return res.json({
                success: false,
                error: "Admin session not found"
            });
        }
        
        // Check if admin is active
        if (!admin.isActive) {
            return res.json({
                success: false,
                error: "Admin account is deactivated"
            });
        }
        
        // Remove password from response
        const adminResponse = admin.toObject();
        delete adminResponse.password;
        
        res.json({
            success: true,
            admin: adminResponse
        });
        
    } catch (error) {
        console.error("Session verification error:", error);
        res.status(500).json({
            success: false,
            error: "Session verification failed"
        });
    }
});

// ========== GET ALL ADMINS ==========
app.get('/api/admin/all', async (req, res) => {
    try {
        const admins = await AdminModel.find({}, '-password')
            .sort({ createdAt: -1 });
        
        res.json({
            success: true,
            count: admins.length,
            admins: admins
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: "Failed to fetch admins"
        });
    }
});

// ========== NAVIGATION LOG ENDPOINTS ==========
app.post("/api/emergency/navigation", async (req, res) => {
  try {
    const { type, userLocation, destination, distance, eta } = req.body;

    const log = new NavigationLog({
      type,
      userLocation,
      destination: { ...destination, distance, eta },
    });

    await log.save();
    res.status(201).json({ message: "Navigation logged successfully", log });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET all navigation logs
app.get("/api/emergency/navigation", async (req, res) => {
  try {
    const logs = await NavigationLog.find().sort({ createdAt: -1 });
    res.json(logs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ========== USER CHECK ENDPOINTS ==========
app.post('/check-user', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    
    // Find user in MongoDB
    const user = await ClientAdminModel.findOne({ email: email.toLowerCase() });
    
    return res.json({ 
      exists: !!user,
      email: email
    });
    
  } catch (error) {
    console.error('Error checking user:', error);
    return res.status(500).json({ error: 'Server error checking user' });
  }
});

// Endpoint to get user by email
app.post('/get-user-by-email', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    
    // Find user in MongoDB
    const user = await ClientAdminModel.findOne({ email: email.toLowerCase() });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    return res.json({ 
      user: {
        _id: user._id,
        name: user.name,
        surname: user.surname,
        email: user.email,
        address: user.address,
        phone: user.phone,
        firebaseUid: user.firebaseUid
      }
    });
    
  } catch (error) {
    console.error('Error getting user:', error);
    return res.status(500).json({ error: 'Server error getting user' });
  }
});

// ========== GET ADMIN BY EMAIL ==========
app.get('/api/admin/by-email/:email', async (req, res) => {
  try {
    const admin = await AdminModel.findOne({ email: req.params.email })
      .select('-password -__v');
    
    if (!admin) {
      return res.status(404).json({
        success: false,
        error: "Admin not found"
      });
    }
    
    res.json({
      success: true,
      admin: admin
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to fetch admin"
    });
  }
});

// ========== ERROR HANDLING MIDDLEWARE ==========
app.use((err, req, res, next) => {
    console.error('❌ Global error handler:', err);
    res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: err.message
    });
});

// ========== 404 HANDLER ==========
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found',
        path: req.path
    });
});
// ========== UPDATE PANIC ALERT POLICE STATION ==========
app.put('/api/panic-alert/:id/police-station', async (req, res) => {
  try {
    const { policeStation } = req.body;
    
    const alert = await PanicAlertModel.findByIdAndUpdate(
      req.params.id,
      { 
        policeStationSelected: {
          id: policeStation.id,
          name: policeStation.name,
          address: policeStation.address,
          lat: policeStation.lat,
          lng: policeStation.lng
        }
      },
      { new: true }
    );

    // Log this assignment for tracking
    console.log(`Police station assigned to alert ${req.params.id}: ${policeStation.name}`);

    res.json({
      success: true,
      message: `Police station ${policeStation.name} assigned to alert`,
      alert: alert
    });
  } catch (error) {
    console.error("Error assigning police station:", error);
    res.status(500).json({
      success: false,
      error: "Failed to assign police station"
    });
  }
});
// ========== GET PANIC ALERTS BY AREA ==========
app.get('/api/panic-alerts/area/:areaName', async (req, res) => {
    try {
        const { areaName } = req.params;
        const { days = 7 } = req.query; // Default to last 7 days
        
        const dateFilter = new Date();
        dateFilter.setDate(dateFilter.getDate() - parseInt(days));
        
        const alerts = await PanicAlertModel.find({
            $or: [
                { 'location.areaName': { $regex: areaName, $options: 'i' } },
                { 'location.city': { $regex: areaName, $options: 'i' } },
                { 'location.address': { $regex: areaName, $options: 'i' } }
            ],
            timestamp: { $gte: dateFilter }
        })
        .sort({ timestamp: -1 })
        .select('userId userName location emergencyType timestamp status')
        .limit(50);
        
        res.json({
            success: true,
            count: alerts.length,
            area: areaName,
            days: parseInt(days),
            alerts: alerts
        });
    } catch (error) {
        console.error("Error fetching area panic alerts:", error);
        res.status(500).json({
            success: false,
            error: "Failed to fetch area panic alerts"
        });
    }
});

// ========== GET PANIC ALERTS BY COORDINATES (NEARBY) ==========
app.get('/api/panic-alerts/nearby', async (req, res) => {
    try {
        const { lat, lng, radius = 5, days = 7 } = req.query; // radius in km
        
        if (!lat || !lng) {
            return res.status(400).json({
                success: false,
                error: "Latitude and longitude required"
            });
        }
        
        const dateFilter = new Date();
        dateFilter.setDate(dateFilter.getDate() - parseInt(days));
        
        const alerts = await PanicAlertModel.find({
            'location.coordinates': {
                $near: {
                    $geometry: {
                        type: "Point",
                        coordinates: [parseFloat(lng), parseFloat(lat)]
                    },
                    $maxDistance: radius * 1000 // Convert km to meters
                }
            },
            timestamp: { $gte: dateFilter }
        })
        .sort({ timestamp: -1 })
        .select('userId userName location emergencyType timestamp status')
        .limit(50);
        
        // Calculate risk level based on panic count
        const panicCount = alerts.length;
        let riskLevel = 'Low';
        let safetyScore = 85;
        
        if (panicCount >= 10) {
            riskLevel = 'Critical';
            safetyScore = 15;
        } else if (panicCount >= 5) {
            riskLevel = 'High';
            safetyScore = 40;
        } else if (panicCount >= 2) {
            riskLevel = 'Medium';
            safetyScore = 65;
        }
        
        // Get most recent panic time
        const lastPanicTime = alerts.length > 0 ? alerts[0].timestamp : null;
        
        // Get emergency types distribution
        const emergencyTypes = alerts.reduce((acc, alert) => {
            acc[alert.emergencyType] = (acc[alert.emergencyType] || 0) + 1;
            return acc;
        }, {});
        
        res.json({
            success: true,
            count: panicCount,
            location: { lat: parseFloat(lat), lng: parseFloat(lng) },
            radius: parseFloat(radius),
            days: parseInt(days),
            riskLevel: riskLevel,
            safetyScore: safetyScore,
            lastPanicTime: lastPanicTime,
            emergencyTypes: emergencyTypes,
            alerts: alerts.slice(0, 10) // Return only first 10 for details
        });
    } catch (error) {
        console.error("Error fetching nearby panic alerts:", error);
        res.status(500).json({
            success: false,
            error: "Failed to fetch nearby panic alerts"
        });
    }
});

// ========== GET AREA RISK ASSESSMENT ==========
app.get('/api/area-risk-assessment', async (req, res) => {
    try {
        const { areaName, lat, lng, radius = 2 } = req.query;
        
        if (!areaName && (!lat || !lng)) {
            return res.status(400).json({
                success: false,
                error: "Area name or coordinates required"
            });
        }
        
        let query = {};
        let dateFilter = new Date();
        dateFilter.setDate(dateFilter.getDate() - 7); // Last 7 days
        
        if (lat && lng) {
            // Query by coordinates
            query = {
                'location.coordinates': {
                    $near: {
                        $geometry: {
                            type: "Point",
                            coordinates: [parseFloat(lng), parseFloat(lat)]
                        },
                        $maxDistance: radius * 1000
                    }
                },
                timestamp: { $gte: dateFilter }
            };
        } else {
            // Query by area name
            query = {
                $or: [
                    { 'location.areaName': { $regex: areaName, $options: 'i' } },
                    { 'location.city': { $regex: areaName, $options: 'i' } },
                    { 'location.address': { $regex: areaName, $options: 'i' } }
                ],
                timestamp: { $gte: dateFilter }
            };
        }
        
        const alerts = await PanicAlertModel.find(query)
            .sort({ timestamp: -1 })
            .limit(100);
        
        const panicCount = alerts.length;
        
        // Calculate risk metrics
        let riskLevel = 'Low';
        let safetyScore = 85;
        
        if (panicCount >= 10) {
            riskLevel = 'Critical';
            safetyScore = 15;
        } else if (panicCount >= 5) {
            riskLevel = 'High';
            safetyScore = 40;
        } else if (panicCount >= 2) {
            riskLevel = 'Medium';
            safetyScore = 65;
        }
        
        // Get time-based distribution
        const hourlyDistribution = new Array(24).fill(0);
        const dailyDistribution = new Array(7).fill(0);
        const now = new Date();
        
        alerts.forEach(alert => {
            const alertTime = new Date(alert.timestamp);
            const hour = alertTime.getHours();
            const day = alertTime.getDay();
            hourlyDistribution[hour]++;
            dailyDistribution[day]++;
        });
        
        // Get emergency types
        const emergencyTypes = alerts.reduce((acc, alert) => {
            acc[alert.emergencyType] = (acc[alert.emergencyType] || 0) + 1;
            return acc;
        }, {});
        
        // Get most common areas
        const areaFrequency = alerts.reduce((acc, alert) => {
            const area = alert.location?.areaName || alert.location?.city || 'Unknown';
            acc[area] = (acc[area] || 0) + 1;
            return acc;
        }, {});
        
        // Calculate average response time (simulated)
        const responseTime = riskLevel === 'Critical' ? 5 : 
                           riskLevel === 'High' ? 8 : 
                           riskLevel === 'Medium' ? 12 : 15;
        
        // Get last panic time
        const lastPanicTime = alerts.length > 0 ? alerts[0].timestamp : null;
        
        // Common crime types based on emergency types
        const crimeTypes = [];
        if (emergencyTypes['panic_button'] > 0) crimeTypes.push("Assault");
        if (emergencyTypes['fall_detected'] > 0) crimeTypes.push("Accident");
        if (emergencyTypes['audio_detected'] > 0) crimeTypes.push("Disturbance");
        if (emergencyTypes['motion_detected'] > 0) crimeTypes.push("Suspicious Activity");
        if (crimeTypes.length === 0) crimeTypes.push("Minor Theft", "Vandalism");
        
        res.json({
            success: true,
            area: areaName || `Area near ${lat}, ${lng}`,
            riskAssessment: {
                riskLevel: riskLevel,
                safetyScore: safetyScore,
                panicCount: panicCount,
                lastPanicTime: lastPanicTime,
                responseTime: responseTime,
                crimeTypes: crimeTypes.slice(0, 3),
                emergencyTypeDistribution: emergencyTypes,
                hourlyDistribution: hourlyDistribution,
                dailyDistribution: dailyDistribution,
                areaFrequency: areaFrequency
            },
            recentAlerts: alerts.slice(0, 5) // Return 5 most recent alerts
        });
    } catch (error) {
        console.error("Error in area risk assessment:", error);
        res.status(500).json({
            success: false,
            error: "Failed to assess area risk"
        });
    }
});

// ========== GET TOP RISK AREAS ==========
app.get('/api/top-risk-areas', async (req, res) => {
    try {
        const { limit = 10, days = 7 } = req.query;
        
        const dateFilter = new Date();
        dateFilter.setDate(dateFilter.getDate() - parseInt(days));
        
        // Aggregate panic alerts by area
        const areaStats = await PanicAlertModel.aggregate([
            {
                $match: {
                    timestamp: { $gte: dateFilter }
                }
            },
            {
                $group: {
                    _id: {
                        areaName: '$location.areaName',
                        city: '$location.city'
                    },
                    panicCount: { $sum: 1 },
                    lastPanicTime: { $max: '$timestamp' },
                    firstPanicTime: { $min: '$timestamp' }
                }
            },
            {
                $project: {
                    areaName: {
                        $cond: {
                            if: { $eq: ['$_id.areaName', 'Unknown Area'] },
                            then: '$_id.city',
                            else: '$_id.areaName'
                        }
                    },
                    panicCount: 1,
                    lastPanicTime: 1,
                    firstPanicTime: 1,
                    riskLevel: {
                        $switch: {
                            branches: [
                                { case: { $gte: ['$panicCount', 10] }, then: 'Critical' },
                                { case: { $gte: ['$panicCount', 5] }, then: 'High' },
                                { case: { $gte: ['$panicCount', 2] }, then: 'Medium' }
                            ],
                            default: 'Low'
                        }
                    },
                    safetyScore: {
                        $switch: {
                            branches: [
                                { case: { $gte: ['$panicCount', 10] }, then: 15 },
                                { case: { $gte: ['$panicCount', 5] }, then: 40 },
                                { case: { $gte: ['$panicCount', 2] }, then: 65 }
                            ],
                            default: 85
                        }
                    }
                }
            },
            {
                $sort: { panicCount: -1 }
            },
            {
                $limit: parseInt(limit)
            }
        ]);
        
        res.json({
            success: true,
            count: areaStats.length,
            days: parseInt(days),
            areas: areaStats
        });
    } catch (error) {
        console.error("Error fetching top risk areas:", error);
        res.status(500).json({
            success: false,
            error: "Failed to fetch top risk areas"
        });
    }
});