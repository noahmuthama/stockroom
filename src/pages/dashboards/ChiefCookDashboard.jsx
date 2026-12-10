import { useEffect, useMemo, useState } from "react";

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";

import { db } from "../../firebase/firebase";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";


import ChiefCookOverview from "../../components/chiefCook/ChiefCookOverview";
import CookDirectory from "../../components/chiefCook/CookDirectory";
import DailyRecipeAssignments from "../../components/chiefCook/DailyRecipeAssignments";
import DemandRequestManager from "../../components/chiefCook/DemandRequestManager";
import CookDirectMessages from "../../components/chiefCook/CookDirectMessages";
import RecipeManager from "../../components/chiefCook/RecipeManager";


const panel =
  "rounded-2xl border border-[#E9E1D5] bg-white shadow-sm dark:border-[#39352F] dark:bg-[#24211D]";

const muted = "text-[#777168] dark:text-[#B9B0A5]";

function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

function getNumber(data, fields) {
  for (const field of fields) {
    const value = Number(data?.[field]);

    if (
      data?.[field] !== undefined &&
      data?.[field] !== null &&
      data?.[field] !== "" &&
      Number.isFinite(value)
    ) {
      return value;
    }
  }

  return 0;
}

// Quantity actually received and approved on a delivery receipt item.
// Received quantities are checked before the generic "quantity" field.
function getMaterialQuantity(data) {
  return getNumber(data, [
    "acceptedQuantity",
    "approvedQuantity",
    "receivedQuantity",
    "quantityAccepted",
    "quantityReceived",
    "quantity",
    "amount",
  ]);
}

function getMaterialValue(data, quantity) {
  const totalValue = getNumber(data, [
    "linePayable",
    "lineTotal",
    "totalValue",
    "totalCost",
    "totalBuyingPrice",
    "totalPurchaseValue",
    "subtotal",
    "totalPrice",
  ]);

  if (totalValue > 0) return totalValue;

  const unitPrice = getNumber(data, [
    "agreedUnitPrice",
    "unitPrice",
    "buyingPrice",
    "unitBuyingPrice",
    "buyingPricePerUnit",
    "unitCost",
    "costPerUnit",
    "purchasePrice",
  ]);

  return quantity * unitPrice;
}

