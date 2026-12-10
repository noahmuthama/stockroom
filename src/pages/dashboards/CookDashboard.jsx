import { useEffect, useMemo, useState } from "react";

import {
  addDoc,
  collection,
  onSnapshot,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../../firebase/firebase";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import CookAssignments from "../../components/cook/CookAssignments";
import CookChiefMessages from "../../components/cook/CookChiefMessages";

const panel =
  "rounded-2xl border border-[#E9E1D5] bg-white shadow-sm dark:border-[#39352F] dark:bg-[#24211D]";

const muted = "text-[#777168] dark:text-[#B9B0A5]";

const field =
  "w-full rounded-xl border border-[#DED5C9] bg-[#FFFEFC] px-4 py-3 text-sm text-[#29251F] outline-none transition focus:border-[#781F00] dark:border-[#51483D] dark:bg-[#191713] dark:text-[#F2EDE5] dark:focus:border-[#E7A184]";

const REPORT_STATUS = {
  pending: {
    label: "Pending",
    style:
      "bg-[#FFF0D8] text-[#8C4A00] dark:bg-[#50350F] dark:text-[#FFCA83]",
  },
  approved: {
    label: "Approved",
    style:
      "bg-[#E5F3EC] text-[#17633E] dark:bg-[#203B2E] dark:text-[#9AD6B3]",
  },
  rejected: {
    label: "Rejected",
    style:
      "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  },
};

function getReportStatus(status) {
  return (
    REPORT_STATUS[status] || {
      label: status || "Unknown",
      style:
        "bg-[#F1E8DC] text-[#781F00] dark:bg-[#352820] dark:text-[#E7A184]",
    }
  );
}

function formatReportDate(value) {
  // A report that was just saved has no server timestamp yet.
  if (!value) return "Just now";

  if (typeof value.toDate === "function") {
    return value.toDate().toLocaleString();
  }

  return String(value);
}

export default function CookDashboard() {
  const { profile, user } = useAuth();

  const [search, setSearch] = useState("");
  const [dish, setDish] = useState("");
  const [portions, setPortions] = useState("");
  const [shift, setShift] = useState("Lunch");
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");
  const [submittingDemand, setSubmittingDemand] = useState(false);

  const [myReports, setMyReports] = useState([]);
  const [myReportsLoading, setMyReportsLoading] = useState(true);
  const [myReportsError, setMyReportsError] = useState("");

  const [recipes, setRecipes] = useState([]);
  const [recipesLoading, setRecipesLoading] = useState(true);
  const [recipesError, setRecipesError] = useState("");
  const [selectedRecipeId, setSelectedRecipeId] = useState("");

  const displayName = profile?.fullName || "Cook";

  // --------------------------------------------------
  // LIVE PUBLISHED RECIPES
  // Source: the shared "recipes" collection written by the
  // Chief Cook. The query filters on status == "published"
  // so it satisfies the Firestore rule for Cooks.
  // --------------------------------------------------

  useEffect(() => {
    const publishedRecipesQuery = query(
      collection(db, "recipes"),
      where("status", "==", "published")
    );

    const unsubscribe = onSnapshot(
      publishedRecipesQuery,
      (snapshot) => {
        const publishedRecipes = snapshot.docs.map((recipeDoc) => ({
          id: recipeDoc.id,
          ...recipeDoc.data(),
        }));

        setRecipes(publishedRecipes);

        // Keep the current selection only while that recipe is still
        // published; otherwise fall back to the first one (or none).
        setSelectedRecipeId((currentId) => {
          if (publishedRecipes.some((recipe) => recipe.id === currentId)) {
            return currentId;
          }

          return publishedRecipes[0]?.id || "";
        });

        setRecipesError("");
        setRecipesLoading(false);
      },
      (error) => {
        console.error("Published recipes error:", error);
        setRecipesError(
          "Unable to load published meals. Please check your access or connection."
        );
        setRecipesLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // --------------------------------------------------
  // LIVE LIST OF THIS COOK'S DEMAND REPORTS
  // The query filters on the signed-in Cook's own UID, so it
  // matches a Firestore rule that lets a Cook read only
  // their own reports.
  // --------------------------------------------------

  useEffect(() => {
    if (!user?.uid) {
      setMyReports([]);
      setMyReportsLoading(false);
      return undefined;
    }

    setMyReportsLoading(true);

    const myReportsQuery = query(
      collection(db, "mealDemandReports"),
      where("cookUid", "==", user.uid)
    );

    const unsubscribe = onSnapshot(
      myReportsQuery,
      (snapshot) => {
        const records = snapshot.docs.map((reportDoc) => ({
          id: reportDoc.id,
          ...reportDoc.data(),
        }));

        // Newest first. Sorted here so no composite index is needed.
        // A report still waiting for its server timestamp is newest.
        records.sort((a, b) => {
          const aTime = a.createdAt?.toMillis?.() ?? Number.MAX_SAFE_INTEGER;
          const bTime = b.createdAt?.toMillis?.() ?? Number.MAX_SAFE_INTEGER;

          return bTime - aTime;
        });

        setMyReports(records);
        setMyReportsError("");
        setMyReportsLoading(false);
      },
      (error) => {
        console.error("Demand reports error:", error);
        setMyReportsError(
          error.code === "permission-denied"
            ? "Access denied. Your account cannot read demand reports yet."
            : "Unable to load your demand reports. Please check your connection."
        );
        setMyReportsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  const selectedRecipe = useMemo(
    () => recipes.find((recipe) => recipe.id === selectedRecipeId) || null,
    [recipes, selectedRecipeId]
  );

  const filteredRecipes = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    if (!searchValue) return recipes;

    return recipes.filter((recipe) =>
      recipe.title?.toLowerCase().includes(searchValue)
    );
  }, [recipes, search]);

  function showNotice(type, text) {
    setNoticeType(type);
    setNotice(text);
  }

  async function handleDemandSubmit(event) {
    event.preventDefault();

    // Prevent duplicate submissions while a report is being saved.
    if (submittingDemand) return;

    setNotice("");

    if (!user?.uid) {
      showNotice(
        "error",
        "Your account could not be verified. Please sign in again."
      );
      return;
    }

    const mealName = dish.trim();
    const portionsValue = Number(portions);

    if (!mealName) {
      showNotice("error", "Enter the meal or dish requested.");
      return;
    }

    if (!Number.isInteger(portionsValue) || portionsValue <= 0) {
      showNotice(
        "error",
        "Portions requested must be a whole number greater than zero."
      );
      return;
    }

    setSubmittingDemand(true);

    try {
      await addDoc(collection(db, "mealDemandReports"), {
        mealName,
        portionsRequested: portionsValue,
        shift,
        reason: reason.trim(),
        cookUid: user.uid,
        cookName: profile?.fullName || "Cook",
        status: "pending",
        managerNote: "",
        createdAt: serverTimestamp(),
      });

      showNotice(
        "success",
        "Demand report submitted. The Manager will review it."
      );

      setDish("");
      setPortions("");
      setShift("Lunch");
      setReason("");
    } catch (error) {
      console.error("Demand report submission error:", error);

      showNotice(
        "error",
        error.code === "permission-denied"
          ? "Permission denied. Your Firestore rules must allow approved Cooks to create demand reports."
          : error.message || "Could not submit the demand report."
      );
    } finally {
      setSubmittingDemand(false);
    }
  }

  return (
    <DashboardLayout
      role="cook"
      title="Cook Kitchen & Meal Availability"
    >
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">

        {/* MAIN WORKSPACE */}
        <div className="space-y-6 xl:col-span-8">
          <CookAssignments
  userUid={user?.uid}
  recipes={recipes}
  onViewRecipe={(id) => {
    setSelectedRecipeId(id);
    document
      .getElementById("recipe-example")
      ?.scrollIntoView({ behavior: "smooth" });
  }}
/>

          {/* PUBLISHED MEALS */}
          <section id="cookable" className={`${panel} scroll-mt-24 p-5 sm:p-6`}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl">🍲</span>
                  <h3 className="text-lg font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                    Published Meals
                  </h3>
                </div>

                <p className={`mt-1 text-sm ${muted}`}>
                  Meals with recipes published by the Chief Cook. Select a
                  meal to view its preparation guide.
                </p>
              </div>

              <span className="w-fit rounded-full bg-[#E5F3EC] px-3 py-1.5 text-xs font-semibold text-[#17633E] dark:bg-[#203B2E] dark:text-[#9AD6B3]">
                Published recipes
              </span>
            </div>

            <div className="mt-5">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search meals..."
                className={field}
              />
            </div>

            {recipesError && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                {recipesError}
              </div>
            )}

            <div className="mt-5">
              {recipesLoading ? (
                <div className={`py-12 text-center text-sm ${muted}`}>
                  Loading published meals...
                </div>
              ) : recipes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DCCDBA] bg-[#FAF7F1] px-5 py-12 text-center dark:border-[#51483D] dark:bg-[#191713]">
                  <div className="text-3xl">🍽️</div>

                  <h4 className="mt-3 font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
                    No published meals yet
                  </h4>

                  <p className={`mx-auto mt-2 max-w-md text-sm leading-6 ${muted}`}>
                    When the Chief Cook publishes a recipe, it will appear
                    here with its ingredients and preparation instructions.
                  </p>
                </div>
              ) : filteredRecipes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DCCDBA] bg-[#FAF7F1] px-5 py-12 text-center dark:border-[#51483D] dark:bg-[#191713]">
                  <div className="text-3xl">🔍</div>

                  <h4 className="mt-3 font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
                    No matching meals
                  </h4>

                  <p className={`mx-auto mt-2 max-w-md text-sm leading-6 ${muted}`}>
                    Try a different meal name.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {filteredRecipes.map((recipe) => {
                    const isSelected = recipe.id === selectedRecipeId;

                    return (
                      <article
                        key={recipe.id}
                        className={`rounded-xl border p-4 transition ${
                          isSelected
                            ? "border-[#781F00] bg-[#FAF3E8] dark:border-[#E7A184] dark:bg-[#352820]"
                            : "border-[#E9E1D5] dark:border-[#39352F]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                            {recipe.title || "Untitled meal"}
                          </h4>

                          {isSelected && (
                            <span className="shrink-0 rounded-full bg-[#781F00] px-2 py-1 text-[10px] font-semibold text-white dark:bg-[#A64B2C]">
                              Viewing
                            </span>
                          )}
                        </div>

                        <p className={`mt-2 text-sm ${muted}`}>
                          Standard batch yield: {recipe.batchYield ?? "—"} portions
                        </p>

                        <button
                          type="button"
                          onClick={() => setSelectedRecipeId(recipe.id)}
                          aria-pressed={isSelected}
                          className={`mt-4 w-full rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                            isSelected
                              ? "border border-[#781F00] text-[#781F00] dark:border-[#E7A184] dark:text-[#E7A184]"
                              : "bg-[#781F00] text-white hover:bg-[#5F1900] dark:bg-[#A64B2C] dark:hover:bg-[#873A20]"
                          }`}
                        >
                          {isSelected ? "Selected recipe" : "View recipe guide"}
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* RECIPE GUIDE */}
          <section
            id="recipe-example"
            className={`${panel} scroll-mt-24 p-5 sm:p-6`}
          >
            <div className="flex items-center gap-2">
              <span className="text-xl">📖</span>
              <h3 className="text-lg font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                Recipe Guide
              </h3>
            </div>

            <p className={`mt-1 text-sm ${muted}`}>
              Follow the published kitchen recipes and preparation instructions.
            </p>

            {!selectedRecipe ? (
              <div className="mt-5 rounded-xl border border-dashed border-[#DCCDBA] bg-[#FAF7F1] px-5 py-10 text-center dark:border-[#51483D] dark:bg-[#191713]">
                <div className="text-3xl">📋</div>

                <h4 className="mt-3 font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
                  No recipe selected
                </h4>

                <p className={`mx-auto mt-2 max-w-md text-sm leading-6 ${muted}`}>
                  Select a published meal to view its preparation guide.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-xl font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                      {selectedRecipe.title || "Untitled meal"}
                    </h4>

                    <p className={`mt-1 text-sm ${muted}`}>
                      Standard batch yield:{" "}
                      <strong className="text-[#3B261C] dark:text-[#F1E9DF]">
                        {selectedRecipe.batchYield ?? "—"} portions
                      </strong>
                    </p>
                  </div>

                  <span className="rounded-full bg-[#E5F3EC] px-3 py-1.5 text-xs font-semibold text-[#17633E] dark:bg-[#203B2E] dark:text-[#9AD6B3]">
                    Published
                  </span>
                </div>

                <div>
                  <h5 className="mb-3 text-sm font-bold text-[#514438] dark:text-[#E9E1D5]">
                    Required ingredients (per batch)
                  </h5>

                  {selectedRecipe.ingredients?.length > 0 ? (
                    <div className="space-y-2">
                      {selectedRecipe.ingredients.map((ingredient, index) => (
                        <div
                          key={`${ingredient.inventoryKey || ingredient.materialName}-${index}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#E9E1D5] p-3 dark:border-[#39352F]"
                        >
                          <span className="text-sm text-[#29251F] dark:text-[#F2EDE5]">
                            {ingredient.materialName || "Unnamed ingredient"}
                          </span>

                          <span className="text-sm font-semibold text-[#781F00] dark:text-[#E7A184]">
                            {ingredient.amount} {ingredient.unit}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className={`text-sm ${muted}`}>
                      No ingredients have been listed for this recipe.
                    </p>
                  )}
                </div>

                <div>
                  <h5 className="mb-3 text-sm font-bold text-[#514438] dark:text-[#E9E1D5]">
                    Preparation instructions
                  </h5>

                  {selectedRecipe.preparationInstructions?.trim() ? (
                    <div className="whitespace-pre-wrap rounded-xl border border-[#E9E1D5] p-4 text-sm leading-7 text-[#51483D] dark:border-[#39352F] dark:text-[#D8CFC3]">
                      {selectedRecipe.preparationInstructions}
                    </div>
                  ) : (
                    <p className={muted}>
                      The Chief Cook has not added preparation instructions to this recipe yet.
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-6 xl:col-span-4">

          {/* COOK PROFILE */}
          <section className={`${panel} p-5`}>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F1E3D7] text-lg font-bold text-[#781F00] dark:bg-[#453126] dark:text-[#E7A184]">
                {displayName.charAt(0).toUpperCase()}
              </div>

              <div className="min-w-0">
                <p className="truncate font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                  {displayName}
                </p>
                <p className={`text-xs ${muted}`}>Kitchen Cook</p>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-[#F7F2E9] p-3 dark:bg-[#302B25]">
              <p className="text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]">
                Your workspace
              </p>
              <p className={`mt-1 text-xs leading-5 ${muted}`}>
                Check meal availability, follow recipes and report additional
                meal demand.
              </p>
            </div>
          </section>

          {/* ON-DEMAND REPORT */}
          <section
            id="demand"
            className={`${panel} scroll-mt-24 p-5 sm:p-6`}
          >
            <div className="flex items-center gap-2">
              <span className="text-xl">📝</span>
              <h3 className="text-lg font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                Report On-Demand Meals
              </h3>
            </div>

            <p className={`mt-2 text-sm leading-6 ${muted}`}>
              Report additional meal demand to the Manager.
            </p>

            <form onSubmit={handleDemandSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-2 block text-xs font-semibold">
                  Meal or dish requested
                </label>

                <input
                  required
                  value={dish}
                  onChange={(event) => setDish(event.target.value)}
                  placeholder="Enter meal name"
                  className={field}
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold">
                  Portions requested
                </label>

                <input
                  required
                  type="number"
                  min="1"
                  value={portions}
                  onChange={(event) => setPortions(event.target.value)}
                  placeholder="e.g. 20"
                  className={field}
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold">
                  Kitchen shift
                </label>

                <select
                  value={shift}
                  onChange={(event) => setShift(event.target.value)}
                  className={field}
                >
                  <option>Lunch</option>
                  <option>Dinner</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold">
                  Reason (optional)
                </label>

                <textarea
                  rows="3"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Explain why additional portions or meals are needed..."
                  className={field}
                />
              </div>

              {notice && (
                <div
                  className={`rounded-xl border p-3 text-xs leading-5 ${
                    noticeType === "error"
                      ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                      : "border-[#DCCDBA] bg-[#FAF3E8] text-[#694A2B] dark:border-[#594438] dark:bg-[#352820] dark:text-[#E7C4A2]"
                  }`}
                >
                  {notice}
                </div>
              )}

              <button
                type="submit"
                disabled={submittingDemand}
                className="w-full rounded-xl bg-[#781F00] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#5F1900] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#A64B2C] dark:hover:bg-[#873A20]"
              >
                {submittingDemand ? "Submitting report..." : "Submit Demand Report"}
              </button>

              <p className={`text-center text-[11px] leading-5 ${muted}`}>
                Reports go to the Manager for review. Submitting a report
                does not change stock or create a purchase order.
              </p>
            </form>
          </section>

          {/* MY DEMAND REPORTS */}
          <section
            id="my-demand-reports"
            className={`${panel} scroll-mt-24 p-5 sm:p-6`}
          >
            <div className="flex items-center gap-2">
              <span className="text-xl">📋</span>
              <h3 className="text-lg font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                My Demand Reports
              </h3>
            </div>

            <p className={`mt-2 text-sm leading-6 ${muted}`}>
              Reports you have submitted and the Manager&apos;s decisions.
            </p>

            {myReportsError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                {myReportsError}
              </div>
            )}

            {myReportsLoading ? (
              <p className={`py-10 text-center text-sm ${muted}`}>
                Loading your reports...
              </p>
            ) : myReports.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-[#DCCDBA] bg-[#FAF7F1] px-5 py-8 text-center dark:border-[#51483D] dark:bg-[#191713]">
                <div className="text-3xl">🗒️</div>

                <h4 className="mt-3 font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
                  No demand reports yet
                </h4>

                <p className={`mx-auto mt-2 max-w-md text-sm leading-6 ${muted}`}>
                  Reports you submit will appear here with their status.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {myReports.map((report) => {
                  const status = getReportStatus(report.status);

                  return (
                    <article
                      key={report.id}
                      className="rounded-xl border border-[#E9E1D5] p-4 dark:border-[#39352F]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                          {report.mealName || "Unnamed meal"}
                        </h4>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${status.style}`}
                        >
                          {status.label}
                        </span>
                      </div>

                      <p className={`mt-2 text-sm ${muted}`}>
                        {report.portionsRequested} portions · {report.shift}
                      </p>

                      <p className="mt-1 text-[11px] text-[#A18F7D]">
                        Submitted: {formatReportDate(report.createdAt)}
                      </p>

                      {report.reason?.trim() && (
                        <p className={`mt-3 text-xs leading-5 ${muted}`}>
                          <span className="font-semibold text-[#514438] dark:text-[#E9E1D5]">
                            Reason:
                          </span>{" "}
                          {report.reason}
                        </p>
                      )}

                      {report.managerNote?.trim() && (
                        <div className="mt-3 rounded-lg bg-[#F1E8DC] p-3 text-xs text-[#514438] dark:bg-[#352820] dark:text-[#E9E1D5]">
                          <p className="font-semibold">Manager note</p>
                          <p className="mt-1 leading-5">{report.managerNote}</p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

                   {/* KITCHEN MESSAGES */}
          <CookChiefMessages
            userUid={user?.uid}
            displayName={displayName}
            recipes={recipes}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}