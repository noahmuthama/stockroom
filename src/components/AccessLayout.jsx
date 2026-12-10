import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getSavedTheme, saveTheme } from "../utils/theme";

export default function AccessLayout({ children }) {
  const [dark, setDark] = useState(() => getSavedTheme() === "dark");

  useEffect(() => {
    saveTheme(dark ? "dark" : "light");
  }, [dark]);

  return (
    <div className="flex min-h-screen flex-col bg-[#faf7f0] font-['Inter'] text-[#24201b] antialiased dark:bg-[#191713] dark:text-[#f2ede5]">
      <header className="flex items-center justify-between gap-3 border-b border-[#e8dfd3] px-4 py-3 dark:border-[#403a32]">
        <Link to="/portals" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#87320d] text-white">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              skillet
            </span>
          </span>
          <span className="flex flex-col">
            <span className="text-base font-bold leading-tight">StockRoom</span>
            <span className="text-[10px] text-[#655e55] dark:text-[#c4b9aa]">
              Savanna Grand Hotel · Kitchen Ops
            </span>
          </span>
        </Link>

        <button
          type="button"
          aria-label="Toggle color theme"
          onClick={() => setDark((value) => !value)}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e5ddd2] bg-white dark:border-[#494137] dark:bg-[#29251f]"
        >
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
            {dark ? "light_mode" : "dark_mode"}
          </span>
        </button>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-5">
        {children}
        <Link
          to="/portals"
          className="text-xs font-semibold text-[#87320d] hover:underline dark:text-[#edaa82]"
        >
          Back to all portals
        </Link>
      </main>
    </div>
  );
}