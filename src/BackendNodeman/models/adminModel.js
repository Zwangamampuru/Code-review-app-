// models/adminModel.js
const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema({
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
    password: {
        type: String,
        required: true, // Always require password for admin
        trim: true
    },
    phone: {
        type: String,
        default: ""
    },
    address: {
        type: String,
        default: ""
    },
    role: {
        type: String,
        enum: ['admin', 'super_admin', 'moderator', 'support'],
        default: 'admin'
    },
    permissions: [{
        type: String,
        enum: [
            'view_chats',
            'manage_chats',
            'delete_messages',
            'view_users',
            'manage_users',
            'block_users',
            'unblock_users',
            'view_analytics',
            'manage_settings',
            'send_announcements',
            'send_messages'  // ADD THIS - matches your frontend
        ],
        default: ['view_chats']
    }],
    firebaseUid: {
        type: String,
        default: ""
    },
    chatAccess: {
        type: Boolean,
        default: true
    },
    chatRooms: [{
        type: String,
        default: ['general']
    }],
    isActive: {
        type: Boolean,
        default: true
    },
    lastLogin: {
        type: Date,
        default: Date.now
    },
    loginCount: {
        type: Number,
        default: 0
    },
    imgUrl: {
        type: String,
        default: ""
    }
}, {
    timestamps: true,
    collection: 'admins'
});

module.exports = mongoose.model('Admin', adminSchema);