
import { useMemo, useState } from "react";

const panel =
  "rounded-2xl border border-[#E9E1D5] bg-white shadow-sm dark:border-[#39352F] dark:bg-[#24211D]";

const muted = "text-[#777168] dark:text-[#B9B0A5]";

function getInitials(name = "Cook") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function CookDirectory({
  cooks = [],
  assignments = [],
  loading = false,
  error = "",
  selectedCookUid = "",
  onSelectCook,
}) {
  const [search, setSearch] = useState("");

  const filteredCooks = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return cooks;

    return cooks.filter((cook) => {
      const name = cook.fullName || cook.name || "";
      const email = cook.email || "";

      return (
        name.toLowerCase().includes(value) ||
        email.toLowerCase().includes(value)
      );
    });
  }, [cooks, search]);

  function getCookAssignmentCount(cookUid) {
    return assignments.filter(
      (assignment) =>
        assignment.cookUid === cookUid &&
        assignment.status !== "cancelled"
    ).length;
  }

  return (
    <section className={`${panel} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">👨‍🍳</span>
            <h3 className="text-lg font-bold text-[#3B261C] dark:text-[#F1E9DF]">
              Cook Directory
            </h3>
          </div>

          <p className={`mt-1 text-sm ${muted}`}>
            Select an approved Cook to view or manage their assignments.
          </p>
        </div>

        <span className="rounded-full bg-[#E5F3EC] px-3 py-1.5 text-xs font-semibold text-[#17633E] dark:bg-[#203B2E] dark:text-[#9AD6B3]">
          {cooks.length} approved {cooks.length === 1 ? "Cook" : "Cooks"}
        </span>
      </div>

      <div className="mt-5">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search Cook by name or email..."
          className="w-full rounded-xl border border-[#DED5C9] bg-[#FFFEFC] px-4 py-3 text-sm text-[#29251F] outline-none focus:border-[#781F00] dark:border-[#51483D] dark:bg-[#191713] dark:text-[#F2EDE5] dark:focus:border-[#E7A184]"
        />
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <p className={`py-12 text-center text-sm ${muted}`}>
          Loading approved Cooks...
        </p>
      ) : cooks.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-[#DCCDBA] bg-[#FAF7F1] px-5 py-10 text-center dark:border-[#51483D] dark:bg-[#191713]">
          <div className="text-3xl">👨‍🍳</div>
          <h4 className="mt-3 font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
            No approved Cooks found
          </h4>
          <p className={`mt-2 text-sm ${muted}`}>
            Approved kitchen Cooks will appear here.
          </p>
        </div>
      ) : filteredCooks.length === 0 ? (
        <p className={`py-10 text-center text-sm ${muted}`}>
          No Cooks match your search.
        </p>
      ) : (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {filteredCooks.map((cook) => {
            const uid = cook.uid || cook.id;
            const name = cook.fullName || cook.name || "Unnamed Cook";
            const isSelected = selectedCookUid === uid;
            const assignmentCount = getCookAssignmentCount(uid);

            return (
              <button
                key={uid}
                type="button"
                onClick={() => onSelectCook?.(cook)}
                aria-pressed={isSelected}
                className={`rounded-xl border p-4 text-left transition ${
                  isSelected
                    ? "border-[#781F00] bg-[#FAF3E8] ring-1 ring-[#781F00] dark:border-[#E7A184] dark:bg-[#352820] dark:ring-[#E7A184]"
                    : "border-[#E9E1D5] hover:border-[#C7A991] hover:bg-[#FAF7F1] dark:border-[#39352F] dark:hover:bg-[#302B25]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F1E3D7] text-sm font-bold text-[#781F00] dark:bg-[#453126] dark:text-[#E7A184]">
                    {getInitials(name)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                      {name}
                    </p>
                    <p className={`truncate text-xs ${muted}`}>
                      {cook.email || "No email recorded"}
                    </p>
                  </div>

                  {isSelected && (
                    <span className="shrink-0 rounded-full bg-[#781F00] px-2 py-1 text-[10px] font-bold text-white dark:bg-[#A64B2C]">
                      Selected
                    </span>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E9E1D5] pt-3 dark:border-[#39352F]">
                  <span className={`text-xs ${muted}`}>
                    Active assignments
                  </span>
                  <span className="text-sm font-bold text-[#781F00] dark:text-[#E7A184]">
                    {assignmentCount}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
