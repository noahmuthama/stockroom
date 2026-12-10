
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { logoutUser } from "../firebase/auth";
import { useAuth } from "../context/AuthContext";
import { applySavedTheme, saveTheme } from "../utils/theme";

export default function Header({ showBroadcast = false, onBroadcast }) {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(applySavedTheme() === "dark");
  }, []);

  function toggleTheme() {
    const nextTheme = dark ? "light" : "dark";
    saveTheme(nextTheme);
    setDark(nextTheme === "dark");
  }

  async function handleLogout() {
    try {
      setLoggingOut(true);
      await logoutUser();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
      setLoggingOut(false);
    }
  }

  const name = profile?.fullName || "Account";
  const role = profile?.role || "StockRoom User";

  return (
    <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between border-b border-[#E9E1D5] bg-[#FBF9F5] px-4 text-[#29251F] dark:border-[#39352F] dark:bg-[#211F1B] dark:text-[#F1E9DF] sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#781F00] text-lg text-white">
          ✦
        </div>

        <div>
          <h1 className="font-serif text-lg font-bold leading-tight text-[#3B261C] dark:text-[#F1E9DF]">
            StockRoom
          </h1>
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#8B8175] dark:text-[#AAA197]">
            Savanna Grand Hotel
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        {showBroadcast && (
          <button
            type="button"
            onClick={onBroadcast}
            className="hidden items-center gap-2 rounded-full bg-[#006A63] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#00534E] sm:inline-flex"
          >
            <span>✉</span>
            Broadcast to all
          </button>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          title={dark ? "Switch to light mode" : "Switch to dark mode"}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCCDBA] bg-[#EEE5D9] text-lg text-[#781F00] transition hover:bg-[#E4D8C8] dark:border-[#594438] dark:bg-[#352820] dark:text-[#E7A184] dark:hover:bg-[#45352B]"
        >
          {dark ? "☀" : "☾"}
        </button>

        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
            {name}
          </p>
          <p className="text-[11px] text-[#8B8175] dark:text-[#AAA197]">
            {role}
          </p>
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCCDBA] bg-[#EEE5D9] text-sm font-bold text-[#781F00] dark:border-[#594438] dark:bg-[#352820] dark:text-[#E7A184]">
          {name.trim().charAt(0).toUpperCase() || "U"}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="rounded-full border border-[#D9CBB9] px-3 py-2 text-xs font-semibold text-[#781F00] transition hover:bg-[#F1E8DC] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#594438] dark:text-[#E7A184] dark:hover:bg-[#35302A] sm:px-4"
        >
          {loggingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    </header>
  );
}
