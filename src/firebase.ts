import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBYkm0sTctmoFQQ5ki848dYRr5T4-CXvBY',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'campecolle-alto.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'campecolle-alto',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'campecolle-alto.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '465875250101',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:465875250101:web:219cedd65d8e680b1307fc',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
