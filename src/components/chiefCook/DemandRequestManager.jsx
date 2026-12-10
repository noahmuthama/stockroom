
import { useEffect, useMemo, useState } from "react";

const inputClass =
  "w-full rounded-xl border border-[#e5ddd2] bg-white px-3 py-2.5 text-sm text-[#352b23] outline-none focus:border-[#9a7655] dark:border-[#494137] dark:bg-[#29251f] dark:text-[#f3eadf]";

const labelClass =
  "mb-1.5 block text-xs font-semibold text-[#655e55] dark:text-[#c4b9aa]";

const cardClass =
  "rounded-2xl border border-[#e5ddd2] bg-white p-4 dark:border-[#494137] dark:bg-[#29251f]";

const mutedClass = "text-sm text-[#81766b] dark:text-[#b8aa99]";

function emptyRecommendation(report) {
  return {
    recommendedMealName: report?.recommendedMealName || report?.mealName || "",
    recommendedPortions:
      report?.recommendedPortions ?? report?.portionsRequested ?? "",
    chiefCookNote: report?.chiefCookNote || "",
    recommendedMaterials: Array.isArray(report?.recommendedMaterials)
      ? report.recommendedMaterials.map((item) => ({
          materialName: item.materialName || "",
          quantity: item.quantity ?? "",
          unit: item.unit || "",
          reason: item.reason || "",
        }))
      : [],
  };
}

