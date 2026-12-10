
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";

import { auth, db } from "../firebase/firebase";
import { getUserProfile } from "../firebase/userService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState(null);

  const refreshProfile = useCallback(async () => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      setProfile(null);
      setProfileError(null);
      return null;
    }

    try {
      const userProfile = await getUserProfile(currentUser.uid);

      setProfile(userProfile || null);
      setProfileError(null);

      return userProfile || null;
    } catch (error) {
      console.error("Profile refresh failed:", error);
      setProfileError(error.message);
      throw error;
    }
  }, []);

  useEffect(() => {
    let profileUnsubscribe = null;
    let active = true;

    const authUnsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (!active) return;

      if (profileUnsubscribe) {
        profileUnsubscribe();
        profileUnsubscribe = null;
      }

      setUser(firebaseUser);
      setProfile(null);
      setProfileError(null);

      if (!firebaseUser) {
        setLoading(false);
        return;
      }

      setLoading(true);

      const userRef = doc(db, "users", firebaseUser.uid);

      profileUnsubscribe = onSnapshot(
        userRef,
        (snapshot) => {
          if (!active) return;

          if (!snapshot.exists()) {
            setProfile(null);
          } else {
            const data = snapshot.data();

            setProfile({
              uid: snapshot.id,
              ...data,
              fullName:
                data.fullName ||
                data["full Name"] ||
                data.name ||
                "",
              email: data.email || "",
              role: data.role || "",
              status: data.status || "",
            });
          }

          setProfileError(null);
          setLoading(false);
        },
        (error) => {
          if (!active) return;

          console.error("Live profile listener failed:", error);
          setProfile(null);
          setProfileError(error.message);
          setLoading(false);
        }
      );
    });

    return () => {
      active = false;
      authUnsubscribe();

      if (profileUnsubscribe) {
        profileUnsubscribe();
      }
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        profileError,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside an AuthProvider."
    );
  }

  return context;
}
