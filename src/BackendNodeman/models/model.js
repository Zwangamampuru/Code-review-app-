const mongoose = require('mongoose');

const clientAdminSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: true, 
        trim: true 
    },
    surname: { 
        type: String, 
        required: true, 
        trim: true 
    },
    email: { 
        type: String, 
        required: true, 
        unique: true, 
        lowercase: true, 
        trim: true 
    },
    address: { 
        type: String, 
        required: true, 
        trim: true 
    },
    phone: { 
        type: String, 
        required: true, 
        trim: true 
    },
    password: { 
        type: String, 
        required: true 
    },
    imgUrl: { 
        type: String, 
        default: "" 
    },
    firebaseUid: { 
        type: String, 
        default: "" 
    },
    panicPressCount: {
        type: Number,
        default: 0
    },
    loginCount: {
        type: Number,
        default: 0
    },
    lastLogin: {
        type: Date,
        default: Date.now
    },
    lastPanicAlert: {
        type: Date
    },
    familyContacts: [{
        name: String,
        phone: String,
        relationship: String,
        isEmergencyContact: { type: Boolean, default: true }
    }],
    emergencySettings: {
        autoRecordVideo: { type: Boolean, default: true },
        autoCapturePhotos: { type: Boolean, default: true },
        recordDuration: { type: Number, default: 30 },
        notifyContacts: { type: Boolean, default: true },
        notifyAuthorities: { type: Boolean, default: true }
    }
}, {
    timestamps: true,
    collection: 'clientadmins'
});

module.exports = mongoose.model('ClientAdmin', clientAdminSchema);