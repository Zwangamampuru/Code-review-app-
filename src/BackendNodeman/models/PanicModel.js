const mongoose = require('mongoose');

const panicAlertSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ClientAdmin',
        required: true
    },
    userName: {
        type: String,
        required: true
    },
    userEmail: {
        type: String,
        required: true
    },
    userPhone: {
        type: String,
        required: true
    },
    userAddress: {
        type: String,
        required: true
    },
    location: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point'
        },
        coordinates: {
            type: [Number],
            default: [0, 0]
        },
        address: {
            type: String,
            default: "Unknown location"
        },
        lat: {
            type: Number,
            required: false
        },
        lng: {
            type: Number,
            required: false
        },
        // ADD THIS: For area-based queries
        areaName: {
            type: String,
            default: "Unknown Area"
        },
        city: {
            type: String,
            default: "Unknown City"
        }
    },
    photos: [{
        type: String,
        default: []
    }],
    videoUrl: {
        type: String,
        default: ""
    },
    audioUrl: {
        type: String,
        default: ""
    },
    videoBase64: {
        type: String,
        default: ""
    },
    audioBase64: {
        type: String,
        default: ""
    },
    photosCount: {
        type: Number,
        default: 0
    },
    duration: {
        type: Number,
        default: 0
    },
    emergencyType: {
        type: String,
        enum: ['panic_button', 'audio_detected', 'motion_detected', 'fall_detected', 'manual_alert'],
        default: 'panic_button'
    },
    status: {
        type: String,
        enum: ['active', 'pending', 'resolved', 'false_alarm', 'cancelled'],
        default: 'active'
    },
    responseNotes: {
        type: String,
        default: ""
    },
    respondedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AdminUser',
        default: null
    },
    responseTime: {
        type: Number,
        default: 0
    },
    authoritiesNotified: {
        type: Boolean,
        default: false
    },
    contactsNotified: {
        type: Boolean,
        default: false
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true,
    collection: 'panicalerts'
});

// Create geospatial index for location queries
panicAlertSchema.index({ 'location.coordinates': '2dsphere' });
panicAlertSchema.index({ status: 1, timestamp: -1 });
panicAlertSchema.index({ userId: 1, timestamp: -1 });
// ADD THIS: Index for area-based queries
panicAlertSchema.index({ 'location.areaName': 1, timestamp: -1 });
panicAlertSchema.index({ 'location.city': 1, timestamp: -1 });

module.exports = mongoose.model('PanicAlert', panicAlertSchema);