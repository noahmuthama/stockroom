import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../../firebase/firebase";

const panel =
  "rounded-2xl border border-[#E9E1D5] bg-white shadow-sm dark:border-[#39352F] dark:bg-[#24211D]";
const muted = "text-[#777168] dark:text-[#B9B0A5]";
const heading = "font-bold text-[#3B261C] dark:text-[#F1E9DF]";

export default function CookAssignments({ userUid, recipes = [], onViewRecipe }) {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userUid) return;

    // The rules require Cooks to filter on their own UID.
    return onSnapshot(
      query(collection(db, "cookAssignments"), where("cookUid", "==", userUid)),
      (snapshot) => {
        const records = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        const key = (a) => `${a.assignmentDate || ""} ${a.preparationTime || ""}`;
        records.sort((a, b) => key(b).localeCompare(key(a)));
        setAssignments(records);
        setError("");
        setLoading(false);
      },
      (err) => {
        console.error("Assignments error:", err);
        setError("Unable to load your assignments.");
        setLoading(false);
      }
    );
  }, [userUid]);

  return (
    <section id="my-assignments" className={`${panel} scroll-mt-24 p-5 sm:p-6`}>
      <h3 className={`text-lg ${heading}`}>📅 My Assignments</h3>
      <p className={`mt-1 text-sm ${muted}`}>
        Recipes the Chief Cook has assigned to you, latest date first.
      </p>

      {error && <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}

      {loading ? (
        <p className={`py-8 text-center text-sm ${muted}`}>Loading assignments...</p>
      ) : assignments.length === 0 && !error ? (
        <p className={`py-8 text-center text-sm ${muted}`}>No assignments yet.</p>
      ) : (
        <div className="mt-5 space-y-3">
          {assignments.map((item) => {
            const published = recipes.some((r) => r.id === item.recipeId);

            return (
              <article
                key={item.id}
                className="rounded-xl border border-[#E9E1D5] p-4 dark:border-[#39352F]"
              >
                <div className="flex items-start justify-between gap-3">
                  <h4 className={heading}>{item.recipeTitle || "Untitled recipe"}</h4>
                  <span className={`text-xs font-semibold capitalize ${muted}`}>
                    {item.status || "assigned"}
                  </span>
                </div>
                <p className={`mt-2 text-sm ${muted}`}>
                  {item.assignmentDate || "No date"}, {item.shift || "No shift"}
                  {item.preparationTime && ` at ${item.preparationTime}`}
                </p>
                {item.notes && <p className={`mt-2 text-xs ${muted}`}>Notes: {item.notes}</p>}
                {item.status !== "cancelled" &&
                  (published ? (
                    <button
                      type="button"
                      onClick={() => onViewRecipe?.(item.recipeId)}
                      className="mt-3 text-xs font-semibold text-[#781F00] underline dark:text-[#E7A184]"
                    >
                      View recipe guide
                    </button>
                  ) : (
                    <p className={`mt-3 text-xs ${muted}`}>Recipe not currently published.</p>
                  ))}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}