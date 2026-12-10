import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from "firebase/auth";

import { registerUser, loginUser, logoutUser } from "../firebase/auth";
import {
  createUserProfile,
  getUserProfile,
} from "../firebase/userService";

import { useAuth } from "../context/AuthContext";

const label = "mb-1 block text-sm font-medium";

const input =
  "w-full rounded-xl border border-[#e5ddd2] bg-white px-4 py-3 text-sm outline-none focus:border-[#87320d] dark:border-[#494137] dark:bg-[#191713] dark:focus:border-[#edaa82]";

const accent = "text-[#87320d] dark:text-[#edaa82]";

// Only the email is remembered, never the password.
function readEmail(key) {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

function saveEmail(key, value) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // Storage is blocked; sign-in still works.
  }
}

export default function RoleAccessForm({
  role,
  title,
  allowRegistration = false,
}) {
  // Support either one role or multiple permitted roles.
  const allowedRoles = Array.isArray(role) ? role : [role];
  const storageKey = `stockroom-email-${allowedRoles[0]}`;

  const [isRegistering, setIsRegistering] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState(() => readEmail(storageKey));
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      // Checked: stay signed in. Unchecked: sign out when the tab closes.
      await setPersistence(
        getAuth(),
        remember ? browserLocalPersistence : browserSessionPersistence
      );

      if (isRegistering) {
        if (!allowRegistration) {
          throw new Error("Registration is not available for this role.");
        }

        // Public registration is ONLY for ordinary Cooks.
        if (!allowedRoles.includes("cook")) {
          throw new Error("Cook registration is not enabled.");
        }

        const result = await registerUser(email, password);

        await createUserProfile(result.user.uid, {
          fullName,
          email,
          role: "cook",
        });

        saveEmail(storageKey, remember ? email : "");
        await refreshProfile();

        navigate("/pending-approval", { replace: true });
      } else {
        const result = await loginUser(email, password);
        const profile = await getUserProfile(result.user.uid);

        if (!profile) {
          await logoutUser();
          throw new Error("Your account profile has not been configured.");
        }

        if (!allowedRoles.includes(profile.role)) {
          await logoutUser();
          throw new Error(
            `This account is not registered for ${title} access.`
          );
        }

        if (profile.status === "pending") {
          saveEmail(storageKey, remember ? email : "");
          await refreshProfile();
          navigate("/pending-approval", { replace: true });
          return;
        }

        if (profile.status !== "approved") {
          await logoutUser();
          throw new Error("Your account is not currently authorised.");
        }

        saveEmail(storageKey, remember ? email : "");
        await refreshProfile();

        navigate("/home", { replace: true });
      }
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-[#e5ddd2] bg-white p-7 dark:border-[#494137] dark:bg-[#29251f]">
      <div className="mb-6">
        <p className={`text-xs font-bold tracking-widest ${accent}`}>
          STOCKROOM · SECURE PORTALS
        </p>
        <h1 className="mt-2 text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-[#655e55] dark:text-[#c4b9aa]">
          {isRegistering
            ? "Create your account. Your access will require approval."
            : "Sign in to access your workspace."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {isRegistering && (
          <div>
            <label htmlFor="fullName" className={label}>Full name</label>
            <input
              id="fullName"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={input}
              placeholder="Enter your full name"
            />
          </div>
        )}

        <div>
          <label htmlFor="email" className={label}>Email address</label>
          <input
            id="email"
            required
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={input}
            placeholder="name@example.com"
          />
        </div>

        <div>
          <label htmlFor="password" className={label}>Password</label>
          <input
            id="password"
            required
            minLength={6}
            type="password"
            autoComplete={isRegistering ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={input}
            placeholder="Enter your password"
          />
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-4 w-4 accent-[#87320d]"
          />
          Remember me on this device
        </label>

        {error && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950 dark:text-red-300">
            {error}
          </p>
        )}

        <button
          disabled={busy}
          type="submit"
          className="w-full rounded-full bg-[#87320d] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#692607] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy
            ? "Please wait..."
            : isRegistering
              ? "Create account"
              : "Sign in"}
        </button>
      </form>

      {allowRegistration && (
        <button
          type="button"
          onClick={() => {
            setError("");
            setIsRegistering(!isRegistering);
          }}
          className={`mt-5 w-full text-center text-sm font-medium hover:underline ${accent}`}
        >
          {isRegistering
            ? "Already have an account? Sign in"
            : "New here? Create an account"}
        </button>
      )}
    </div>
  );
}