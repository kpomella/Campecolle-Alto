import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { UserProfile, UserRole } from '../types';
import { Lang, translations } from '../i18n';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (typeof translations)[Lang];
  signIn: (email: string, password: string) => Promise<void>;
  registerWithAllowlist: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState<Lang>('en');

  const loadUserProfile = async (user: User) => {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      setProfile(snap.data() as UserProfile);
      return;
    }

    // Check email allowlist if user hasn't been provisioned by uid yet
    const emailKey = (user.email || '').toLowerCase().trim();
    if (emailKey) {
      const allowSnap = await getDoc(doc(db, 'allowlist', emailKey));
      if (allowSnap.exists()) {
        const data = allowSnap.data() as {
          role: UserRole;
          unitNumber: string | null;
          displayName?: string;
          millesimi?: number;
        };
        const newProfile: UserProfile = {
          uid: user.uid,
          email: emailKey,
          displayName: data.displayName || user.displayName || emailKey.split('@')[0],
          role: data.role,
          unitNumber: data.unitNumber ?? null,
          ...(data.millesimi !== undefined ? { millesimi: data.millesimi } : {}),
          createdAt: new Date().toISOString(),
        };
        await setDoc(userRef, newProfile);
        setProfile(newProfile);
        return;
      }
    }

    // Fallback default profile (read-only owner pending assignment)
    setProfile({
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || (user.email ? user.email.split('@')[0] : 'Member'),
      role: 'owner',
      unitNumber: null,
    });
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await loadUserProfile(user);
        } catch (err) {
          console.error('Error loading profile:', err);
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const registerWithAllowlist = async (email: string, password: string, displayName: string) => {
    const cleanEmail = email.toLowerCase().trim();
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    const allowSnap = await getDoc(doc(db, 'allowlist', cleanEmail));
    if (!allowSnap.exists()) {
      await cred.user.delete();
      throw new Error(
        'This email is not yet on the Campecolle Alto allowlist. Please ask the Committee or HOA Administrator to add your email first.'
      );
    }
    const data = allowSnap.data() as {
      role: UserRole;
      unitNumber: string | null;
      millesimi?: number;
    };
    const newProfile: UserProfile = {
      uid: cred.user.uid,
      email: cleanEmail,
      displayName: displayName.trim() || cleanEmail.split('@')[0],
      role: data.role,
      unitNumber: data.unitNumber ?? null,
      ...(data.millesimi !== undefined ? { millesimi: data.millesimi } : {}),
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'users', cred.user.uid), newProfile);
    setProfile(newProfile);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (firebaseUser) {
      await loadUserProfile(firebaseUser);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        lang,
        setLang,
        t: translations[lang],
        signIn,
        registerWithAllowlist,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