function StatusBadge({ status }) {
  const styles = {
    pending:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    approved:
      "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    rejected:
      "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] ||
        "bg-stone-100 text-stone-700 dark:bg-stone-700 dark:text-stone-200"
      }`}
    >
      {status || "pending"}
    </span>
  );
}

export default function DemandRequestManager({
  reports = [],
  loading = false,
  saving = false,
  error = "",
  onSaveRecommendation,
}) {
  const [selectedId, setSelectedId] = useState("");
  const [form, setForm] = useState(() => emptyRecommendation(null));
  const [formError, setFormError] = useState("");

  const selectedReport = useMemo(
    () => reports.find((report) => report.id === selectedId) || null,
    [reports, selectedId]
  );

  useEffect(() => {
    if (!selectedId && reports.length) {
      setSelectedId(reports[0].id);
    }
  }, [reports, selectedId]);

  useEffect(() => {
    setForm(emptyRecommendation(selectedReport));
    setFormError("");
  }, [selectedReport]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const addMaterial = () => {
    setForm((current) => ({
      ...current,
      recommendedMaterials: [
        ...current.recommendedMaterials,
        { materialName: "", quantity: "", unit: "", reason: "" },
      ],
    }));
  };

  const updateMaterial = (index, field, value) => {
    setForm((current) => ({
      ...current,
      recommendedMaterials: current.recommendedMaterials.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeMaterial = (index) => {
    setForm((current) => ({
      ...current,
      recommendedMaterials: current.recommendedMaterials.filter(
        (_, i) => i !== index
      ),
    }));
  };

  const saveRecommendation = async () => {
    setFormError("");

    if (!selectedReport) return;

    if (!form.recommendedMealName.trim()) {
      setFormError("Enter the recommended meal.");
      return;
    }

    const portions = Number(form.recommendedPortions);

    if (!Number.isFinite(portions) || portions <= 0) {
      setFormError("Enter a valid recommended portion count.");
      return;
    }

    const materials = form.recommendedMaterials.map((item) => ({
      materialName: item.materialName.trim(),
      quantity: Number(item.quantity),
      unit: item.unit.trim(),
      reason: item.reason.trim(),
    }));

    if (
      materials.some(
        (item) =>
          !item.materialName ||
          !Number.isFinite(item.quantity) ||
          item.quantity <= 0 ||
          !item.unit
      )
    ) {
      setFormError(
        "Complete each material name, positive quantity and unit, or remove the incomplete row."
      );
      return;
    }

    if (typeof onSaveRecommendation !== "function") {
      setFormError("The recommendation save action is not connected yet.");
      return;
    }

    await onSaveRecommendation(selectedReport.id, {
      chiefCookRecommendation: true,
      recommendedMealName: form.recommendedMealName.trim(),
      recommendedPortions: portions,
      recommendedMaterials: materials,
      chiefCookNote: form.chiefCookNote.trim(),
    });
  };

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-[#352b23] dark:text-[#f3eadf]">
          Meal Demand Requests
        </h2>
        <p className={mutedClass}>
          Review Cook requests and prepare recommendations for the Manager.
          Recommendations do not approve requests or create purchase orders.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className={cardClass}>Loading meal requests...</div>
      ) : reports.length === 0 ? (
        <div className={cardClass}>
          <p className="font-semibold text-[#352b23] dark:text-[#f3eadf]">
            No meal requests yet
          </p>
          <p className={mutedClass}>
            New requests submitted by Cooks will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(240px,0.8fr)_minmax(0,1.5fr)]">
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#655e55] dark:text-[#c4b9aa]">
              Submitted requests ({reports.length})
            </h3>

            {reports.map((report) => (
              <button
                key={report.id}
                type="button"
                onClick={() => setSelectedId(report.id)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  selectedId === report.id
                    ? "border-[#9a7655] bg-[#f5eee5] dark:bg-[#3a3027]"
                    : "border-[#e5ddd2] bg-white hover:border-[#b99a7b] dark:border-[#494137] dark:bg-[#29251f]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-[#352b23] dark:text-[#f3eadf]">
                    {report.mealName || "Meal request"}
                  </p>
                  <StatusBadge status={report.status} />
                </div>
                <p className={`mt-1 ${mutedClass}`}>
                  {report.cookName || "Cook"} · {report.portionsRequested || 0}{" "}
                  portions
                </p>
                <p className={`mt-1 ${mutedClass}`}>
                  Shift: {report.shift || "Not specified"}
                </p>
                {report.chiefCookRecommendation && (
                  <p className="mt-2 text-xs font-semibold text-[#8b6849] dark:text-[#d6b38f]">
                    Recommendation added
                  </p>
                )}
              </button>
            ))}
          </div>

          <div className={cardClass}>
            {!selectedReport ? (
              <p className={mutedClass}>Select a request to review.</p>
            ) : (
              <div className="space-y-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-[#352b23] dark:text-[#f3eadf]">
                      Original Cook Request
                    </h3>
                    <StatusBadge status={selectedReport.status} />
                  </div>
                  <div className="mt-3 rounded-xl bg-[#f7f3ed] p-3 dark:bg-[#211e1a]">
                    <p className="text-sm font-semibold text-[#352b23] dark:text-[#f3eadf]">
                      {selectedReport.mealName}
                    </p>
                    <p className={mutedClass}>
                      Requested by: {selectedReport.cookName || "Cook"}
                    </p>
                    <p className={mutedClass}>
                      Portions: {selectedReport.portionsRequested}
                    </p>
                    <p className={mutedClass}>
                      Shift: {selectedReport.shift || "Not specified"}
                    </p>
                    {selectedReport.reason && (
                      <p className="mt-2 text-sm text-[#655e55] dark:text-[#c4b9aa]">
                        Reason: {selectedReport.reason}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <h3 className="font-bold text-[#352b23] dark:text-[#f3eadf]">
                      Chief Cook Recommendation
                    </h3>
                    <p className={mutedClass}>
                      Suggest an adjustment for the Manager to consider.
                    </p>
                  </div>

                  <div>
                    <label className={labelClass}>Recommended meal</label>
                    <input
                      className={inputClass}
                      value={form.recommendedMealName}
                      onChange={(e) =>
                        updateField("recommendedMealName", e.target.value)
                      }
                      placeholder="Recommended meal"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Recommended portions</label>
                    <input
                      className={inputClass}
                      type="number"
                      min="1"
                      value={form.recommendedPortions}
                      onChange={(e) =>
                        updateField("recommendedPortions", e.target.value)
                      }
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label className={labelClass}>Materials to consider</label>
                      <button
                        type="button"
                        onClick={addMaterial}
                        className="rounded-lg bg-[#eee3d6] px-3 py-2 text-xs font-bold text-[#654a34] dark:bg-[#45382d] dark:text-[#f0d8bd]"
                      >
                        + Add material
                      </button>
                    </div>

                    {form.recommendedMaterials.map((item, index) => (
                      <div
                        key={index}
                        className="space-y-2 rounded-xl border border-[#e5ddd2] p-3 dark:border-[#494137]"
                      >
                        <input
                          className={inputClass}
                          value={item.materialName}
                          onChange={(e) =>
                            updateMaterial(index, "materialName", e.target.value)
                          }
                          placeholder="Material name"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            className={inputClass}
                            type="number"
                            min="0.01"
                            step="any"
                            value={item.quantity}
                            onChange={(e) =>
                              updateMaterial(index, "quantity", e.target.value)
                            }
                            placeholder="Quantity"
                          />
                          <input
                            className={inputClass}
                            value={item.unit}
                            onChange={(e) =>
                              updateMaterial(index, "unit", e.target.value)
                            }
                            placeholder="Unit (kg, litres...)"
                          />
                        </div>
                        <input
                          className={inputClass}
                          value={item.reason}
                          onChange={(e) =>
                            updateMaterial(index, "reason", e.target.value)
                          }
                          placeholder="Reason / usage (optional)"
                        />
                        <button
                          type="button"
                          onClick={() => removeMaterial(index)}
                          className="text-xs font-semibold text-red-600 dark:text-red-400"
                        >
                          Remove material
                        </button>
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className={labelClass}>Note to Manager</label>
                    <textarea
                      className={inputClass}
                      rows={3}
                      value={form.chiefCookNote}
                      onChange={(e) =>
                        updateField("chiefCookNote", e.target.value)
                      }
                      placeholder="Explain why you recommend this adjustment..."
                    />
                  </div>

                  {formError && (
                    <p className="text-sm text-red-600 dark:text-red-400">
                      {formError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={saveRecommendation}
                    disabled={saving}
                    className="w-full rounded-xl bg-[#76563b] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#62452e] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save Recommendation"}
                  </button>

                  <p className={mutedClass}>
                    Saving a recommendation does not change the request's
                    Manager-controlled status.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
