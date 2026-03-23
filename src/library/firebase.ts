import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyC4wdFhk6OnkuhvcuptjqU7EB4to0-KoH0",
  authDomain: "cryptic-dahlia-455011-b6.firebaseapp.com",
  projectId: "cryptic-dahlia-455011-b6",
  storageBucket: "cryptic-dahlia-455011-b6.firebasestorage.app",
  messagingSenderId: "306014032949",
  appId: "1:306014032949:web:76ffa2cf92dacc38068d7c",
  measurementId: "G-N0BKGDLE2X"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services with error handling
export const auth = getAuth(app);

// Initialize Firestore with settings
export const db = getFirestore(app);

// Initialize Storage
export const storage = getStorage(app);

console.log("Firebase initialized successfully");

// Remove or comment out the testFirebaseConnection function
// It's better to test connection in the components where needed