function formatMoney(value) {
  return `KSh ${Number(value || 0).toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function ChiefCookDashboard() {
  const { profile, user } = useAuth();

  const displayName = profile?.fullName || "Chief Cook";
  const userUid = user?.uid || profile?.uid;

  const [inventory, setInventory] = useState([]);
  const [inventoryLoading, setInventoryLoading] = useState(true);
  const [inventoryError, setInventoryError] = useState("");

  const [recipes, setRecipes] = useState([]);
  const [recipesLoading, setRecipesLoading] = useState(true);
  const [recipesError, setRecipesError] = useState("");

  const [cooks, setCooks] = useState([]);
  const [cooksLoading, setCooksLoading] = useState(true);
  const [cooksError, setCooksError] = useState("");

  const [assignments, setAssignments] = useState([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(true);
  const [assignmentSaving, setAssignmentSaving] = useState(false);
  const [assignmentError, setAssignmentError] = useState("");

  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportSaving, setReportSaving] = useState(false);
  const [reportError, setReportError] = useState("");

  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(true);
  const [messageSending, setMessageSending] = useState(false);
  const [messageError, setMessageError] = useState("");

  const [selectedCookUid, setSelectedCookUid] = useState("");

  // --------------------------------------------------
  // LIVE MANAGER-APPROVED FOOD MATERIALS
  // Source: deliveryReceipts
  // The query must filter on status == "approved" so it
  // satisfies the Firestore rule for Chief Cooks.
  // --------------------------------------------------

  useEffect(() => {
    const approvedReceiptsQuery = query(
      collection(db, "deliveryReceipts"),
      where("status", "==", "approved")
    );

    const unsubscribe = onSnapshot(
      approvedReceiptsQuery,
      (snapshot) => {
        const materials = [];

        snapshot.docs.forEach((receiptDoc) => {
          const receipt = receiptDoc.data();

          (receipt.items || []).forEach((item, index) => {
            materials.push({
              ...item,
              id: `${receiptDoc.id}_${index}`,
              receiptId: receiptDoc.id,
              receiptStatus: receipt.status,
            });
          });
        });

        setInventory(materials);
        setInventoryLoading(false);
        setInventoryError("");
      },
      (error) => {
        console.error("Approved food materials loading error:", error);
        setInventoryError(error.message);
        setInventoryLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  // --------------------------------------------------
  // COMBINE DUPLICATE MATERIALS
  // Same name + same unit = one material
  // --------------------------------------------------

  const availableMaterials = useMemo(() => {
    const grouped = new Map();

    inventory.forEach((item) => {
      const name =
        item.productName ||
        item.materialName ||
        item.name ||
        item.itemName ||
        "";

      const unit = item.unit || item.measurementUnit || "";

      if (!name.trim() || !unit.trim()) return;

      const quantity = getMaterialQuantity(item);

      // Only materials with a positive approved quantity can be selected.
      if (quantity <= 0) return;

      const key = `${normalize(name)}__${normalize(unit)}`;

      if (!grouped.has(key)) {
        grouped.set(key, {
          key,
          name: name.trim(),
          unit: unit.trim(),
          category: item.category || "Food material",
          quantity: 0,
          totalValue: 0,
          sourceRecords: 0,
        });
      }

      const material = grouped.get(key);

      material.quantity += quantity;
      material.totalValue += getMaterialValue(item, quantity);
      material.sourceRecords += 1;
    });

    return Array.from(grouped.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [inventory]);

  // --------------------------------------------------
  // MATERIALS IN THE SHAPE RecipeManager EXPECTS
  // --------------------------------------------------

  const recipeMaterials = useMemo(
    () =>
      availableMaterials.map((material) => ({
        inventoryKey: material.key,
        materialName: material.name,
        unit: material.unit,
      })),
    [availableMaterials]
  );

  // --------------------------------------------------
  // LIVE RECIPES (published + drafts, so drafts can be edited)
  // --------------------------------------------------

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "recipes"),
      (snapshot) => {
        const records = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setRecipes(records);
        setRecipesLoading(false);
        setRecipesError("");
      },
      (error) => {
        console.error("Recipe loading error:", error);
        setRecipesError(error.message);
        setRecipesLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  // --------------------------------------------------
  // LIVE APPROVED COOKS
  // --------------------------------------------------

  useEffect(() => {
    const cooksQuery = query(
      collection(db, "users"),
      where("role", "==", "cook"),
      where("status", "==", "approved")
    );

    const unsubscribe = onSnapshot(
      cooksQuery,
      (snapshot) => {
        const records = snapshot.docs.map((item) => ({
          uid: item.id,
          ...item.data(),
        }));

        setCooks(records);
        setCooksLoading(false);
        setCooksError("");
      },
      (error) => {
        console.error("Cook loading error:", error);
        setCooksError(error.message);
        setCooksLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  // --------------------------------------------------
  // LIVE ASSIGNMENTS
  // --------------------------------------------------

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "cookAssignments"),
      (snapshot) => {
        setAssignments(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );
        setAssignmentsLoading(false);
        setAssignmentError("");
      },
      (error) => {
        console.error("Assignments loading error:", error);
        setAssignmentError(error.message);
        setAssignmentsLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  // --------------------------------------------------
  // LIVE MEAL DEMAND REPORTS
  // --------------------------------------------------

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "mealDemandReports"),
      (snapshot) => {
        setReports(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );
        setReportsLoading(false);
        setReportError("");
      },
      (error) => {
        console.error("Demand requests loading error:", error);
        setReportError(error.message);
        setReportsLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  // --------------------------------------------------
  // LIVE PRIVATE MESSAGES (sent + received)
  // --------------------------------------------------

  useEffect(() => {
    if (!userUid) return;

    let sentMessages = [];
    let receivedMessages = [];

    const updateMessages = () => {
      const combined = new Map();

      [...sentMessages, ...receivedMessages].forEach((message) => {
        combined.set(message.id, message);
      });

      setMessages(
        Array.from(combined.values()).sort((a, b) => {
          const first = a.createdAt?.toMillis?.() || 0;
          const second = b.createdAt?.toMillis?.() || 0;
          return first - second;
        })
      );

      setMessagesLoading(false);
      setMessageError("");
    };

    const sentUnsubscribe = onSnapshot(
      query(
        collection(db, "cookMessages"),
        where("senderUid", "==", userUid)
      ),
      (snapshot) => {
        sentMessages = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));
        updateMessages();
      },
      (error) => {
        console.error("Sent messages loading error:", error);
        setMessageError(error.message);
        setMessagesLoading(false);
      }
    );

    const receivedUnsubscribe = onSnapshot(
      query(
        collection(db, "cookMessages"),
        where("recipientUid", "==", userUid)
      ),
      (snapshot) => {
        receivedMessages = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));
        updateMessages();
      },
      (error) => {
        console.error("Received messages loading error:", error);
        setMessageError(error.message);
        setMessagesLoading(false);
      }
    );

    return () => {
      sentUnsubscribe();
      receivedUnsubscribe();
    };
  }, [userUid]);

  // --------------------------------------------------
  // ACTION HANDLERS
  // --------------------------------------------------

  async function handleCreateRecipe(values) {
    await addDoc(collection(db, "recipes"), {
      ...values,
      status: "published",
      createdBy: userUid,
      createdByName: displayName,
      createdAt: serverTimestamp(),
    });
  }

  async function handleUpdateRecipe(recipeId, values) {
    await updateDoc(doc(db, "recipes", recipeId), {
      ...values,
      updatedAt: serverTimestamp(),
    });
  }

  async function handleDeleteRecipe(recipeId) {
    await deleteDoc(doc(db, "recipes", recipeId));
  }

  async function handleCreateAssignment(values) {
    setAssignmentSaving(true);
    setAssignmentError("");

    try {
      await addDoc(collection(db, "cookAssignments"), {
        ...values,
        createdBy: userUid,
        createdByName: displayName,
        status: "assigned",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      setAssignmentError(error.message);
    } finally {
      setAssignmentSaving(false);
    }
  }

  async function handleUpdateAssignment(assignmentId, values) {
    setAssignmentSaving(true);
    setAssignmentError("");

    try {
      await updateDoc(doc(db, "cookAssignments", assignmentId), {
        ...values,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      setAssignmentError(error.message);
    } finally {
      setAssignmentSaving(false);
    }
  }

  async function handleCancelAssignment(assignmentId) {
    setAssignmentSaving(true);
    setAssignmentError("");

    try {
      await updateDoc(doc(db, "cookAssignments", assignmentId), {
        status: "cancelled",
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      setAssignmentError(error.message);
    } finally {
      setAssignmentSaving(false);
    }
  }

  async function handleSaveRecommendation(reportId, recommendation) {
    setReportSaving(true);
    setReportError("");

    try {
      await updateDoc(doc(db, "mealDemandReports", reportId), {
        ...recommendation,
        chiefCookUpdatedAt: serverTimestamp(),
        chiefCookUid: userUid,
      });
    } catch (error) {
      setReportError(error.message);
    } finally {
      setReportSaving(false);
    }
  }

  async function handleSendMessage(cook, message) {
    if (!userUid || !cook?.uid || !message.trim()) return;

    setMessageSending(true);
    setMessageError("");

    try {
      await addDoc(collection(db, "cookMessages"), {
        senderUid: userUid,
        recipientUid: cook.uid,
        senderName: displayName,
        message: message.trim(),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      setMessageError(error.message);
    } finally {
      setMessageSending(false);
    }
  }

  return (
    <DashboardLayout
      role="chiefCook"
      title="Chief Cook Recipes"
    >
      <div className="space-y-6">

        {/* PROFILE */}
        <section className={`${panel} p-5`}>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F1E3D7] text-lg font-bold text-[#781F00] dark:bg-[#453126] dark:text-[#E7A184]">
              {displayName.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0">
              <p className="truncate font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                {displayName}
              </p>
              <p className={`text-xs ${muted}`}>
                Appointed Chief Cook
              </p>
            </div>
          </div>
        </section>

        {/* CHIEF COOK OVERVIEW */}
        <ChiefCookOverview
          cooks={cooks}
          recipes={recipes}
          assignments={assignments}
          reports={reports}
          loading={
            cooksLoading ||
            recipesLoading ||
            assignmentsLoading ||
            reportsLoading
          }
        />

        {/* COOK DIRECTORY */}
        <section className={`${panel} p-5 sm:p-6`}>
          <CookDirectory
            cooks={cooks}
            assignments={assignments}
            loading={cooksLoading}
            error={cooksError}
            selectedCookUid={selectedCookUid}
            onSelectCook={(cook) => setSelectedCookUid(cook.uid)}
          />
        </section>

        {/* DAILY RECIPE ASSIGNMENTS */}
        <section className={`${panel} p-5 sm:p-6`}>
          <DailyRecipeAssignments
            cooks={cooks}
            recipes={recipes}
            assignments={assignments}
            selectedCookUid={selectedCookUid}
            loading={cooksLoading || assignmentsLoading || recipesLoading}
            saving={assignmentSaving}
            error={assignmentError}
            onCreate={handleCreateAssignment}
            onUpdate={handleUpdateAssignment}
            onCancelAssignment={handleCancelAssignment}
          />
        </section>

        {/* COOK DEMAND REQUESTS */}
        <section className={`${panel} p-5 sm:p-6`}>
          <DemandRequestManager
            reports={reports}
            loading={reportsLoading}
            saving={reportSaving}
            error={reportError}
            onSaveRecommendation={handleSaveRecommendation}
          />
        </section>

        {/* PRIVATE COOK MESSAGES */}
        <section className={`${panel} p-5 sm:p-6`}>
          <CookDirectMessages
            cooks={cooks}
            messages={messages}
            currentUser={{ uid: userUid, fullName: displayName }}
            selectedCookUid={selectedCookUid}
            onSelectCook={(cook) => setSelectedCookUid(cook.uid)}
            onSendMessage={handleSendMessage}
            loading={messagesLoading || cooksLoading}
            sending={messageSending}
            error={messageError}
          />
        </section>

        {/* FOOD MATERIALS */}
        <section
          id="food-materials"
          className={`${panel} scroll-mt-24 p-5 sm:p-6`}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">📦</span>
                <h3 className="text-lg font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                  Food Materials Available
                </h3>
              </div>

              <p className={`mt-1 text-sm ${muted}`}>
                Live materials from delivery receipts that the Manager has
                approved. Duplicate names with matching units are combined.
              </p>
            </div>

            <span className="w-fit rounded-full bg-[#E5F3EC] px-3 py-1.5 text-xs font-semibold text-[#17633E] dark:bg-[#203B2E] dark:text-[#9AD6B3]">
              Approved deliveries
            </span>
          </div>

          {inventoryError && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
              Could not load approved food materials: {inventoryError}
            </div>
          )}

          {inventoryLoading ? (
            <div className={`py-12 text-center text-sm ${muted}`}>
              Loading food materials...
            </div>
          ) : availableMaterials.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#DCCDBA] bg-[#FAF7F1] px-5 py-10 text-center dark:border-[#51483D] dark:bg-[#191713]">
              <div className="text-3xl">🥕</div>
              <h4 className="mt-3 font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
                No approved food materials
              </h4>
              <p className={`mx-auto mt-2 max-w-md text-sm ${muted}`}>
                Materials will appear here once a Storekeeper has submitted
                a delivery receipt and the Manager has approved it.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-[#F7F2E9] p-4 dark:bg-[#302B25]">
                  <p className={`text-xs ${muted}`}>Unique materials</p>
                  <p className="mt-1 text-2xl font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                    {availableMaterials.length}
                  </p>
                </div>

                <div className="rounded-xl bg-[#F7F2E9] p-4 dark:bg-[#302B25]">
                  <p className={`text-xs ${muted}`}>Receipt items combined</p>
                  <p className="mt-1 text-2xl font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                    {availableMaterials.reduce(
                      (sum, item) => sum + item.sourceRecords,
                      0
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-[#F7F2E9] p-4 dark:bg-[#302B25]">
                  <p className={`text-xs ${muted}`}>Combined approved value</p>
                  <p className="mt-1 text-lg font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                    {formatMoney(
                      availableMaterials.reduce(
                        (sum, item) => sum + item.totalValue,
                        0
                      )
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-5 overflow-x-auto rounded-xl border border-[#E9E1D5] dark:border-[#39352F]">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="bg-[#F7F2E9] text-xs text-[#514438] dark:bg-[#302B25] dark:text-[#E9E1D5]">
                    <tr>
                      <th className="px-4 py-3">Material</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Approved quantity</th>
                      <th className="px-4 py-3">Combined value</th>
                      <th className="px-4 py-3">Receipt items</th>
                    </tr>
                  </thead>

                  <tbody>
                    {availableMaterials.map((material) => (
                      <tr
                        key={material.key}
                        className="border-t border-[#E9E1D5] dark:border-[#39352F]"
                      >
                        <td className="px-4 py-3 font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
                          {material.name}
                        </td>
                        <td className={`px-4 py-3 ${muted}`}>
                          {material.category}
                        </td>
                        <td className="px-4 py-3 font-semibold">
                          {material.quantity.toLocaleString()} {material.unit}
                        </td>
                        <td className="px-4 py-3">
                          {formatMoney(material.totalValue)}
                        </td>
                        <td className={`px-4 py-3 ${muted}`}>
                          {material.sourceRecords}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className={`mt-3 text-xs ${muted}`}>
                Quantities are the totals received and approved on delivery
                receipts. Creating a recipe does not deduct or change any
                stock.
              </p>
            </>
          )}
        </section>

        {/* RECIPE MANAGEMENT */}
        <section
          id="recipe-management"
          className={`${panel} scroll-mt-24 p-5 sm:p-6`}
        >
          <RecipeManager
            recipes={recipes}
            materials={recipeMaterials}
            loading={recipesLoading}
            error={recipesError}
            onCreate={handleCreateRecipe}
            onUpdate={handleUpdateRecipe}
            onDelete={handleDeleteRecipe}
          />
        </section>
      </div>
    </DashboardLayout>
  );
}