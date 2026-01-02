// Firebase configuration (from Firebase Console)

const firebaseConfig = {
  apiKey: "AIzaSyDPYWcrblG-kYj9ptX5nDq2Wl5q_OZ8Ouo",
  authDomain: "aivoiceteacher-fe0f6.firebaseapp.com",
  projectId: "aivoiceteacher-fe0f6",
  storageBucket: "aivoiceteacher-fe0f6.firebasestorage.app",
  messagingSenderId: "211506666894",
  appId: "1:211506666894:web:22ffaab3294d10f60098df"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Firebase services we will use later
const auth = firebase.auth();
const db = firebase.firestore();


console.log("🔥 Firebase initialized");




