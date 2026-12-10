
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { registerUser, loginUser, logoutUser } from "../firebase/auth";
import {
  createUserProfile,
  getUserProfile,
} from "../firebase/userService";

import { useAuth } from "../context/AuthContext";

export default function RoleAccessForm({
  role,
  title,
  allowRegistration = false,
}) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  // Support either one role or multiple permitted roles.
  const allowedRoles = Array.isArray(role) ? role : [role];

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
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
          await refreshProfile();
          navigate("/pending-approval", { replace: true });
          return;
        }

        if (profile.status !== "approved") {
          await logoutUser();
          throw new Error("Your account is not currently authorised.");
        }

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
    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-6">
        <p className="text-sm font-semibold text-blue-600">
          STOCKROOM ACCESS
        </p>

        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
          {title}
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          {isRegistering
            ? "Create your account. Your access will require approval."
            : "Sign in to access your workspace."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {isRegistering && (
          <div>
            <label className="mb-1 block text-sm font-medium">
              Full name
            </label>

            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-transparent px-4 py-3 outline-none focus:border-blue-500 dark:border-slate-700"
              placeholder="Enter your full name"
            />
          </div>
        )}

        <div>
          <label className="mb-1 block text-sm font-medium">
            Email address
          </label>

          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-transparent px-4 py-3 outline-none focus:border-blue-500 dark:border-slate-700"
            placeholder="name@example.com"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Password
          </label>

          <input
            required
            minLength={6}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-transparent px-4 py-3 outline-none focus:border-blue-500 dark:border-slate-700"
            placeholder="Enter your password"
          />
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950 dark:text-red-300">
            {error}
          </p>
        )}

        <button
          disabled={busy}
          type="submit"
          className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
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
          className="mt-5 w-full text-center text-sm font-medium text-blue-600 hover:underline"
        >
          {isRegistering
            ? "Already have an account? Sign in"
            : "New here? Create an account"}
        </button>
      )}

      <button
        type="button"
        onClick={() => navigate("/")}
        className="mt-4 w-full text-center text-sm text-slate-500 hover:text-blue-600"
      >
        Back to access selection
      </button>
    </div>
  );
}
