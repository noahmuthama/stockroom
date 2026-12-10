
import { useEffect, useState } from "react";

const field =
  "w-full rounded-xl border border-[#DED5C9] bg-[#FFFEFC] px-4 py-3 text-sm text-[#29251F] outline-none transition focus:border-[#781F00] dark:border-[#51483D] dark:bg-[#191713] dark:text-[#F2EDE5] dark:focus:border-[#E7A184]";

const muted = "text-[#777168] dark:text-[#B9B0A5]";

function emptyIngredient() {
  return {
    inventoryKey: "",
    materialName: "",
    amount: "",
    unit: "",
  };
}

export default function RecipeForm({
  initialRecipe = null,
  materials = [],
  onSubmit,
  onCancel,
  saving = false,
}) {
  const [title, setTitle] = useState("");
  const [batchYield, setBatchYield] = useState("");
  const [ingredients, setIngredients] = useState([emptyIngredient()]);
  const [preparationInstructions, setPreparationInstructions] =
    useState("");
  const [error, setError] = useState("");

  const isEditing = Boolean(initialRecipe);

  useEffect(() => {
    if (initialRecipe) {
      setTitle(initialRecipe.title || "");
      setBatchYield(String(initialRecipe.batchYield ?? ""));
      setIngredients(
        initialRecipe.ingredients?.length
          ? initialRecipe.ingredients.map((item) => ({
              inventoryKey: item.inventoryKey || "",
              materialName: item.materialName || "",
              amount: String(item.amount ?? ""),
              unit: item.unit || "",
            }))
          : [emptyIngredient()]
      );
      setPreparationInstructions(
        initialRecipe.preparationInstructions || ""
      );
    } else {
      setTitle("");
      setBatchYield("");
      setIngredients([emptyIngredient()]);
      setPreparationInstructions("");
    }

    setError("");
  }, [initialRecipe]);

  function updateIngredient(index, changes) {
    setIngredients((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...changes } : item
      )
    );
  }

  function selectMaterial(index, inventoryKey) {
    const material = materials.find(
      (item) => item.inventoryKey === inventoryKey
    );

    updateIngredient(index, {
      inventoryKey: material?.inventoryKey || "",
      materialName: material?.materialName || "",
      unit: material?.unit || "",
    });
  }

  function addIngredient() {
    setIngredients((current) => [...current, emptyIngredient()]);
  }

  function removeIngredient(index) {
    setIngredients((current) =>
      current.length === 1
        ? [emptyIngredient()]
        : current.filter((_, itemIndex) => itemIndex !== index)
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const cleanTitle = title.trim();
    const yieldValue = Number(batchYield);

    const cleanIngredients = ingredients
      .filter((item) => item.materialName && Number(item.amount) > 0)
      .map((item) => ({
        inventoryKey: item.inventoryKey,
        materialName: item.materialName,
        amount: Number(item.amount),
        unit: item.unit,
      }));

    if (!cleanTitle) {
      setError("Enter a recipe name.");
      return;
    }

    if (!Number.isFinite(yieldValue) || yieldValue <= 0) {
      setError("Batch yield must be greater than zero.");
      return;
    }

    if (cleanIngredients.length === 0) {
      setError("Add at least one ingredient with a valid quantity.");
      return;
    }

    if (!preparationInstructions.trim()) {
      setError("Enter the preparation instructions.");
      return;
    }

    try {
      await onSubmit?.({
        title: cleanTitle,
        batchYield: yieldValue,
        ingredients: cleanIngredients,
        preparationInstructions: preparationInstructions.trim(),
      });
    } catch (submitError) {
      setError(submitError.message || "Could not save this recipe.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="mb-2 block text-xs font-semibold">
          Recipe name
        </label>
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="e.g. Beef stew"
          className={field}
          required
        />
      </div>

      <div>
        <label className="mb-2 block text-xs font-semibold">
          Standard batch yield (portions)
        </label>
        <input
          type="number"
          min="1"
          step="1"
          value={batchYield}
          onChange={(event) => setBatchYield(event.target.value)}
          placeholder="e.g. 30"
          className={field}
          required
        />
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-[#3B261C] dark:text-[#F1E9DF]">
              Ingredients
            </h4>
            <p className={`mt-1 text-xs ${muted}`}>
              Select approved materials and enter the quantity per batch.
            </p>
          </div>

          <button
            type="button"
            onClick={addIngredient}
            className="rounded-lg bg-[#F1E8DC] px-3 py-2 text-xs font-semibold text-[#781F00] hover:bg-[#E8D9C6] dark:bg-[#352820] dark:text-[#E7A184]"
          >
            + Add ingredient
          </button>
        </div>

        <div className="space-y-3">
          {ingredients.map((ingredient, index) => (
            <div
              key={index}
              className="rounded-xl border border-[#E9E1D5] p-3 dark:border-[#39352F]"
            >
              <div className="grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-6">
                  <label className="mb-2 block text-xs font-semibold">
                    Material
                  </label>
                  <select
                    value={ingredient.inventoryKey}
                    onChange={(event) =>
                      selectMaterial(index, event.target.value)
                    }
                    className={field}
                  >
                    <option value="">Select material</option>
                    {materials.map((material) => (
                      <option
                        key={material.inventoryKey}
                        value={material.inventoryKey}
                      >
                        {material.materialName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="mb-2 block text-xs font-semibold">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    value={ingredient.amount}
                    onChange={(event) =>
                      updateIngredient(index, {
                        amount: event.target.value,
                      })
                    }
                    placeholder="Amount"
                    className={field}
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="mb-2 block text-xs font-semibold">
                    Unit
                  </label>
                  <input
                    value={ingredient.unit}
                    readOnly
                    placeholder="Unit"
                    className={`${field} opacity-75`}
                  />
                </div>
              </div>

              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeIngredient(index)}
                  className="text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
                >
                  Remove ingredient
                </button>
              </div>
            </div>
          ))}
        </div>

        {materials.length === 0 && (
          <p className="mt-3 rounded-lg bg-[#FFF0D8] p-3 text-xs text-[#8C4A00] dark:bg-[#50350F] dark:text-[#FFCA83]">
            No approved materials are currently available to add.
          </p>
        )}
      </div>

      <div>
        <label className="mb-2 block text-xs font-semibold">
          Preparation instructions
        </label>
        <textarea
          rows={6}
          value={preparationInstructions}
          onChange={(event) =>
            setPreparationInstructions(event.target.value)
          }
          placeholder="Describe the preparation steps..."
          className={field}
          required
        />
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="rounded-xl border border-[#DED5C9] px-4 py-3 text-sm font-semibold text-[#514438] hover:bg-[#F7F2E9] disabled:opacity-50 dark:border-[#51483D] dark:text-[#E9E1D5] dark:hover:bg-[#302B25]"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={saving || materials.length === 0}
          className="rounded-xl bg-[#781F00] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#5F1900] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#A64B2C] dark:hover:bg-[#873A20]"
        >
          {saving
            ? "Saving..."
            : isEditing
              ? "Save recipe changes"
              : "Publish recipe"}
        </button>
      </div>
    </form>
  );
}
