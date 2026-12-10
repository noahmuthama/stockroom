
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "./firebase.js";

const REGISTRATION_ROLES = ["cook", "supplier"];

export async function getUserProfile(uid) {
  if (!uid) {
    throw new Error("User ID is required.");
  }

  const userRef = doc(db, "users", uid);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    return null;
  }

  const data = snapshot.data();

  return {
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
  };
}

export async function createUserProfile(uid, data) {
  if (!uid || !data.fullName || !data.email || !data.role) {
    throw new Error("Required user profile information is missing.");
  }

  const userRef = doc(db, "users", uid);

  await setDoc(userRef, {
    fullName: data.fullName.trim(),
    email: data.email.trim().toLowerCase(),
    role: data.role,
    status: "pending",
    lastAuditId: null,
    createdAt: serverTimestamp(),
  });
}