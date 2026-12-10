import { useEffect, useMemo, useState } from "react";

const panel =
  "rounded-2xl border border-[#E9E1D5] bg-white shadow-sm dark:border-[#39352F] dark:bg-[#24211D]";

const field =
  "w-full rounded-xl border border-[#DED5C9] bg-[#FFFEFC] px-4 py-3 text-sm text-[#29251F] outline-none transition focus:border-[#781F00] dark:border-[#51483D] dark:bg-[#191713] dark:text-[#F2EDE5] dark:focus:border-[#E7A184]";

const muted = "text-[#777168] dark:text-[#B9B0A5]";

function getLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatAssignmentDate(value) {
  if (!value) return "Date not set";

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return date.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getCookName(cook) {
  return cook?.fullName || cook?.name || "Unnamed Cook";
}

function getStatusStyle(status) {
  if (status === "cancelled") {
    return "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300";
  }

  return "bg-[#E5F3EC] text-[#17633E] dark:bg-[#203B2E] dark:text-[#9AD6B3]";
}

function createEmptyForm(selectedCookUid = "") {
  return {
    cookUid: selectedCookUid,
    recipeId: "",
    assignmentDate: getLocalDate(),
    shift: "Lunch",
    customShift: "",
    preparationTime: "",
    notes: "",
  };
}

export default function DailyRecipeAssignments({
  cooks = [],
  recipes = [],
  assignments = [],
  selectedCookUid = "",
  loading = false,
  saving = false,
  error = "",
  onCreate,
  onUpdate,
  onCancelAssignment,
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [form, setForm] = useState(() =>
    createEmptyForm(selectedCookUid)
  );
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [filterCookUid, setFilterCookUid] = useState(
    selectedCookUid
  );

  // Keep the list filter in sync with the selected Cook.
  // Depends only on selectedCookUid so opening/closing the form
  // never resets a filter the user chose manually.
  useEffect(() => {
    setFilterCookUid(selectedCookUid);
  }, [selectedCookUid]);

  // Keep the "create" form's Cook in sync, but never overwrite
  // a form that is currently open (create or edit).
  useEffect(() => {
    if (!showForm) {
      setForm((current) => ({
        ...current,
        cookUid: selectedCookUid,
      }));
    }
  }, [selectedCookUid, showForm]);

  const selectedRecipe = recipes.find(
    (recipe) => recipe.id === form.recipeId
  );

  const filteredAssignments = useMemo(() => {
    return assignments
      .filter((assignment) => {
        const matchesCook =
          !filterCookUid || assignment.cookUid === filterCookUid;

        const matchesDate =
          !filterDate || assignment.assignmentDate === filterDate;

        return matchesCook && matchesDate;
      })
      .sort((a, b) => {
        const dateCompare = (a.assignmentDate || "").localeCompare(
          b.assignmentDate || ""
        );

        if (dateCompare !== 0) return dateCompare;

        return (a.preparationTime || "").localeCompare(
          b.preparationTime || ""
        );
      });
  }, [assignments, filterCookUid, filterDate]);

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  function openCreateForm() {
    setEditingAssignment(null);
    setForm(createEmptyForm(selectedCookUid));
    setFormError("");
    setActionError("");
    setShowForm(true);
  }

  function openEditForm(assignment) {
    setEditingAssignment(assignment);

    const standardShifts = ["Breakfast", "Lunch", "Dinner"];
    const existingShift = assignment.shift || "Lunch";

    setForm({
      cookUid: assignment.cookUid || "",
      recipeId: assignment.recipeId || "",
      assignmentDate: assignment.assignmentDate || getLocalDate(),
      shift: standardShifts.includes(existingShift)
        ? existingShift
        : "Other",
      customShift: standardShifts.includes(existingShift)
        ? ""
        : existingShift,
      preparationTime: assignment.preparationTime || "",
      notes: assignment.notes || "",
    });

    setFormError("");
    setActionError("");
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingAssignment(null);
    setForm(createEmptyForm(selectedCookUid));
    setFormError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    setActionError("");

    if (!form.cookUid) {
      setFormError("Select a Cook.");
      return;
    }

    if (!form.recipeId) {
      setFormError("Select a recipe.");
      return;
    }

    if (!form.assignmentDate) {
      setFormError("Choose the assignment date.");
      return;
    }

    const cook = cooks.find(
      (item) => (item.uid || item.id) === form.cookUid
    );

    const recipe = recipes.find(
      (item) => item.id === form.recipeId
    );

    if (!cook || !recipe) {
      setFormError(
        "The selected Cook or recipe is no longer available."
      );
      return;
    }

    const shift =
      form.shift === "Other"
        ? form.customShift.trim()
        : form.shift;

    if (!shift) {
      setFormError("Enter the name of the shift.");
      return;
    }

    const payload = {
      cookUid: form.cookUid,
      cookName: getCookName(cook),
      recipeId: recipe.id,
      recipeTitle: recipe.title || "Untitled recipe",
      assignmentDate: form.assignmentDate,
      shift,
      preparationTime: form.preparationTime,
      notes: form.notes.trim(),
    };

    try {
      if (editingAssignment) {
        await onUpdate?.(editingAssignment.id, payload);
      } else {
        await onCreate?.(payload);
      }

      setShowForm(false);
      setEditingAssignment(null);
      setForm(createEmptyForm(selectedCookUid));
    } catch (submitError) {
      setFormError(
        submitError.message || "Unable to save this assignment."
      );
    }
  }

  async function handleCancelAssignment(assignment) {
    const confirmed = window.confirm(
      `Cancel ${assignment.recipeTitle || "this recipe assignment"} for ${assignment.cookName || "this Cook"}?`
    );

    if (!confirmed) return;

    setActionError("");

    try {
      await onCancelAssignment?.(assignment.id);
    } catch (cancelError) {
      setActionError(
        cancelError.message || "Unable to cancel this assignment."
      );
    }
  }

  return (
    <section className={`${panel} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">📅</span>
            <h3 className="text-lg font-bold text-[#3B261C] dark:text-[#F1E9DF]">
              Daily Recipe Assignments
            </h3>
          </div>

          <p className={`mt-1 text-sm ${muted}`}>
            Schedule multiple recipes for each Cook, on any date or shift.
          </p>
        </div>

        {!showForm && (
          <button
            type="button"
            onClick={openCreateForm}
            className="rounded-xl bg-[#781F00] px-4 py-3 text-xs font-semibold text-white hover:bg-[#5F1900] dark:bg-[#A64B2C] dark:hover:bg-[#873A20]"
          >
            + Assign recipe
          </button>
        )}
      </div>

      {(error || actionError) && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {actionError || error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-4 rounded-xl border border-[#E9E1D5] p-4 dark:border-[#39352F]"
        >
          <div>
            <h4 className="font-bold text-[#3B261C] dark:text-[#F1E9DF]">
              {editingAssignment
                ? "Edit recipe assignment"
                : "Create recipe assignment"}
            </h4>
            <p className={`mt-1 text-xs ${muted}`}>
              A Cook can receive several assignments on the same day.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-semibold">
                Assign to Cook
              </label>
              <select
                value={form.cookUid}
                onChange={(event) =>
                  updateField("cookUid", event.target.value)
                }
                className={field}
                required
              >
                <option value="">Select Cook</option>
                {cooks.map((cook) => {
                  const uid = cook.uid || cook.id;

                  return (
                    <option key={uid} value={uid}>
                      {getCookName(cook)}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold">
                Recipe
              </label>
              <select
                value={form.recipeId}
                onChange={(event) =>
                  updateField("recipeId", event.target.value)
                }
                className={field}
                required
              >
                <option value="">Select recipe</option>
                {recipes.map((recipe) => (
                  <option key={recipe.id} value={recipe.id}>
                    {recipe.title || "Untitled recipe"}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold">
                Assignment date
              </label>
              <input
                type="date"
                value={form.assignmentDate}
                onChange={(event) =>
                  updateField("assignmentDate", event.target.value)
                }
                className={field}
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold">
                Shift
              </label>
              <select
                value={form.shift}
                onChange={(event) =>
                  updateField("shift", event.target.value)
                }
                className={field}
              >
                <option>Breakfast</option>
                <option>Lunch</option>
                <option>Dinner</option>
                <option>Other</option>
              </select>
            </div>

            {form.shift === "Other" && (
              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-semibold">
                  Custom shift name
                </label>
                <input
                  value={form.customShift}
                  onChange={(event) =>
                    updateField("customShift", event.target.value)
                  }
                  placeholder="e.g. Special event"
                  className={field}
                  required
                />
              </div>
            )}

            <div>
              <label className="mb-2 block text-xs font-semibold">
                Preparation time
              </label>
              <input
                type="time"
                value={form.preparationTime}
                onChange={(event) =>
                  updateField("preparationTime", event.target.value)
                }
                className={field}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold">
                Assignment notes
              </label>
              <input
                value={form.notes}
                onChange={(event) =>
                  updateField("notes", event.target.value)
                }
                placeholder="Optional instructions"
                className={field}
              />
            </div>
          </div>

          {selectedRecipe && (
            <div className="rounded-xl bg-[#F7F2E9] p-3 dark:bg-[#302B25]">
              <p className="text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]">
                Selected recipe: {selectedRecipe.title}
              </p>
              <p className={`mt-1 text-xs ${muted}`}>
                Standard batch yield: {selectedRecipe.batchYield ?? "—"} portions
              </p>
            </div>
          )}

          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
              {formError}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={closeForm}
              disabled={saving}
              className="rounded-xl border border-[#DED5C9] px-4 py-3 text-sm font-semibold text-[#514438] hover:bg-[#F7F2E9] disabled:opacity-50 dark:border-[#51483D] dark:text-[#E9E1D5] dark:hover:bg-[#302B25]"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || cooks.length === 0 || recipes.length === 0}
              className="rounded-xl bg-[#781F00] px-5 py-3 text-sm font-semibold text-white hover:bg-[#5F1900] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#A64B2C] dark:hover:bg-[#873A20]"
            >
              {saving
                ? "Saving..."
                : editingAssignment
                  ? "Save changes"
                  : "Create assignment"}
            </button>
          </div>
        </form>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-xs font-semibold">
            Filter by Cook
          </label>
          <select
            value={filterCookUid}
            onChange={(event) => setFilterCookUid(event.target.value)}
            className={field}
          >
            <option value="">All Cooks</option>
            {cooks.map((cook) => {
              const uid = cook.uid || cook.id;

              return (
                <option key={uid} value={uid}>
                  {getCookName(cook)}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold">
            Filter by date
          </label>
          <input
            type="date"
            value={filterDate}
            onChange={(event) => setFilterDate(event.target.value)}
            className={field}
          />
        </div>
      </div>

      {loading ? (
        <p className={`py-12 text-center text-sm ${muted}`}>
          Loading assignments...
        </p>
      ) : filteredAssignments.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-[#DCCDBA] bg-[#FAF7F1] px-5 py-10 text-center dark:border-[#51483D] dark:bg-[#191713]">
          <div className="text-3xl">📋</div>
          <h4 className="mt-3 font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
            No assignments found
          </h4>
          <p className={`mt-2 text-sm ${muted}`}>
            Create an assignment or change your filters.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {filteredAssignments.map((assignment) => {
            const cancelled = assignment.status === "cancelled";

            return (
              <article
                key={assignment.id}
                className={`rounded-xl border p-4 ${
                  cancelled
                    ? "border-red-200 opacity-70 dark:border-red-900"
                    : "border-[#E9E1D5] dark:border-[#39352F]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                      {assignment.recipeTitle || "Untitled recipe"}
                    </h4>
                    <p className={`mt-1 text-xs ${muted}`}>
                      Assigned to {assignment.cookName || "Cook"}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${getStatusStyle(
                      assignment.status
                    )}`}
                  >
                    {cancelled ? "Cancelled" : "Assigned"}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#514438] dark:text-[#D8CFC3]">
                  <span>
                    <strong>Date:</strong>{" "}
                    {formatAssignmentDate(assignment.assignmentDate)}
                  </span>
                  <span>
                    <strong>Shift:</strong> {assignment.shift || "—"}
                  </span>
                  <span>
                    <strong>Time:</strong>{" "}
                    {assignment.preparationTime || "Not set"}
                  </span>
                </div>

                {assignment.notes?.trim() && (
                  <p className={`mt-3 text-xs leading-5 ${muted}`}>
                    <strong>Notes:</strong> {assignment.notes}
                  </p>
                )}

                {!cancelled && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E9E1D5] pt-3 dark:border-[#39352F]">
                    <button
                      type="button"
                      onClick={() => openEditForm(assignment)}
                      className="rounded-lg border border-[#DCCFBE] bg-[#FAF7F1] px-3 py-2 text-xs font-semibold text-[#781F00] hover:bg-[#F1E8DC] dark:border-[#51483D] dark:bg-[#302B25] dark:text-[#E7A184]"
                    >
                      Edit assignment
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCancelAssignment(assignment)}
                      className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      Cancel assignment
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}