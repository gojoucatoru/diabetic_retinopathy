
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCfjDz6ZUpgnkJZ7_jvlaYx67j4Gliru7s",
  authDomain: "sightrisk.firebaseapp.com",
  projectId: "sightrisk",
  storageBucket: "sightrisk.firebasestorage.app",
  messagingSenderId: "347581600295",
  meaurementid: "",
  appId: "1:347581600295:web:7e4db67d84dc7de4257402"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

export { app, db };
