
import { useState } from "react";
import RecipeForm from "./RecipeForm";

const panel =
  "rounded-2xl border border-[#E9E1D5] bg-white shadow-sm dark:border-[#39352F] dark:bg-[#24211D]";

const muted = "text-[#777168] dark:text-[#B9B0A5]";

export default function RecipeManager({
  recipes = [],
  materials = [],
  loading = false,
  error = "",
  saving = false,
  onCreate,
  onUpdate,
  onDelete,
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState(null);
  const [search, setSearch] = useState("");
  const [actionError, setActionError] = useState("");

  const filteredRecipes = recipes.filter((recipe) =>
    (recipe.title || "")
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  function openCreateForm() {
    setEditingRecipe(null);
    setActionError("");
    setShowForm(true);
  }

  function openEditForm(recipe) {
    setEditingRecipe(recipe);
    setActionError("");
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;
    setShowForm(false);
    setEditingRecipe(null);
    setActionError("");
  }

  async function handleSave(values) {
    setActionError("");

    try {
      if (editingRecipe) {
        await onUpdate?.(editingRecipe.id, values);
      } else {
        await onCreate?.(values);
      }

      setShowForm(false);
      setEditingRecipe(null);
    } catch (saveError) {
      setActionError(saveError.message || "Unable to save recipe.");
      throw saveError;
    }
  }

  async function handleDelete(recipe) {
    const confirmed = window.confirm(
      `Delete "${recipe.title || "this recipe"}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setActionError("");

    try {
      await onDelete?.(recipe.id);
    } catch (deleteError) {
      setActionError(
        deleteError.message || "Unable to delete this recipe."
      );
    }
  }

  return (
    <section className={`${panel} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🍲</span>
            <h3 className="text-lg font-bold text-[#3B261C] dark:text-[#F1E9DF]">
              Recipe Management
            </h3>
          </div>
          <p className={`mt-1 text-sm ${muted}`}>
            Create, publish, update and remove kitchen recipes.
          </p>
        </div>

        {!showForm && (
          <button
            type="button"
            onClick={openCreateForm}
            className="rounded-xl bg-[#781F00] px-4 py-3 text-xs font-semibold text-white hover:bg-[#5F1900] dark:bg-[#A64B2C] dark:hover:bg-[#873A20]"
          >
            + Create recipe
          </button>
        )}
      </div>

      {(error || actionError) && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {actionError || error}
        </div>
      )}

      {showForm ? (
        <div className="mt-6 rounded-xl border border-[#E9E1D5] p-4 dark:border-[#39352F]">
          <div className="mb-5">
            <h4 className="font-bold text-[#3B261C] dark:text-[#F1E9DF]">
              {editingRecipe ? "Edit recipe" : "Create a new recipe"}
            </h4>
            <p className={`mt-1 text-xs ${muted}`}>
              Recipe ingredients are based on approved materials.
            </p>
          </div>

          <RecipeForm
            key={editingRecipe?.id || "new-recipe"}
            initialRecipe={editingRecipe}
            materials={materials}
            saving={saving}
            onSubmit={handleSave}
            onCancel={closeForm}
          />
        </div>
      ) : (
        <>
          <div className="mt-5">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search recipes..."
              className="w-full rounded-xl border border-[#DED5C9] bg-[#FFFEFC] px-4 py-3 text-sm text-[#29251F] outline-none focus:border-[#781F00] dark:border-[#51483D] dark:bg-[#191713] dark:text-[#F2EDE5] dark:focus:border-[#E7A184]"
            />
          </div>

          {loading ? (
            <p className={`py-12 text-center text-sm ${muted}`}>
              Loading recipes...
            </p>
          ) : filteredRecipes.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#DCCDBA] bg-[#FAF7F1] px-5 py-10 text-center dark:border-[#51483D] dark:bg-[#191713]">
              <div className="text-3xl">📖</div>
              <h4 className="mt-3 font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
                {recipes.length === 0
                  ? "No recipes created yet"
                  : "No matching recipes"}
              </h4>
              <p className={`mt-2 text-sm ${muted}`}>
                {recipes.length === 0
                  ? "Create your first recipe to make it available to the kitchen."
                  : "Try another recipe name."}
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {filteredRecipes.map((recipe) => (
                <article
                  key={recipe.id}
                  className="rounded-xl border border-[#E9E1D5] p-4 dark:border-[#39352F]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                        {recipe.title || "Untitled recipe"}
                      </h4>
                      <p className={`mt-1 text-xs ${muted}`}>
                        Batch yield: {recipe.batchYield ?? "—"} portions
                      </p>
                    </div>

                    <span className="shrink-0 rounded-full bg-[#E5F3EC] px-2.5 py-1 text-[10px] font-bold text-[#17633E] dark:bg-[#203B2E] dark:text-[#9AD6B3]">
                      {recipe.status || "Published"}
                    </span>
                  </div>

                  <p className={`mt-3 text-xs ${muted}`}>
                    {recipe.ingredients?.length || 0} ingredients
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openEditForm(recipe)}
                      className="rounded-lg border border-[#DCCFBE] bg-[#FAF7F1] px-3 py-2 text-xs font-semibold text-[#781F00] hover:bg-[#F1E8DC] dark:border-[#51483D] dark:bg-[#302B25] dark:text-[#E7A184]"
                    >
                      Edit recipe
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(recipe)}
                      className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
