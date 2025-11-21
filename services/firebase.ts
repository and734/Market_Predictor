import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged, 
  User,
  Auth 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  serverTimestamp,
  Firestore
} from 'firebase/firestore';
import { AnalysisResult } from '../types';

// Helper to safely access env vars
const getEnvVar = (key: string) => {
  try {
    return process.env[key];
  } catch {
    return undefined;
  }
};

const firebaseConfig = {
  apiKey: getEnvVar('FIREBASE_API_KEY'),
  authDomain: getEnvVar('FIREBASE_AUTH_DOMAIN'),
  projectId: getEnvVar('FIREBASE_PROJECT_ID'),
  storageBucket: getEnvVar('FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: getEnvVar('FIREBASE_MESSAGING_SENDER_ID'),
  appId: getEnvVar('FIREBASE_APP_ID'),
};

// Check if configuration is present and valid (not empty/undefined strings)
const isFirebaseConfigured = 
  !!firebaseConfig.apiKey && 
  firebaseConfig.apiKey !== 'undefined' &&
  firebaseConfig.apiKey !== '';

let app: FirebaseApp | undefined;
let auth: Auth | undefined;
let db: Firestore | undefined;

if (isFirebaseConfigured) {
  try {
    app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (error) {
    console.warn("Firebase initialization failed, switching to local mode:", error);
  }
} else {
  console.log("Firebase configuration missing. Using local storage fallback.");
}

const APP_ID = 'market-predictor-v1'; 

// --- Local Storage Fallback Helpers ---

const getLocalUserId = () => {
  try {
    let uid = localStorage.getItem('market_predictor_local_uid');
    if (!uid) {
      uid = 'local-user-' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('market_predictor_local_uid', uid);
    }
    return uid;
  } catch {
    return 'temp-session-user';
  }
};

const mockUser = {
  uid: getLocalUserId(),
  isAnonymous: true,
  displayName: 'Local User',
  email: null,
  phoneNumber: null,
  photoURL: null,
  providerId: 'local',
  metadata: {
    creationTime: new Date().toISOString(),
    lastSignInTime: new Date().toISOString(),
  },
} as unknown as User;

export const signIn = async () => {
  if (auth) {
    try {
      return await signInAnonymously(auth);
    } catch (error: any) {
      console.warn("Firebase sign-in failed (likely invalid key), falling back to local:", error.code);
      // Fallthrough to local return
    }
  }
  return { user: mockUser };
};

export const subscribeToAuth = (callback: (user: User | null) => void) => {
  if (auth) {
    try {
      // We still wrap this because if config was partial, it might throw
      return onAuthStateChanged(auth, callback);
    } catch (e) {
      console.warn("Auth subscription failed:", e);
    }
  }
  
  // Fallback immediately
  callback(mockUser);
  return () => {};
};

export const saveAnalysis = async (userId: string, analysis: Omit<AnalysisResult, 'id' | 'userId'>) => {
  if (db) {
    try {
      const path = `artifacts/${APP_ID}/users/${userId}/market_analyses`;
      const colRef = collection(db, path);
      await addDoc(colRef, {
        ...analysis,
        userId,
        createdAt: serverTimestamp(),
        timestamp: Date.now()
      });
      return;
    } catch (error) {
      console.warn("Firebase save failed, falling back to local storage:", error);
    }
  }

  // Local Fallback
  try {
    const key = `market_predictor_data_${userId}`;
    const existing = localStorage.getItem(key);
    const items = existing ? JSON.parse(existing) : [];
    
    const newItem = {
      ...analysis,
      id: 'local-' + Date.now(),
      userId,
      createdAt: new Date().toISOString(),
      timestamp: Date.now()
    };
    
    localStorage.setItem(key, JSON.stringify([newItem, ...items]));
    
    // Dispatch event for live updates
    window.dispatchEvent(new CustomEvent('local-data-update', { detail: { userId } }));
  } catch (e) {
    console.error("Local storage save failed:", e);
  }
};

export const subscribeToHistory = (userId: string, callback: (items: AnalysisResult[]) => void) => {
  if (db) {
    try {
      const path = `artifacts/${APP_ID}/users/${userId}/market_analyses`;
      const colRef = collection(db, path);
      const q = query(colRef, orderBy('createdAt', 'desc'));

      return onSnapshot(q, (snapshot) => {
        const items: AnalysisResult[] = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ticker: data.ticker,
            date: data.date,
            content: data.content,
            sources: data.sources || [],
            userId: data.userId
          };
        });
        callback(items);
      }, (error) => {
        console.warn("Firebase snapshot failed (permission or config):", error);
        // Could fallback to local read here if desired, but for now we just handle the error gracefully
      });
    } catch (e) {
       console.warn("Firebase query setup failed:", e);
    }
  }

  // Local Fallback
  const readLocal = () => {
    try {
      const key = `market_predictor_data_${userId}`;
      const existing = localStorage.getItem(key);
      const items = existing ? JSON.parse(existing) : [];
      callback(items);
    } catch (e) {
      callback([]);
    }
  };

  // Initial read
  readLocal();

  // Listen for updates
  const handleUpdate = (e: Event) => {
    const ce = e as CustomEvent;
    if (ce.detail?.userId === userId) {
      readLocal();
    }
  };

  window.addEventListener('local-data-update', handleUpdate);
  return () => window.removeEventListener('local-data-update', handleUpdate);
};