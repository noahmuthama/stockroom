
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import { auth } from "./firebase.js";

// Register a new user
export async function registerUser(email, password) {
  return await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );
}

// Sign in an existing user
export async function loginUser(email, password) {
  return await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );
}

// Sign out the current user
export async function logoutUser() {
  return await signOut(auth);
}
