import { useEffect, useMemo, useState } from "react";

import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  writeBatch,
  runTransaction,
  updateDoc,
} from "firebase/firestore";

import { db } from "../../firebase/firebase";
import { useAuth } from "../../context/AuthContext";
import DashboardLayout from "../../components/DashboardLayout";

// --------------------------------------------------
// SHARED COMPONENTS
// --------------------------------------------------

function EmptyState({ title, description }) {
  return (
    <div className="rounded-xl border border-dashed border-[#DCCFBE] bg-[#FAF7F1] px-5 py-8 text-center dark:border-[#494239] dark:bg-[#25221E]">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#EEE5D9] text-xl text-[#781F00] dark:bg-[#3A2C25] dark:text-[#E7A184]">
        ◇
      </div>

      <h4 className="text-sm font-semibold text-[#514438] dark:text-[#E9E1D5]">
        {title}
      </h4>

      <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-[#82776B] dark:text-[#AAA197]">
        {description}
      </p>
    </div>
  );
}

function SectionHeading({ title, description }) {
  return (
    <div className="mb-5">
      <h3 className="font-serif text-lg font-bold text-[#3B261C] dark:text-[#F1E9DF]">
        {title}
      </h3>

      <p className="mt-1 text-sm text-[#82776B] dark:text-[#AAA197]">
        {description}
      </p>
    </div>
  );
}

function StaffButton({
  children,
  onClick,
  disabled,
  variant = "primary",
}) {
  const styles = {
    primary: "bg-[#781F00] text-white hover:bg-[#5F1900]",
    success: "bg-[#006A63] text-white hover:bg-[#00534E]",
    danger: "bg-red-700 text-white hover:bg-red-800",
    neutral:
      "border border-[#DCCFBE] bg-[#FAF7F1] text-[#514438] hover:bg-[#EEE5D9] dark:border-[#494239] dark:bg-[#302B25] dark:text-[#E9E1D5]",
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]}`}
    >
      {children}
    </button>
  );
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  if (typeof value.toDate === "function") {
    return value.toDate().toLocaleString();
  }

  if (value instanceof Date) {
    return value.toLocaleString();
  }

  return String(value);
}

function getName(person) {
  return (
    person?.fullName ||
    person?.["full Name"] ||
    person?.name ||
    person?.email ||
    "Unknown user"
  );
}

function getManagerName(profile) {
  return (
    profile?.fullName ||
    profile?.["full Name"] ||
    profile?.name ||
    profile?.email ||
    "Manager"
  );
}

function PendingRegistrationCard({
  person,
  busyUid,
  onApprove,
  onReject,
}) {
  const roleLabel =
    person.role === "supplier" ? "Supplier" : "Cook";

  return (
    <div className="rounded-xl border border-[#E9E1D5] p-4 dark:border-[#494239]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-[#3B261C] dark:text-[#F1E9DF]">
            {getName(person)}
          </p>

          <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
            {person.email || "No email provided"}
          </p>

          <p className="mt-1 text-[11px] text-[#A18F7D]">
            Registered: {formatDate(person.createdAt)}
          </p>
        </div>

        <span className="rounded-full bg-[#F1E8DC] px-3 py-1 text-[10px] font-bold text-[#781F00] dark:bg-[#352820] dark:text-[#E7A184]">
          {roleLabel}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <StaffButton
          variant="success"
          disabled={!!busyUid}
          onClick={() => onApprove(person)}
        >
          {busyUid === person.uid ? "Processing..." : "Approve"}
        </StaffButton>

        <StaffButton
          variant="danger"
          disabled={!!busyUid}
          onClick={() => onReject(person)}
        >
          Reject
        </StaffButton>
      </div>
    </div>
  );
}

// --------------------------------------------------
// SUPPLIER CARD
// --------------------------------------------------

function SupplierCard({
  person,
  storekeepers,
  busyUid,
  onAssignStorekeeper,
  onSuspend,
  onRestore,
}) {
  const assignedStorekeeper = storekeepers.find(
    (item) => item.uid === person.assignedStorekeeperUid
  );

  const suspended = person.status === "suspended";

  return (
    <div className="rounded-xl border border-[#E9E1D5] p-4 dark:border-[#494239]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-[#3B261C] dark:text-[#F1E9DF]">
            {getName(person)}
          </p>

          <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
            {person.email || "No email provided"}
          </p>

          <p className="mt-1 text-[11px] text-[#A18F7D]">
            Supplier account
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-[10px] font-bold ${
            suspended
              ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
              : "bg-[#E0F0E9] text-[#006A63] dark:bg-[#203B34] dark:text-[#83D3C4]"
          }`}
        >
          {suspended ? "Suspended" : "Approved"}
        </span>
      </div>

      <div className="mt-5 rounded-xl bg-[#FAF7F1] p-3 dark:bg-[#29251F]">
        <p className="text-xs font-bold text-[#514438] dark:text-[#E9E1D5]">
          Assigned Storekeeper
        </p>

        {assignedStorekeeper ? (
          <div className="mt-2">
            <p className="text-sm font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
              {getName(assignedStorekeeper)}
            </p>

            <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
              {assignedStorekeeper.email || "No email provided"}
            </p>
          </div>
        ) : person.assignedStorekeeperUid ? (
          <div className="mt-2">
            <p className="text-sm font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
              {person.assignedStorekeeperName || "Previously assigned Storekeeper"}
            </p>

            <p className="mt-1 text-xs text-[#A66A16]">
              Storekeeper is not currently available in the approved staff list.
            </p>
          </div>
        ) : (
          <p className="mt-2 text-xs text-[#A66A16]">
            No Storekeeper assigned yet.
          </p>
        )}

        <div className="mt-3">
          <label
            htmlFor={`storekeeper-${person.uid}`}
            className="mb-2 block text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]"
          >
            Assign or change Storekeeper
          </label>

          <select
            id={`storekeeper-${person.uid}`}
            value={person.assignedStorekeeperUid || ""}
            disabled={!!busyUid || suspended}
            onChange={(event) =>
              onAssignStorekeeper(person, event.target.value)
            }
            className="w-full rounded-lg border border-[#DCCFBE] bg-white px-3 py-2.5 text-xs text-[#514438] outline-none focus:border-[#781F00] disabled:opacity-50 dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#E9E1D5]"
          >
            <option value="">Unassign Storekeeper</option>

            {storekeepers.map((storekeeper) => (
              <option
                key={storekeeper.uid}
                value={storekeeper.uid}
              >
                {getName(storekeeper)}
              </option>
            ))}
          </select>

          {storekeepers.length === 0 && (
            <p className="mt-2 text-[11px] text-[#A66A16]">
              No approved Storekeepers are currently available.
            </p>
          )}

          {suspended && (
            <p className="mt-2 text-[11px] text-red-600 dark:text-red-300">
              Restore this Supplier before changing their assignment.
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {suspended ? (
          <StaffButton
            variant="success"
            disabled={!!busyUid}
            onClick={() => onRestore(person)}
          >
            Restore Supplier
          </StaffButton>
        ) : (
          <StaffButton
            variant="danger"
            disabled={!!busyUid}
            onClick={() => onSuspend(person)}
          >
            Suspend Supplier
          </StaffButton>
        )}

        <a
          href={`mailto:${person.email || ""}`}
          className="rounded-lg border border-[#DCCFBE] bg-[#FAF7F1] px-3 py-2 text-xs font-semibold text-[#514438] hover:bg-[#EEE5D9] dark:border-[#494239] dark:bg-[#302B25] dark:text-[#E9E1D5]"
        >
          Email Supplier
        </a>
      </div>

      {busyUid === person.uid && (
        <p className="mt-3 text-xs text-[#A66A16]">
          Updating Supplier record...
        </p>
      )}
    </div>
  );
}

// --------------------------------------------------
// AUDIT CARD
// --------------------------------------------------

function AuditCard({ record }) {
  const actionLabels = {
    cook_approved: "Approved Cook registration",
    cook_rejected: "Rejected Cook registration",
    chief_cook_promoted: "Appointed Chief Cook",
    chief_cook_revoked: "Revoked Chief Cook role",
    supplier_approved: "Approved Supplier registration",
    supplier_rejected: "Rejected Supplier registration",
    supplier_suspended: "Suspended Supplier",
    supplier_restored: "Restored Supplier",
    supplier_storekeeper_assigned: "Assigned Storekeeper to Supplier",
    supplier_storekeeper_reassigned: "Changed Supplier's Storekeeper",
    supplier_storekeeper_unassigned: "Removed Supplier's Storekeeper",
  };

  const assignmentAction = [
    "supplier_storekeeper_assigned",
    "supplier_storekeeper_reassigned",
    "supplier_storekeeper_unassigned",
  ].includes(record.action);

  return (
    <div className="rounded-xl border border-[#E9E1D5] p-4 dark:border-[#494239]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
            {actionLabels[record.action] || record.action || "Staff update"}
          </p>

          <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
            {record.targetName || "Target user"}
            {record.targetEmail ? ` · ${record.targetEmail}` : ""}
          </p>
        </div>

        <span className="text-[10px] text-[#A18F7D]">
          {formatDate(record.createdAt)}
        </span>
      </div>

      <p className="mt-2 text-xs text-[#82776B] dark:text-[#AAA197]">
        Performed by: {record.actorName || "Manager"}
      </p>

      {assignmentAction && (
        <div className="mt-3 rounded-lg bg-[#FAF7F1] p-3 text-xs dark:bg-[#29251F]">
          <p className="text-[#82776B] dark:text-[#AAA197]">
            Previous Storekeeper:{" "}
            <span className="font-semibold text-[#514438] dark:text-[#E9E1D5]">
              {record.previousStorekeeperName || "None"}
            </span>
          </p>

          <p className="mt-1 text-[#82776B] dark:text-[#AAA197]">
            New Storekeeper:{" "}
            <span className="font-semibold text-[#514438] dark:text-[#E9E1D5]">
              {record.newStorekeeperName || "None"}
            </span>
          </p>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// SUPPLIER MARKETPLACE
// --------------------------------------------------

function SupplierMarketplace({
  suppliers,
  manager,
  managerName,
}) {
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");

  const [selectedSupplierUid, setSelectedSupplierUid] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  const [quantities, setQuantities] = useState({});
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState("");
  const [deliveryLocation, setDeliveryLocation] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  // Listen to supplier catalogue in real time.
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "supplierProducts"),
      (snapshot) => {
        const records = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setProducts(records);
        setProductsLoading(false);
        setProductsError("");
      },
      (error) => {
        console.error("Marketplace products listener failed:", error);
        setProductsError(error.message);
        setProductsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const selectedSupplier = suppliers.find(
    (supplier) => supplier.uid === selectedSupplierUid
  );

  const supplierProducts = useMemo(() => {
    return products.filter(
      (product) =>
        product.supplierUid === selectedSupplierUid &&
        product.isActive === true &&
        product.availability === "available" &&
        Number(product.availableQuantity) > 0
    );
  }, [products, selectedSupplierUid]);

  const categories = useMemo(() => {
    return [
      ...new Set(
        supplierProducts
          .map((product) => product.category)
          .filter(Boolean)
      ),
    ].sort();
  }, [supplierProducts]);

  const filteredProducts = useMemo(() => {
    return supplierProducts.filter((product) => {
      const matchesSearch = (product.productName || "")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesCategory =
        category === "all" || product.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [supplierProducts, search, category]);

  const selectedLines = useMemo(() => {
    return supplierProducts
      .filter((product) => Number(quantities[product.id]) > 0)
      .map((product) => {
        const quantity = Number(quantities[product.id]);
        const unitPrice = Number(product.unitPrice);

        return {
          productId: product.id,
          productName: product.productName,
          category: product.category || "",
          unit: product.unit || "",
          quantity,
          unitPrice,
          lineTotal: quantity * unitPrice,
          supplierUid: product.supplierUid,
        };
      });
  }, [supplierProducts, quantities]);

  const orderTotal = selectedLines.reduce(
    (total, line) => total + line.lineTotal,
    0
  );

  function updateQuantity(product, value) {
    const quantity = value === "" ? "" : Number(value);

    if (
      quantity !== "" &&
      (!Number.isFinite(quantity) ||
        quantity < 0 ||
        quantity > Number(product.availableQuantity))
    ) {
      return;
    }

    setQuantities((current) => ({
      ...current,
      [product.id]: quantity,
    }));
  }

  function selectSupplier(uid) {
    setSelectedSupplierUid(uid);
    setQuantities({});
    setSearch("");
    setCategory("all");
    setMessage("");
  }

  async function submitOrder() {
    if (!manager?.uid) {
      setMessage("Unable to identify the signed-in Manager.");
      return;
    }

    if (!selectedSupplier) {
      setMessage("Select a Supplier first.");
      return;
    }

    if (selectedLines.length === 0) {
      setMessage("Add at least one product quantity to your order.");
      return;
    }

    if (!expectedDeliveryDate) {
      setMessage("Enter the expected delivery date.");
      return;
    }

    if (!deliveryLocation.trim()) {
      setMessage("Enter the delivery location.");
      return;
    }

    if (
      expectedDeliveryDate <
      new Date().toLocaleDateString("en-CA")
    ) {
      setMessage("Expected delivery date cannot be in the past.");
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const orderRef = doc(collection(db, "purchaseOrders"));

      await runTransaction(db, async (transaction) => {
        // Recheck every product against its latest Firestore record.
        const latestProducts = [];

        for (const line of selectedLines) {
          const productRef = doc(
            db,
            "supplierProducts",
            line.productId
          );

          const productSnapshot = await transaction.get(productRef);

          if (!productSnapshot.exists()) {
            throw new Error(
              `${line.productName} is no longer available.`
            );
          }

          const latest = productSnapshot.data();

          if (
            latest.supplierUid !== selectedSupplier.uid ||
            latest.isActive !== true ||
            latest.availability !== "available"
          ) {
            throw new Error(
              `${line.productName} is no longer available from this Supplier.`
            );
          }

          const available = Number(latest.availableQuantity);

          if (
            !Number.isFinite(available) ||
            line.quantity <= 0 ||
            line.quantity > available
          ) {
            throw new Error(
              `${line.productName}: only ${available} ${latest.unit || ""} remain available. Please adjust the quantity.`
            );
          }

          const currentPrice = Number(latest.unitPrice);
          const minimumOrder = Number(latest.minimumOrder || 0);

          if (
            !Number.isFinite(currentPrice) ||
            currentPrice <= 0
          ) {
            throw new Error(
              `${line.productName} has an invalid current price.`
            );
          }

          // Do not silently submit at a different price.
          if (currentPrice !== line.unitPrice) {
            throw new Error(
              `The price of ${line.productName} has changed. Refresh the Marketplace and review your order.`
            );
          }

          // Enforce the Supplier's minimum order.
          if (line.quantity < minimumOrder) {
            throw new Error(
              `${line.productName} requires a minimum order of ${minimumOrder} ${latest.unit || ""}.`
            );
          }

          latestProducts.push({
            productRef,
            latest,
            quantity: line.quantity,
            unitPrice: currentPrice,
          });
        }

        const finalLines = latestProducts.map((item) => ({
          productId: item.productRef.id,
          productName: item.latest.productName,
          category: item.latest.category || "",
          unit: item.latest.unit || "",
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal: item.quantity * item.unitPrice,
        }));

        const finalTotal = finalLines.reduce(
          (total, line) => total + line.lineTotal,
          0
        );

        // Reserve the ordered quantities immediately.
        latestProducts.forEach((item) => {
          transaction.update(item.productRef, {
            availableQuantity:
              Number(item.latest.availableQuantity) -
              item.quantity,
            updatedAt: serverTimestamp(),
          });
        });

        // One order belongs to one Supplier.
        transaction.set(orderRef, {
          supplierUid: selectedSupplier.uid,
          supplierName: getName(selectedSupplier),
          supplierEmail: selectedSupplier.email || "",

          managerUid: manager.uid,
          managerName: managerName,

          items: finalLines,
          totalAmount: finalTotal,
          currency: "KES",

          expectedDeliveryDate,
          deliveryLocation: deliveryLocation.trim(),

          status: "pending_supplier",
          supplierResponse: null,

          assignedStorekeeperUid: null,
          assignedStorekeeperName: null,

          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      setMessage(
        `Purchase order submitted successfully. Order reference: ${orderRef.id}`
      );

      setQuantities({});
      setExpectedDeliveryDate("");
      setDeliveryLocation("");
    } catch (error) {
      console.error("Purchase order submission failed:", error);
      setMessage(`Order failed: ${error.message}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="supplier-marketplace"
      className="mt-6 scroll-mt-24 rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm sm:p-6 dark:border-[#39352F] dark:bg-[#211F1B]"
    >
      <SectionHeading
        title="Supplier Marketplace"
        description="Browse live Supplier products, compare prices and create a separate purchase order for each Supplier."
      />

      {message && (
        <div className="mb-4 rounded-lg bg-[#F1E8DC] p-3 text-sm text-[#514438] dark:bg-[#352820] dark:text-[#E9E1D5]">
          {message}
        </div>
      )}

      {productsError && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          Could not load Supplier products: {productsError}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]">
            Select approved Supplier
          </label>

          <select
            value={selectedSupplierUid}
            onChange={(event) => selectSupplier(event.target.value)}
            className="w-full rounded-lg border border-[#DCCFBE] bg-white px-3 py-3 text-sm text-[#514438] outline-none focus:border-[#781F00] dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#E9E1D5]"
          >
            <option value="">Choose a Supplier</option>

            {suppliers.map((supplier) => (
              <option key={supplier.uid} value={supplier.uid}>
                {getName(supplier)}
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-xl bg-[#FAF7F1] p-3 dark:bg-[#29251F]">
          <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
            Selected Supplier
          </p>

          <p className="mt-1 text-sm font-bold text-[#3B261C] dark:text-[#F1E9DF]">
            {selectedSupplier
              ? getName(selectedSupplier)
              : "No Supplier selected"}
          </p>

          {selectedSupplier?.email && (
            <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
              {selectedSupplier.email}
            </p>
          )}
        </div>
      </div>

      {selectedSupplier && (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products..."
              className="w-full rounded-lg border border-[#DCCFBE] bg-white px-3 py-3 text-sm text-[#514438] outline-none focus:border-[#781F00] dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#E9E1D5]"
            />

            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="w-full rounded-lg border border-[#DCCFBE] bg-white px-3 py-3 text-sm text-[#514438] outline-none dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#E9E1D5]"
            >
              <option value="all">All categories</option>

              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-5">
            <h4 className="mb-3 text-sm font-bold text-[#514438] dark:text-[#E9E1D5]">
              Available products
            </h4>

            {productsLoading ? (
              <EmptyState
                title="Loading Supplier catalogue"
                description="Retrieving live products from Firestore."
              />
            ) : supplierProducts.length === 0 ? (
              <EmptyState
                title="No available products"
                description="This Supplier has not published any active products with available stock."
              />
            ) : filteredProducts.length === 0 ? (
              <EmptyState
                title="No matching products"
                description="Try another product name or category."
              />
            ) : (
              <div className="space-y-3">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    className="grid gap-3 rounded-xl border border-[#E9E1D5] p-4 dark:border-[#494239] sm:grid-cols-[1fr_130px_130px]"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                        {product.productName}
                      </p>

                      <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
                        {product.category} · {product.unit}
                      </p>

                      <p className="mt-2 text-xs text-[#006A63] dark:text-[#83D3C4]">
                        Available: {product.availableQuantity}{" "}
                        {product.unit}
                      </p>

                      <p className="mt-1 text-sm font-semibold text-[#514438] dark:text-[#E9E1D5]">
                        KSh {Number(product.unitPrice).toLocaleString()} / {product.unit}
                      </p>

                      {Number(product.minimumOrder) > 0 && (
                        <p className="mt-1 text-[11px] text-[#82776B] dark:text-[#AAA197]">
                          Minimum order: {product.minimumOrder}{" "}
                          {product.unit}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]">
                        Quantity ({product.unit})
                      </label>

                      <input
                        type="number"
                        min={product.minimumOrder || 0}
                        max={product.availableQuantity}
                        step="any"
                        value={quantities[product.id] ?? ""}
                        onChange={(event) =>
                          updateQuantity(product, event.target.value)
                        }
                        placeholder="0"
                        className="w-full rounded-lg border border-[#DCCFBE] bg-white px-3 py-2.5 text-sm text-[#514438] outline-none focus:border-[#781F00] dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#E9E1D5]"
                      />
                    </div>

                    <div className="sm:text-right">
                      <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
                        Line total
                      </p>

                      <p className="mt-2 text-base font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                        KSh{" "}
                        {(
                          Number(quantities[product.id] || 0) *
                          Number(product.unitPrice)
                        ).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-7 rounded-xl border border-[#E9E1D5] p-4 dark:border-[#494239]">
            <h4 className="text-sm font-bold text-[#3B261C] dark:text-[#F1E9DF]">
              New purchase order
            </h4>

            {selectedLines.length === 0 ? (
              <p className="mt-3 text-xs text-[#82776B] dark:text-[#AAA197]">
                Select quantities above to build your order.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[550px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E9E1D5] text-[#82776B] dark:border-[#494239] dark:text-[#AAA197]">
                      <th className="py-3 pr-3">Product</th>
                      <th className="py-3 pr-3">Quantity</th>
                      <th className="py-3 pr-3">Unit price</th>
                      <th className="py-3 text-right">Total</th>
                    </tr>
                  </thead>

                  <tbody>
                    {selectedLines.map((line) => (
                      <tr
                        key={line.productId}
                        className="border-b border-[#E9E1D5] dark:border-[#494239]"
                      >
                        <td className="py-3 pr-3 font-semibold text-[#514438] dark:text-[#E9E1D5]">
                          {line.productName}
                        </td>

                        <td className="py-3 pr-3">
                          {line.quantity} {line.unit}
                        </td>

                        <td className="py-3 pr-3">
                          KSh {line.unitPrice.toLocaleString()}
                        </td>

                        <td className="py-3 text-right font-semibold">
                          KSh {line.lineTotal.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]">
                  Expected delivery date
                </label>

                <input
                  type="date"
                  min={new Date().toLocaleDateString("en-CA")}
                  value={expectedDeliveryDate}
                  onChange={(event) =>
                    setExpectedDeliveryDate(event.target.value)
                  }
                  className="w-full rounded-lg border border-[#DCCFBE] bg-white px-3 py-3 text-sm text-[#514438] dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#E9E1D5]"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]">
                  Delivery location
                </label>

                <input
                  type="text"
                  value={deliveryLocation}
                  onChange={(event) =>
                    setDeliveryLocation(event.target.value)
                  }
                  placeholder="e.g. Main Kitchen Store"
                  className="w-full rounded-lg border border-[#DCCFBE] bg-white px-3 py-3 text-sm text-[#514438] dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#E9E1D5]"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#E9E1D5] pt-5 dark:border-[#494239]">
              <div>
                <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
                  Order total
                </p>

                <p className="mt-1 font-mono text-2xl font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                  KSh {orderTotal.toLocaleString()}
                </p>
              </div>

              <StaffButton
                disabled={
                  submitting ||
                  selectedLines.length === 0 ||
                  !expectedDeliveryDate ||
                  !deliveryLocation.trim()
                }
                onClick={submitOrder}
              >
                {submitting ? "Submitting order..." : "Submit Purchase Order"}
              </StaffButton>
            </div>

            <p className="mt-3 text-[11px] leading-5 text-[#82776B] dark:text-[#AAA197]">
              Submitting reserves the selected quantities from the Supplier's
              available catalogue. Each Supplier receives a separate order.
            </p>
          </div>
        </>
      )}

      {!selectedSupplier && suppliers.length === 0 && (
        <EmptyState
          title="No approved Suppliers"
          description="Approve a Supplier before creating a purchase order."
        />
      )}
    </section>
  );
}

// --------------------------------------------------
// RECEIPT HELPERS (SHARED BY PURCHASE ORDERS AND RECEIPTS)
// --------------------------------------------------

const RECEIPT_STATUS = {
  submitted: {
    label: "Awaiting review",
    style:
      "bg-[#FFF0D8] text-[#8C4A00] dark:bg-[#50350F] dark:text-[#FFCA83]",
  },
  approved: {
    label: "Approved",
    style:
      "bg-[#E0F0E9] text-[#006A63] dark:bg-[#203B34] dark:text-[#83D3C4]",
  },
  queried: {
    label: "Queried",
    style:
      "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  },
};

function getReceiptStatus(status) {
  return (
    RECEIPT_STATUS[status] || {
      label: status || "Unknown",
      style:
        "bg-[#F1E8DC] text-[#781F00] dark:bg-[#352820] dark:text-[#E7A184]",
    }
  );
}

function getReceiptTimestamp(receipt) {
  return receipt?.submittedAt || receipt?.createdAt || null;
}

function getReceiptMillis(receipt) {
  return getReceiptTimestamp(receipt)?.toMillis?.() || 0;
}

function toNumberOrNull(value) {
  if (value === undefined || value === null || value === "") return null;

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

function formatQuantity(value) {
  const number = toNumberOrNull(value);

  if (number === null) return "—";

  return number.toLocaleString(undefined, {
    maximumFractionDigits: 3,
  });
}

function formatMoney(value) {
  const number = toNumberOrNull(value);

  if (number === null) return "—";

  return `KSh ${number.toLocaleString()}`;
}

function sameProduct(a, b) {
  if (a?.productId && b?.productId) {
    return a.productId === b.productId;
  }

  const nameA = String(a?.productName || "").trim().toLowerCase();
  const nameB = String(b?.productName || "").trim().toLowerCase();

  return !!nameA && nameA === nameB;
}

// Compares what was ordered with what the Storekeeper reports as received.
// Never assumes ordered === received.
function buildComparison(receipt, order) {
  const receivedItems = Array.isArray(receipt?.items) ? receipt.items : [];
  const orderedItems = Array.isArray(order?.items) ? order.items : [];

  const rows = receivedItems.map((item, index) => {
    const ordered = order
      ? orderedItems.find((candidate) => sameProduct(item, candidate))
      : null;

    const receivedQty = toNumberOrNull(
      item.quantityReceived ?? item.receivedQuantity ?? item.quantity
    );

    const orderedQty = ordered ? toNumberOrNull(ordered.quantity) : null;

    const unitPrice = toNumberOrNull(
      item.unitPrice ?? item.agreedUnitPrice
    );

    const explicitTotal = toNumberOrNull(item.lineTotal);

    const lineTotal =
      explicitTotal !== null
        ? explicitTotal
        : unitPrice !== null && receivedQty !== null
          ? unitPrice * receivedQty
          : null;

    return {
      key: item.productId || `${item.productName || "item"}-${index}`,
      name: item.productName || ordered?.productName || "Unnamed product",
      unit: item.unit || ordered?.unit || "",
      hasOrder: !!order,
      matched: !!ordered,
      orderedQty,
      receivedQty,
      unitPrice,
      lineTotal,
      missing: false,
      diff:
        orderedQty !== null && receivedQty !== null
          ? receivedQty - orderedQty
          : null,
    };
  });

  // Ordered products that do not appear on the receipt at all.
  const missingRows = orderedItems
    .filter(
      (ordered) =>
        !receivedItems.some((item) => sameProduct(item, ordered))
    )
    .map((ordered, index) => {
      const orderedQty = toNumberOrNull(ordered.quantity);

      return {
        key: `missing-${ordered.productId || index}`,
        name: ordered.productName || "Unnamed product",
        unit: ordered.unit || "",
        hasOrder: true,
        matched: true,
        orderedQty,
        receivedQty: 0,
        unitPrice: null,
        lineTotal: null,
        missing: true,
        diff: orderedQty !== null ? -orderedQty : null,
      };
    });

  const allRows = [...rows, ...missingRows];

  return {
    rows: allRows,
    shortages: allRows.filter((row) => row.diff !== null && row.diff < -1e-9)
      .length,
    excesses: allRows.filter((row) => row.diff !== null && row.diff > 1e-9)
      .length,
    unexpected: allRows.filter((row) => row.hasOrder && !row.matched).length,
  };
}

function getVariance(row) {
  if (!row.hasOrder) {
    return {
      text: "No order to compare",
      style: "bg-[#F1E8DC] text-[#781F00] dark:bg-[#352820] dark:text-[#E7A184]",
    };
  }

  if (!row.matched) {
    return {
      text: "Not on original order",
      style:
        "bg-[#FFF0D8] text-[#8C4A00] dark:bg-[#50350F] dark:text-[#FFCA83]",
    };
  }

  if (row.diff === null) {
    return {
      text: "Quantity unavailable",
      style: "bg-[#F1E8DC] text-[#781F00] dark:bg-[#352820] dark:text-[#E7A184]",
    };
  }

  if (Math.abs(row.diff) < 1e-9) {
    return {
      text: "Matches order",
      style:
        "bg-[#E0F0E9] text-[#006A63] dark:bg-[#203B34] dark:text-[#83D3C4]",
    };
  }

  if (row.diff < 0) {
    return {
      text: row.missing
        ? `Not received · short ${formatQuantity(-row.diff)}`
        : `Short by ${formatQuantity(-row.diff)}`,
      style: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
    };
  }

  return {
    text: `Excess +${formatQuantity(row.diff)}`,
    style:
      "bg-[#FFF0D8] text-[#8C4A00] dark:bg-[#50350F] dark:text-[#FFCA83]",
  };
}

// --------------------------------------------------
// PURCHASE ORDERS (STATUS TRACKING)
// --------------------------------------------------

const ORDER_STATUS = {
  pending_supplier: {
    label: "Waiting for Supplier",
    style:
      "bg-[#FFF0D8] text-[#8C4A00] dark:bg-[#50350F] dark:text-[#FFCA83]",
  },
  accepted: {
    label: "Accepted · Agreement created",
    style:
      "bg-[#E0F0E9] text-[#006A63] dark:bg-[#203B34] dark:text-[#83D3C4]",
  },
  rejected: {
    label: "Rejected by Supplier",
    style:
      "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  },
};

// Shows where an order is in its lifecycle. Supplier acceptance is NOT
// treated as delivery: goods count as received only when a receipt exists.
function OrderLifecycle({ order, receipt }) {
  if (order.status === "rejected") {
    return (
      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="rounded-full bg-red-100 px-2.5 py-1 text-[10px] font-semibold text-red-700 dark:bg-red-950 dark:text-red-300">
          Rejected by Supplier
        </span>
      </div>
    );
  }

  const accepted = order.status === "accepted";
  const assigned = !!order.assignedStorekeeperUid;
  const submitted = !!receipt;
  const reviewed =
    !!receipt && ["approved", "queried"].includes(receipt.status);

  const steps = [
    {
      label: "Supplier response pending",
      doneLabel: "Supplier responded",
      done: order.status !== "pending_supplier",
    },
    { label: "Supplier accepted", done: accepted },
    { label: "Storekeeper assigned", done: assigned },
    { label: "Receipt submitted", done: submitted },
    {
      label: "Receipt approved / queried",
      doneLabel:
        receipt?.status === "approved"
          ? "Receipt approved"
          : "Receipt queried",
      done: reviewed,
    },
  ];

  const currentIndex = steps.findIndex((step) => !step.done);

  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      {steps.map((step, index) => {
        const style = step.done
          ? "bg-[#E0F0E9] text-[#006A63] dark:bg-[#203B34] dark:text-[#83D3C4]"
          : index === currentIndex
            ? "bg-[#FFF0D8] text-[#8C4A00] dark:bg-[#50350F] dark:text-[#FFCA83]"
            : "bg-[#F1EDE7] text-[#92877A] dark:bg-[#302B25] dark:text-[#A69B90]";

        return (
          <span
            key={step.label}
            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${style}`}
          >
            {step.done ? "✓ " : ""}
            {step.done && step.doneLabel ? step.doneLabel : step.label}
          </span>
        );
      })}
    </div>
  );
}

function PurchaseOrdersPanel({
  orders,
  loading,
  error,
  receipts = [],
  storekeepers = [],
  onAssignStorekeeper,
}) {
  // Newest receipt first for every order.
  const receiptsByOrder = useMemo(() => {
    const map = {};

    receipts.forEach((receipt) => {
      if (!receipt.orderId) return;

      if (!map[receipt.orderId]) map[receipt.orderId] = [];

      map[receipt.orderId].push(receipt);
    });

    Object.values(map).forEach((list) =>
      list.sort((a, b) => getReceiptMillis(b) - getReceiptMillis(a))
    );

    return map;
  }, [receipts]);

  return (
    <section
      id="purchase-orders"
      className="mt-6 scroll-mt-24 rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm sm:p-6 dark:border-[#39352F] dark:bg-[#211F1B]"
    >
      <SectionHeading
        title="Purchase Orders"
        description="Track every order sent to Suppliers and see when an agreement is created."
      />

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          Unable to load purchase orders: {error}
        </p>
      )}

      {loading ? (
        <EmptyState
          title="Loading purchase orders"
          description="Retrieving orders from Firestore."
        />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No purchase orders yet"
          description="Orders you submit from the Supplier Marketplace will appear here."
        />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const status =
              ORDER_STATUS[order.status] || {
                label: order.status || "Unknown",
                style:
                  "bg-[#F1E8DC] text-[#781F00] dark:bg-[#352820] dark:text-[#E7A184]",
              };

            const linkedReceipts = receiptsByOrder[order.id] || [];
            const latestReceipt = linkedReceipts[0] || null;
            const receiptStatus = latestReceipt
              ? getReceiptStatus(latestReceipt.status)
              : null;

            return (
              <div
                key={order.id}
                className="rounded-xl border border-[#E9E1D5] p-4 dark:border-[#494239]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                      {order.supplierName || "Supplier"}
                    </p>

                    <p className="mt-1 text-[11px] text-[#A18F7D]">
                      Order {order.id} · {formatDate(order.createdAt)}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-[10px] font-bold ${status.style}`}
                  >
                    {status.label}
                  </span>
                </div>

                <OrderLifecycle order={order} receipt={latestReceipt} />

                <ul className="mt-3 space-y-1 text-xs text-[#514438] dark:text-[#E9E1D5]">
                  {(order.items || []).map((item) => (
                    <li key={item.productId}>
                      {item.productName}: {item.quantity} {item.unit} × KSh{" "}
                      {Number(item.unitPrice).toLocaleString()} = KSh{" "}
                      {Number(item.lineTotal).toLocaleString()}
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E9E1D5] pt-3 text-xs text-[#82776B] dark:border-[#494239] dark:text-[#AAA197]">
                  <span>
                    Delivery: {order.expectedDeliveryDate} ·{" "}
                    {order.deliveryLocation}
                  </span>

                  <span className="font-mono text-sm font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                    KSh {Number(order.totalAmount || 0).toLocaleString()}
                  </span>
                </div>

                {order.agreementReference && (
                  <p className="mt-2 text-xs font-semibold text-[#006A63] dark:text-[#83D3C4]">
                    Agreement: {order.agreementReference}
                  </p>
                )}

                {order.status === "accepted" && !latestReceipt && (
                  <p className="mt-2 text-[11px] leading-5 text-[#82776B] dark:text-[#AAA197]">
                    No delivery receipt yet. Supplier acceptance does not mean the
                    goods have arrived.
                  </p>
                )}

                {latestReceipt && (
                  <div className="mt-3 rounded-lg bg-[#FAF7F1] p-3 text-xs dark:bg-[#29251F]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-[#514438] dark:text-[#E9E1D5]">
                        Delivery receipt
                      </p>

                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${receiptStatus.style}`}
                      >
                        {receiptStatus.label}
                      </span>
                    </div>

                    <p className="mt-1 text-[#82776B] dark:text-[#AAA197]">
                      Receipt {latestReceipt.id} ·{" "}
                      {formatDate(getReceiptTimestamp(latestReceipt))}
                      {linkedReceipts.length > 1
                        ? ` · ${linkedReceipts.length} receipts linked (latest shown)`
                        : ""}
                    </p>

                    {latestReceipt.status === "queried" &&
                      latestReceipt.managerNote && (
                        <p className="mt-1 text-red-700 dark:text-red-300">
                          Query: {latestReceipt.managerNote}
                        </p>
                      )}
                  </div>
                )}

                {order.status === "accepted" && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E9E1D5] pt-3 dark:border-[#494239]">
                    <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
                      Storekeeper:{" "}
                      <span className="font-semibold text-[#514438] dark:text-[#E9E1D5]">
                        {order.assignedStorekeeperName || "Not assigned yet"}
                      </span>
                    </p>

                    {order.receiptStatus !== "submitted" &&
                      !latestReceipt && (
                        <select
                          defaultValue=""
                          onChange={(e) => {
                            const selected = storekeepers.find(
                              (person) => person.uid === e.target.value
                            );

                            if (selected) {
                              onAssignStorekeeper(order, selected);
                            }
                          }}
                          className="rounded-lg border border-[#DCCFBE] bg-white p-2 text-sm dark:border-[#494239] dark:bg-[#211F1B] dark:text-white"
                        >
                          <option value="">Assign Storekeeper</option>

                          {storekeepers.map((person) => (
                            <option key={person.uid} value={person.uid}>
                              {getName(person)}
                            </option>
                          ))}
                        </select>
                      )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

// --------------------------------------------------
// COOK MEAL DEMAND REPORTS
// --------------------------------------------------

const DEMAND_STATUS = {
  pending: {
    label: "Awaiting review",
    style:
      "bg-[#FFF0D8] text-[#8C4A00] dark:bg-[#50350F] dark:text-[#FFCA83]",
  },
  approved: {
    label: "Approved",
    style:
      "bg-[#E0F0E9] text-[#006A63] dark:bg-[#203B34] dark:text-[#83D3C4]",
  },
  rejected: {
    label: "Rejected",
    style:
      "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  },
};

function getDemandStatus(status) {
  return (
    DEMAND_STATUS[status] || {
      label: status || "Unknown",
      style:
        "bg-[#F1E8DC] text-[#781F00] dark:bg-[#352820] dark:text-[#E7A184]",
    }
  );
}

function DemandReportsPanel({
  reports,
  loading,
  error,
  manager,
  managerName,
}) {
  const [filter, setFilter] = useState("pending");
  const [review, setReview] = useState(null); // { reportId, decision }
  const [note, setNote] = useState("");
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState(null); // { type, text }

  const safeReports = Array.isArray(reports) ? reports : [];

  const groups = useMemo(
    () => ({
      pending: safeReports.filter((r) => r.status === "pending"),
      approved: safeReports.filter((r) => r.status === "approved"),
      rejected: safeReports.filter((r) => r.status === "rejected"),
      all: safeReports,
    }),
    [safeReports]
  );

  const visibleReports = groups[filter] || [];

  const tabs = [
    { key: "pending", label: "Awaiting Review" },
    { key: "approved", label: "Approved" },
    { key: "rejected", label: "Rejected" },
    { key: "all", label: "All Reports" },
  ];

  const summary = [
    {
      label: "Total Reports",
      value: groups.all.length,
      color: "text-[#3B261C] dark:text-[#F1E9DF]",
    },
    {
      label: "Awaiting Review",
      value: groups.pending.length,
      color: "text-[#A66A16] dark:text-[#E9BB70]",
    },
    {
      label: "Approved",
      value: groups.approved.length,
      color: "text-[#006A63] dark:text-[#83D3C4]",
    },
    {
      label: "Rejected",
      value: groups.rejected.length,
      color: "text-red-700 dark:text-red-300",
    },
  ];

  function openReview(report, decision) {
    if (busyId) return;

    setReview({ reportId: report.id, decision });
    setNote("");
    setMessage(null);
  }

  function cancelReview() {
    if (busyId) return;

    setReview(null);
    setNote("");
  }

  async function submitReview(report) {
    // Prevent duplicate submissions.
    if (busyId) return;

    if (!manager?.uid) {
      setMessage({
        type: "error",
        text: "Unable to identify the signed-in Manager. Please sign in again.",
      });
      return;
    }

    if (!review || review.reportId !== report.id) return;

    if (report.status !== "pending") {
      setMessage({
        type: "error",
        text: "Only reports that are still awaiting review can be reviewed.",
      });
      setReview(null);
      setNote("");
      return;
    }

    const decision = review.decision;

    if (!["approved", "rejected"].includes(decision)) return;

    const managerNote = note.trim();

    if (decision === "rejected" && !managerNote) {
      setMessage({
        type: "error",
        text: "Enter the reason for rejecting this report before continuing.",
      });
      return;
    }

    setBusyId(report.id);
    setMessage(null);

    try {
      // Only the four review fields permitted by the Firestore rules.
      // The Cook's original submission is never overwritten.
      // No purchase order, inventory or recipe change is made here.
      await updateDoc(doc(db, "mealDemandReports", report.id), {
        status: decision,
        managerNote: managerNote,
        reviewedBy: manager.uid,
        reviewedAt: serverTimestamp(),
      });

      const mealLabel = report.mealName || "the meal";

      setMessage({
        type: "success",
        text:
          decision === "approved"
            ? `Demand report for ${mealLabel} approved. No purchase order or inventory change was made.`
            : `Demand report for ${mealLabel} rejected. Your reason has been saved for the Cook.`,
      });

      setReview(null);
      setNote("");
    } catch (err) {
      console.error("Demand report review failed:", err);

      setMessage({
        type: "error",
        text:
          err.code === "permission-denied"
            ? `Firestore denied this review${managerName ? ` for ${managerName}` : ""}. Check that you are an approved Manager and that the report is still pending.`
            : err.message || "Unable to update this demand report.",
      });
    } finally {
      setBusyId("");
    }
  }

  return (
    <section
      id="meal-demand-reports"
      className="mt-6 scroll-mt-24 rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm sm:p-6 dark:border-[#39352F] dark:bg-[#211F1B]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <SectionHeading
          title="Cook Meal Demand Reports"
          description="Review the meals and portions Cooks report as being in demand, and record your decision."
        />

        <span
          className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${
            groups.pending.length > 0
              ? "bg-[#FFF0D8] text-[#8C4A00] dark:bg-[#50350F] dark:text-[#FFCA83]"
              : "bg-[#F1E8DC] text-[#781F00] dark:bg-[#352820] dark:text-[#E7A184]"
          }`}
        >
          {loading ? "…" : groups.pending.length} awaiting review
        </span>
      </div>

      {/* SUMMARY */}

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map((item) => (
          <div
            key={item.label}
            className="rounded-xl bg-[#FAF7F1] p-4 dark:bg-[#29251F]"
          >
            <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
              {item.label}
            </p>

            <p className={`mt-2 font-mono text-2xl font-bold ${item.color}`}>
              {loading ? "…" : item.value}
            </p>
          </div>
        ))}
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          Unable to load demand reports: {error}
        </p>
      )}

      {message && (
        <p
          className={`mb-4 rounded-lg p-3 text-sm ${
            message.type === "success"
              ? "bg-[#E0F0E9] text-[#006A63] dark:bg-[#203B34] dark:text-[#83D3C4]"
              : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
          }`}
        >
          {message.text}
        </p>
      )}

      {/* TABS */}

      <div className="mb-5 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              filter === tab.key
                ? "bg-[#781F00] text-white dark:bg-[#E7A184] dark:text-[#3B261C]"
                : "border border-[#DCCFBE] bg-[#FAF7F1] text-[#514438] hover:bg-[#EEE5D9] dark:border-[#494239] dark:bg-[#302B25] dark:text-[#E9E1D5]"
            }`}
          >
            {tab.label} ({loading ? "…" : groups[tab.key].length})
          </button>
        ))}
      </div>

      {/* REPORT LIST */}

      {loading ? (
        <EmptyState
          title="Loading demand reports"
          description="Retrieving reports submitted by Cooks."
        />
      ) : visibleReports.length === 0 ? (
        <EmptyState
          title={
            filter === "pending"
              ? "No reports awaiting review"
              : filter === "approved"
                ? "No approved reports"
                : filter === "rejected"
                  ? "No rejected reports"
                  : "No demand reports yet"
          }
          description="Meal demand reports submitted by Cooks will appear here automatically."
        />
      ) : (
        <div className="space-y-4">
          {visibleReports.map((report) => {
            const status = getDemandStatus(report.status);
            const canReview = report.status === "pending";
            const isReviewing = review?.reportId === report.id;
            const isBusy = busyId === report.id;
            const portions = toNumberOrNull(report.portionsRequested);

            return (
              <div
                key={report.id}
                className="rounded-xl border border-[#E9E1D5] p-4 dark:border-[#494239]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A18F7D]">
                      Meal requested
                    </p>

                    <p className="mt-1 text-sm font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                      {report.mealName || "Meal not specified"}
                    </p>

                    <p className="mt-1 text-[11px] text-[#A18F7D]">
                      Submitted: {formatDate(report.createdAt)}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-[10px] font-bold ${status.style}`}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
                  <div className="rounded-lg bg-[#FAF7F1] p-3 dark:bg-[#29251F]">
                    <p className="text-[#82776B] dark:text-[#AAA197]">Cook</p>

                    <p className="mt-1 font-semibold text-[#514438] dark:text-[#E9E1D5]">
                      {report.cookName || "Name not provided"}
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#FAF7F1] p-3 dark:bg-[#29251F]">
                    <p className="text-[#82776B] dark:text-[#AAA197]">
                      Portions requested
                    </p>

                    <p className="mt-1 font-mono text-base font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                      {portions !== null
                        ? formatQuantity(portions)
                        : "Not provided"}
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#FAF7F1] p-3 dark:bg-[#29251F]">
                    <p className="text-[#82776B] dark:text-[#AAA197]">Shift</p>

                    <p className="mt-1 font-semibold capitalize text-[#514438] dark:text-[#E9E1D5]">
                      {report.shift || "Not specified"}
                    </p>
                  </div>
                </div>

                <div className="mt-3 rounded-lg border border-[#E9E1D5] p-3 text-xs dark:border-[#494239]">
                  <p className="font-semibold text-[#514438] dark:text-[#E9E1D5]">
                    Reason from Cook
                  </p>

                  <p className="mt-1 whitespace-pre-wrap leading-5 text-[#82776B] dark:text-[#AAA197]">
                    {report.reason || "No reason provided."}
                  </p>
                </div>

                {report.managerNote && (
                  <div className="mt-3 rounded-lg bg-[#F1E8DC] p-3 text-xs text-[#514438] dark:bg-[#352820] dark:text-[#E9E1D5]">
                    <p className="font-semibold">Manager response</p>

                    <p className="mt-1 whitespace-pre-wrap leading-5">
                      {report.managerNote}
                    </p>

                    {report.reviewedAt && (
                      <p className="mt-1 text-[10px] text-[#A18F7D]">
                        Reviewed: {formatDate(report.reviewedAt)}
                      </p>
                    )}
                  </div>
                )}

                {canReview && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <StaffButton
                      variant="success"
                      disabled={!!busyId}
                      onClick={() => openReview(report, "approved")}
                    >
                      Approve
                    </StaffButton>

                    <StaffButton
                      variant="danger"
                      disabled={!!busyId}
                      onClick={() => openReview(report, "rejected")}
                    >
                      Reject
                    </StaffButton>
                  </div>
                )}

                {isReviewing && canReview && (
                  <div className="mt-4 rounded-xl border border-[#DCCFBE] bg-[#FAF7F1] p-4 dark:border-[#494239] dark:bg-[#29251F]">
                    <p className="text-sm font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                      {review.decision === "approved"
                        ? "Confirm approval of this demand report?"
                        : "Reject this demand report"}
                    </p>

                    <p className="mt-1 text-xs leading-5 text-[#82776B] dark:text-[#AAA197]">
                      {review.decision === "approved"
                        ? "Approving records your decision only. It does not create a purchase order or change inventory."
                        : "The Cook will see your reason for rejecting this report."}
                    </p>

                    <label
                      htmlFor={`demand-note-${report.id}`}
                      className="mt-3 block text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]"
                    >
                      {review.decision === "approved"
                        ? "Manager note (optional)"
                        : "Reason for rejection (required)"}
                    </label>

                    <textarea
                      id={`demand-note-${report.id}`}
                      rows={3}
                      value={note}
                      disabled={isBusy}
                      onChange={(event) => setNote(event.target.value)}
                      placeholder={
                        review.decision === "approved"
                          ? "Add an optional note..."
                          : "e.g. Demand does not justify this many portions for the shift."
                      }
                      className="mt-2 w-full rounded-lg border border-[#DCCFBE] bg-white px-3 py-2.5 text-sm text-[#514438] outline-none focus:border-[#781F00] disabled:opacity-50 dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#E9E1D5]"
                    />

                    <div className="mt-3 flex flex-wrap gap-2">
                      <StaffButton
                        variant={
                          review.decision === "approved"
                            ? "success"
                            : "danger"
                        }
                        disabled={
                          isBusy ||
                          (review.decision === "rejected" && !note.trim())
                        }
                        onClick={() => submitReview(report)}
                      >
                        {isBusy
                          ? "Saving..."
                          : review.decision === "approved"
                            ? "Confirm approval"
                            : "Confirm rejection"}
                      </StaffButton>

                      <StaffButton
                        variant="neutral"
                        disabled={isBusy}
                        onClick={cancelReview}
                      >
                        Cancel
                      </StaffButton>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

// --------------------------------------------------
// DELIVERY RECEIPTS & STOCK APPROVAL
// --------------------------------------------------

function DeliveryReceiptsPanel({
  receipts,
  loading,
  error,
  orders,
  manager,
}) {
  const [filter, setFilter] = useState("submitted");
  const [expandedId, setExpandedId] = useState("");
  const [review, setReview] = useState(null); // { receiptId, decision }
  const [note, setNote] = useState("");
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState(null); // { type, text }

  const orderById = useMemo(() => {
    const map = {};

    orders.forEach((order) => {
      map[order.id] = order;
    });

    return map;
  }, [orders]);

  const groups = useMemo(
    () => ({
      submitted: receipts.filter((r) => r.status === "submitted"),
      approved: receipts.filter((r) => r.status === "approved"),
      queried: receipts.filter((r) => r.status === "queried"),
      all: receipts,
    }),
    [receipts]
  );

  const visibleReceipts = groups[filter] || [];

  const tabs = [
    { key: "submitted", label: "Awaiting review" },
    { key: "approved", label: "Approved" },
    { key: "queried", label: "Queried" },
    { key: "all", label: "All" },
  ];

  function openReview(receipt, decision) {
    if (busyId) return;

    setReview({ receiptId: receipt.id, decision });
    setNote("");
    setMessage(null);
    setExpandedId(receipt.id);
  }

  function cancelReview() {
    if (busyId) return;

    setReview(null);
    setNote("");
  }

  async function submitReview(receipt) {
    if (busyId) return;

    if (!manager?.uid) {
      setMessage({
        type: "error",
        text: "Unable to identify the signed-in Manager. Please sign in again.",
      });
      return;
    }

    if (!review || review.receiptId !== receipt.id) return;

    if (receipt.status !== "submitted") {
      setMessage({
        type: "error",
        text: "Only receipts with the status 'submitted' can be reviewed.",
      });
      return;
    }

    const decision = review.decision;
    const managerNote = note.trim();

    if (decision === "queried" && !managerNote) {
      setMessage({
        type: "error",
        text: "Enter the reason for querying this receipt before continuing.",
      });
      return;
    }

    setBusyId(receipt.id);
    setMessage(null);

    try {
      // Only the four fields permitted by the Firestore rules.
      // Inventory is deliberately NOT touched here.
      await updateDoc(doc(db, "deliveryReceipts", receipt.id), {
        status: decision,
        reviewedBy: manager.uid,
        reviewedAt: serverTimestamp(),
        managerNote: managerNote,
      });

      setMessage({
        type: "success",
        text:
          decision === "approved"
            ? `Receipt ${receipt.id} approved. No stock has been added to inventory; inventory posting is a separate step.`
            : `Receipt ${receipt.id} queried. The reason has been saved for the Storekeeper.`,
      });

      setReview(null);
      setNote("");
    } catch (err) {
      console.error("Receipt review failed:", err);

      setMessage({
        type: "error",
        text:
          err.code === "permission-denied"
            ? "Firestore denied this review. Check that you are an approved Manager and that the receipt is still 'submitted'."
            : err.message || "Unable to update this receipt.",
      });
    } finally {
      setBusyId("");
    }
  }

  return (
    <section
      id="delivery-receipts"
      className="mt-6 scroll-mt-24 rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm sm:p-6 dark:border-[#39352F] dark:bg-[#211F1B]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <SectionHeading
          title="Delivery Receipts & Stock Approval"
          description="Review what Storekeepers actually received against the original purchase orders."
        />

        <span
          className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${
            groups.submitted.length > 0
              ? "bg-[#FFF0D8] text-[#8C4A00] dark:bg-[#50350F] dark:text-[#FFCA83]"
              : "bg-[#F1E8DC] text-[#781F00] dark:bg-[#352820] dark:text-[#E7A184]"
          }`}
        >
          {loading ? "…" : groups.submitted.length} awaiting review
        </span>
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          Unable to load delivery receipts: {error}
        </p>
      )}

      {message && (
        <p
          className={`mb-4 rounded-lg p-3 text-sm ${
            message.type === "success"
              ? "bg-[#E0F0E9] text-[#006A63] dark:bg-[#203B34] dark:text-[#83D3C4]"
              : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
          }`}
        >
          {message.text}
        </p>
      )}

      <div className="mb-5 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              filter === tab.key
                ? "bg-[#781F00] text-white dark:bg-[#E7A184] dark:text-[#3B261C]"
                : "border border-[#DCCFBE] bg-[#FAF7F1] text-[#514438] hover:bg-[#EEE5D9] dark:border-[#494239] dark:bg-[#302B25] dark:text-[#E9E1D5]"
            }`}
          >
            {tab.label} ({loading ? "…" : groups[tab.key].length})
          </button>
        ))}
      </div>

      {loading ? (
        <EmptyState
          title="Loading delivery receipts"
          description="Retrieving receipts submitted by Storekeepers."
        />
      ) : visibleReceipts.length === 0 ? (
        <EmptyState
          title={
            filter === "submitted"
              ? "No receipts awaiting review"
              : "No receipts in this category"
          }
          description="Receipts submitted by Storekeepers will appear here automatically."
        />
      ) : (
        <div className="space-y-4">
          {visibleReceipts.map((receipt) => {
            const status = getReceiptStatus(receipt.status);
            const order = receipt.orderId
              ? orderById[receipt.orderId] || null
              : null;
            const expanded = expandedId === receipt.id;
            const isReviewing = review?.receiptId === receipt.id;
            const isBusy = busyId === receipt.id;
            const canReview = receipt.status === "submitted";
            const comparison = buildComparison(receipt, order);
            const totalPayable = toNumberOrNull(receipt.totalPayable);

            return (
              <div
                key={receipt.id}
                className="rounded-xl border border-[#E9E1D5] p-4 dark:border-[#494239]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A18F7D]">
                      Delivery receipt
                    </p>

                    <p className="mt-1 break-all text-sm font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                      {receipt.id}
                    </p>

                    <p className="mt-1 text-[11px] text-[#A18F7D]">
                      Submitted: {formatDate(getReceiptTimestamp(receipt))}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-[10px] font-bold ${status.style}`}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                  <div className="rounded-lg bg-[#FAF7F1] p-3 dark:bg-[#29251F]">
                    <p className="text-[#82776B] dark:text-[#AAA197]">
                      Supplier
                    </p>

                    <p className="mt-1 font-semibold text-[#514438] dark:text-[#E9E1D5]">
                      {receipt.supplierName || "Name not provided"}
                    </p>

                    <p className="mt-1 break-all text-[10px] text-[#A18F7D]">
                      UID: {receipt.supplierUid || "—"}
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#FAF7F1] p-3 dark:bg-[#29251F]">
                    <p className="text-[#82776B] dark:text-[#AAA197]">
                      Storekeeper
                    </p>

                    <p className="mt-1 font-semibold text-[#514438] dark:text-[#E9E1D5]">
                      {receipt.storekeeperName || "Name not provided"}
                    </p>

                    <p className="mt-1 break-all text-[10px] text-[#A18F7D]">
                      UID: {receipt.storekeeperUid || "—"}
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#FAF7F1] p-3 dark:bg-[#29251F]">
                    <p className="text-[#82776B] dark:text-[#AAA197]">
                      Purchase order
                    </p>

                    <p className="mt-1 break-all font-semibold text-[#514438] dark:text-[#E9E1D5]">
                      {receipt.orderId || "Not linked to an order"}
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#FAF7F1] p-3 dark:bg-[#29251F]">
                    <p className="text-[#82776B] dark:text-[#AAA197]">
                      Total payable
                    </p>

                    <p className="mt-1 font-mono text-base font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                      {totalPayable !== null
                        ? formatMoney(totalPayable)
                        : "Not provided"}
                    </p>
                  </div>
                </div>

                {(comparison.shortages > 0 ||
                  comparison.excesses > 0 ||
                  comparison.unexpected > 0) && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {comparison.shortages > 0 && (
                      <span className="rounded-full bg-red-100 px-2.5 py-1 text-[10px] font-bold text-red-700 dark:bg-red-950 dark:text-red-300">
                        {comparison.shortages} shortage
                        {comparison.shortages > 1 ? "s" : ""}
                      </span>
                    )}

                    {comparison.excesses > 0 && (
                      <span className="rounded-full bg-[#FFF0D8] px-2.5 py-1 text-[10px] font-bold text-[#8C4A00] dark:bg-[#50350F] dark:text-[#FFCA83]">
                        {comparison.excesses} excess
                      </span>
                    )}

                    {comparison.unexpected > 0 && (
                      <span className="rounded-full bg-[#FFF0D8] px-2.5 py-1 text-[10px] font-bold text-[#8C4A00] dark:bg-[#50350F] dark:text-[#FFCA83]">
                        {comparison.unexpected} not on order
                      </span>
                    )}
                  </div>
                )}

                {receipt.managerNote && (
                  <div className="mt-3 rounded-lg bg-[#F1E8DC] p-3 text-xs text-[#514438] dark:bg-[#352820] dark:text-[#E9E1D5]">
                    <p className="font-semibold">Manager note</p>
                    <p className="mt-1 leading-5">{receipt.managerNote}</p>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <StaffButton
                    variant="neutral"
                    onClick={() =>
                      setExpandedId(expanded ? "" : receipt.id)
                    }
                  >
                    {expanded ? "Hide details" : "View details"}
                  </StaffButton>

                  {canReview && (
                    <>
                      <StaffButton
                        variant="success"
                        disabled={!!busyId}
                        onClick={() => openReview(receipt, "approved")}
                      >
                        APPROVE RECEIPT
                      </StaffButton>

                      <StaffButton
                        variant="danger"
                        disabled={!!busyId}
                        onClick={() => openReview(receipt, "queried")}
                      >
                        QUERY RECEIPT
                      </StaffButton>
                    </>
                  )}
                </div>

                {isReviewing && canReview && (
                  <div className="mt-4 rounded-xl border border-[#DCCFBE] bg-[#FAF7F1] p-4 dark:border-[#494239] dark:bg-[#29251F]">
                    <p className="text-sm font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                      {review.decision === "approved"
                        ? "Confirm approval of this receipt?"
                        : "Query this receipt"}
                    </p>

                    <p className="mt-1 text-xs leading-5 text-[#82776B] dark:text-[#AAA197]">
                      {review.decision === "approved"
                        ? "Approving confirms the quantities received are correct. It does not add stock to inventory."
                        : "The Storekeeper will see your reason and can address the discrepancy."}
                    </p>

                    <label
                      htmlFor={`review-note-${receipt.id}`}
                      className="mt-3 block text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]"
                    >
                      {review.decision === "approved"
                        ? "Manager note (optional)"
                        : "Reason for query (required)"}
                    </label>

                    <textarea
                      id={`review-note-${receipt.id}`}
                      rows={3}
                      value={note}
                      disabled={isBusy}
                      onChange={(event) => setNote(event.target.value)}
                      placeholder={
                        review.decision === "approved"
                          ? "Add an optional note..."
                          : "e.g. Only 40 kg received but the order was for 50 kg."
                      }
                      className="mt-2 w-full rounded-lg border border-[#DCCFBE] bg-white px-3 py-2.5 text-sm text-[#514438] outline-none focus:border-[#781F00] disabled:opacity-50 dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#E9E1D5]"
                    />

                    <div className="mt-3 flex flex-wrap gap-2">
                      <StaffButton
                        variant={
                          review.decision === "approved"
                            ? "success"
                            : "danger"
                        }
                        disabled={
                          isBusy ||
                          (review.decision === "queried" && !note.trim())
                        }
                        onClick={() => submitReview(receipt)}
                      >
                        {isBusy
                          ? "Saving..."
                          : review.decision === "approved"
                            ? "Confirm approval"
                            : "Send query"}
                      </StaffButton>

                      <StaffButton
                        variant="neutral"
                        disabled={isBusy}
                        onClick={cancelReview}
                      >
                        Cancel
                      </StaffButton>
                    </div>
                  </div>
                )}

                {expanded && (
                  <div className="mt-4 border-t border-[#E9E1D5] pt-4 dark:border-[#494239]">
                    <h4 className="mb-2 text-xs font-bold text-[#514438] dark:text-[#E9E1D5]">
                      Ordered vs received
                    </h4>

                    {!receipt.orderId ? (
                      <p className="mb-3 rounded-lg bg-[#FFF0D8] p-3 text-xs text-[#8C4A00] dark:bg-[#50350F] dark:text-[#FFCA83]">
                        This receipt has no linked purchase order, so received
                        quantities cannot be compared with an original order.
                      </p>
                    ) : !order ? (
                      <p className="mb-3 rounded-lg bg-[#FFF0D8] p-3 text-xs text-[#8C4A00] dark:bg-[#50350F] dark:text-[#FFCA83]">
                        The linked purchase order ({receipt.orderId}) could not be
                        found, so quantities cannot be compared.
                      </p>
                    ) : null}

                    {comparison.rows.length === 0 ? (
                      <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
                        No item details were included in this receipt.
                      </p>
                    ) : (
                      <div className="overflow-x-auto rounded-lg border border-[#E9E1D5] dark:border-[#494239]">
                        <table className="w-full min-w-[640px] text-left text-xs">
                          <thead className="bg-[#FAF7F1] text-[#82776B] dark:bg-[#29251F] dark:text-[#AAA197]">
                            <tr>
                              <th className="p-3">Product</th>
                              <th className="p-3">Ordered</th>
                              <th className="p-3">Received</th>
                              <th className="p-3">Variance</th>
                              <th className="p-3">Unit price</th>
                              <th className="p-3 text-right">Line total</th>
                            </tr>
                          </thead>

                          <tbody>
                            {comparison.rows.map((row) => {
                              const variance = getVariance(row);

                              return (
                                <tr
                                  key={row.key}
                                  className="border-t border-[#E9E1D5] text-[#514438] dark:border-[#494239] dark:text-[#E9E1D5]"
                                >
                                  <td className="p-3 font-semibold">
                                    {row.name}
                                  </td>

                                  <td className="p-3">
                                    {row.orderedQty !== null
                                      ? `${formatQuantity(row.orderedQty)} ${row.unit}`
                                      : "—"}
                                  </td>

                                  <td className="p-3 font-semibold">
                                    {row.receivedQty !== null
                                      ? `${formatQuantity(row.receivedQty)} ${row.unit}`
                                      : "—"}
                                  </td>

                                  <td className="p-3">
                                    <span
                                      className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ${variance.style}`}
                                    >
                                      {variance.text}
                                    </span>
                                  </td>

                                  <td className="p-3">
                                    {formatMoney(row.unitPrice)}
                                  </td>

                                  <td className="p-3 text-right font-semibold">
                                    {formatMoney(row.lineTotal)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div className="mt-3 grid gap-2 text-xs text-[#82776B] dark:text-[#AAA197] sm:grid-cols-2">
                      {order && (
                        <p>
                          Original order total:{" "}
                          <span className="font-semibold text-[#514438] dark:text-[#E9E1D5]">
                            {formatMoney(order.totalAmount)}
                          </span>
                        </p>
                      )}

                      {receipt.reviewedAt && (
                        <p>
                          Reviewed: {formatDate(receipt.reviewedAt)}
                        </p>
                      )}

                      {receipt.reviewedBy && (
                        <p className="break-all">
                          Reviewed by UID: {receipt.reviewedBy}
                        </p>
                      )}
                    </div>

                    {receipt.status === "approved" && (
                      <p className="mt-3 rounded-lg bg-[#F1E8DC] p-3 text-[11px] leading-5 text-[#514438] dark:bg-[#352820] dark:text-[#E9E1D5]">
                        Approval records your decision only. Kitchen stock has not
                        been increased: inventory posting is a separate step.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

// --------------------------------------------------
// MAIN MANAGER DASHBOARD
// --------------------------------------------------

export default function ManagerDashboard() {
  const { user, profile } = useAuth();

  const [staff, setStaff] = useState([]);
  const [staffLoading, setStaffLoading] = useState(true);
  const [staffError, setStaffError] = useState("");

  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(true);
  const [auditError, setAuditError] = useState("");

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");

  const [receipts, setReceipts] = useState([]);
  const [receiptsLoading, setReceiptsLoading] = useState(true);
  const [receiptsError, setReceiptsError] = useState("");

  const [demandReports, setDemandReports] = useState([]);
  const [demandReportsLoading, setDemandReportsLoading] = useState(true);
  const [demandReportsError, setDemandReportsError] = useState("");

  const [busyUid, setBusyUid] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  // ------------------------------------------------
  // LIVE STAFF LISTENER
  // ------------------------------------------------

  useEffect(() => {
    const staffQuery = query(
      collection(db, "users"),
      where("role", "in", [
        "cook",
        "chiefCook",
        "supplier",
        "storekeeper",
      ])
    );

    const unsubscribe = onSnapshot(
      staffQuery,
      (snapshot) => {
        const records = snapshot.docs.map((item) => {
          const data = item.data();

          return {
            uid: item.id,
            ...data,
            fullName:
              data.fullName ||
              data["full Name"] ||
              data.name ||
              "",
          };
        });

        records.sort((a, b) =>
          a.fullName.localeCompare(b.fullName)
        );

        setStaff(records);
        setStaffLoading(false);
        setStaffError("");
      },
      (error) => {
        console.error("Staff listener failed:", error);
        setStaffError(error.message);
        setStaffLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // ------------------------------------------------
  // LIVE AUDIT LISTENER
  // ------------------------------------------------

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "auditLogs"),
      (snapshot) => {
        const records = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        records.sort((a, b) => {
          const aTime = a.createdAt?.toMillis?.() || 0;
          const bTime = b.createdAt?.toMillis?.() || 0;

          return bTime - aTime;
        });

        setAuditLogs(records.slice(0, 30));
        setAuditLoading(false);
        setAuditError("");
      },
      (error) => {
        console.error("Audit listener failed:", error);
        setAuditError(error.message);
        setAuditLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // ------------------------------------------------
  // LIVE PURCHASE ORDERS LISTENER
  // (shared by Purchase Orders and Delivery Receipts)
  // ------------------------------------------------

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "purchaseOrders"),
      (snapshot) => {
        const records = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        records.sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() || 0) -
            (a.createdAt?.toMillis?.() || 0)
        );

        setOrders(records);
        setOrdersLoading(false);
        setOrdersError("");
      },
      (err) => {
        console.error("Purchase orders listener failed:", err);
        setOrdersError(err.message);
        setOrdersLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // ------------------------------------------------
  // LIVE DELIVERY RECEIPTS LISTENER
  // ------------------------------------------------

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "deliveryReceipts"),
      (snapshot) => {
        const records = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        // Newest submission first.
        records.sort(
          (a, b) => getReceiptMillis(b) - getReceiptMillis(a)
        );

        setReceipts(records);
        setReceiptsLoading(false);
        setReceiptsError("");
      },
      (err) => {
        console.error("Delivery receipts listener failed:", err);
        setReceiptsError(
          err.code === "permission-denied"
            ? "Access denied. Only an approved Manager can read delivery receipts."
            : err.message
        );
        setReceiptsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // ------------------------------------------------
  // LIVE COOK MEAL DEMAND REPORTS LISTENER
  // (all Cooks' reports: deliberately NOT filtered by cookUid)
  // ------------------------------------------------

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "mealDemandReports"),
      (snapshot) => {
        const records = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        // Newest submission first.
        records.sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() || 0) -
            (a.createdAt?.toMillis?.() || 0)
        );

        setDemandReports(records);
        setDemandReportsLoading(false);
        setDemandReportsError("");
      },
      (err) => {
        console.error("Demand reports listener failed:", err);
        setDemandReportsError(
          err.code === "permission-denied"
            ? "Access denied. Only an approved Manager can read all Cook demand reports."
            : err.message
        );
        setDemandReportsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // ------------------------------------------------
  // DERIVED STAFF GROUPS
  // ------------------------------------------------

  const pendingCooks = useMemo(
    () =>
      staff.filter(
        (person) =>
          person.role === "cook" &&
          person.status === "pending"
      ),
    [staff]
  );

  const pendingSuppliers = useMemo(
    () =>
      staff.filter(
        (person) =>
          person.role === "supplier" &&
          person.status === "pending"
      ),
    [staff]
  );

  const approvedStaff = useMemo(
    () =>
      staff.filter(
        (person) =>
          ["cook", "chiefCook"].includes(person.role) &&
          person.status === "approved"
      ),
    [staff]
  );

  const chiefCooks = useMemo(
    () =>
      approvedStaff.filter(
        (person) => person.role === "chiefCook"
      ),
    [approvedStaff]
  );

  const approvedSuppliers = useMemo(
    () =>
      staff.filter(
        (person) =>
          person.role === "supplier" &&
          person.status === "approved"
      ),
    [staff]
  );

  const suspendedSuppliers = useMemo(
    () =>
      staff.filter(
        (person) =>
          person.role === "supplier" &&
          person.status === "suspended"
      ),
    [staff]
  );

  const approvedStorekeepers = useMemo(
    () =>
      staff.filter(
        (person) =>
          person.role === "storekeeper" &&
          person.status === "approved"
      ),
    [staff]
  );

  const assignedSupplierCount = useMemo(
    () =>
      approvedSuppliers.filter(
        (person) => !!person.assignedStorekeeperUid
      ).length,
    [approvedSuppliers]
  );

  // ------------------------------------------------
  // AUDIT BATCH HELPER
  // ------------------------------------------------

  function createAuditRecord(batch, data) {
    const auditRef = doc(collection(db, "auditLogs"));

    batch.set(auditRef, {
      ...data,
      createdAt: serverTimestamp(),
      actorUid: user.uid,
      actorName: getManagerName(profile),
    });

    return auditRef.id;
  }

  // ------------------------------------------------
  // APPROVE OR REJECT REGISTRATION
  // ------------------------------------------------

  async function manageRegistration(person, action) {
    if (!user || !profile || busyUid) return;

    if (!["approve", "reject"].includes(action)) return;

    const nextStatus =
      action === "approve" ? "approved" : "rejected";

    const roleLabel =
      person.role === "supplier" ? "Supplier" : "Cook";

    const confirmed = window.confirm(
      `${action === "approve" ? "Approve" : "Reject"} ${getName(person)} (${roleLabel})?`
    );

    if (!confirmed) return;

    setBusyUid(person.uid);
    setActionMessage("");

    try {
      const batch = writeBatch(db);
      const userRef = doc(db, "users", person.uid);

      const auditAction =
        person.role === "supplier"
          ? action === "approve"
            ? "supplier_approved"
            : "supplier_rejected"
          : action === "approve"
            ? "cook_approved"
            : "cook_rejected";

      const auditId = createAuditRecord(batch, {
        targetUid: person.uid,
        targetName: getName(person),
        targetEmail: person.email || "",
        action: auditAction,
        previousStatus: person.status,
        newStatus: nextStatus,
        previousRole: person.role,
        newRole: person.role,
      });

      batch.update(userRef, {
        status: nextStatus,
        updatedAt: serverTimestamp(),
        reviewedBy: user.uid,
        reviewedByName: getManagerName(profile),
        lastAuditId: auditId,
      });

      await batch.commit();

      setActionMessage(
        `${getName(person)}: ${
          action === "approve"
            ? "approved successfully."
            : "registration rejected."
        }`
      );
    } catch (error) {
      console.error("Registration management failed:", error);
      setActionMessage(`Action failed: ${error.message}`);
    } finally {
      setBusyUid("");
    }
  }

  // ------------------------------------------------
  // PROMOTE OR DEMOTE CHIEF COOK
  // ------------------------------------------------

  async function manageCook(person, action) {
    if (!user || !profile || busyUid) return;

    const actions = {
      promote: {
        role: "chiefCook",
        label: "Appoint",
        auditAction: "chief_cook_promoted",
      },
      demote: {
        role: "cook",
        label: "Revoke Chief Cook privileges for",
        auditAction: "chief_cook_revoked",
      },
    };

    const change = actions[action];

    if (!change) return;

    const confirmed = window.confirm(
      `${change.label} ${getName(person)}?`
    );

    if (!confirmed) return;

    setBusyUid(person.uid);
    setActionMessage("");

    try {
      const batch = writeBatch(db);
      const userRef = doc(db, "users", person.uid);

      const auditId = createAuditRecord(batch, {
        targetUid: person.uid,
        targetName: getName(person),
        targetEmail: person.email || "",
        action: change.auditAction,
        previousRole: person.role,
        newRole: change.role,
        previousStatus: person.status,
        newStatus: "approved",
      });

      batch.update(userRef, {
        role: change.role,
        status: "approved",
        updatedAt: serverTimestamp(),
        reviewedBy: user.uid,
        reviewedByName: getManagerName(profile),
        lastAuditId: auditId,
      });

      await batch.commit();

      setActionMessage(
        `${getName(person)}: role updated successfully.`
      );
    } catch (error) {
      console.error("Cook role management failed:", error);
      setActionMessage(`Action failed: ${error.message}`);
    } finally {
      setBusyUid("");
    }
  }

  // ------------------------------------------------
  // SUPPLIER SUSPENSION AND RESTORATION
  // ------------------------------------------------

  async function manageSupplierStatus(person, action) {
    if (!user || !profile || busyUid) return;

    if (!["suspend", "restore"].includes(action)) return;

    const nextStatus =
      action === "suspend" ? "suspended" : "approved";

    const confirmed = window.confirm(
      `${action === "suspend" ? "Suspend" : "Restore"} ${getName(person)}?`
    );

    if (!confirmed) return;

    setBusyUid(person.uid);
    setActionMessage("");

    try {
      const batch = writeBatch(db);
      const userRef = doc(db, "users", person.uid);

      const auditId = createAuditRecord(batch, {
        targetUid: person.uid,
        targetName: getName(person),
        targetEmail: person.email || "",
        action:
          action === "suspend"
            ? "supplier_suspended"
            : "supplier_restored",
        previousRole: "supplier",
        newRole: "supplier",
        previousStatus: person.status,
        newStatus: nextStatus,
      });

      batch.update(userRef, {
        role: "supplier",
        status: nextStatus,
        updatedAt: serverTimestamp(),
        reviewedBy: user.uid,
        reviewedByName: getManagerName(profile),
        lastAuditId: auditId,
      });

      await batch.commit();

      setActionMessage(
        `${getName(person)}: ${
          action === "suspend"
            ? "Supplier suspended."
            : "Supplier restored."
        }`
      );
    } catch (error) {
      console.error("Supplier status update failed:", error);
      setActionMessage(`Action failed: ${error.message}`);
    } finally {
      setBusyUid("");
    }
  }

  // ------------------------------------------------
  // ASSIGN, REASSIGN OR UNASSIGN STOREKEEPER
  // ------------------------------------------------

  async function assignStorekeeper(person, storekeeperUid) {
    if (!user || !profile || busyUid) return;

    const previousUid = person.assignedStorekeeperUid || null;
    const nextUid = storekeeperUid || null;

    if (previousUid === nextUid) return;

    const selectedStorekeeper = nextUid
      ? approvedStorekeepers.find(
          (item) => item.uid === nextUid
        )
      : null;

    if (nextUid && !selectedStorekeeper) {
      setActionMessage(
        "Assignment failed: selected Storekeeper is not approved."
      );
      return;
    }

    let auditAction;

    if (!nextUid) {
      auditAction = "supplier_storekeeper_unassigned";
    } else if (previousUid) {
      auditAction = "supplier_storekeeper_reassigned";
    } else {
      auditAction = "supplier_storekeeper_assigned";
    }

    const previousStorekeeper = staff.find(
      (item) => item.uid === previousUid
    );

    const description = !nextUid
      ? `Remove the Storekeeper from ${getName(person)}?`
      : `${previousUid ? "Change" : "Assign"} Storekeeper for ${getName(person)} to ${getName(selectedStorekeeper)}?`;

    if (!window.confirm(description)) return;

    setBusyUid(person.uid);
    setActionMessage("");

    try {
      const batch = writeBatch(db);
      const supplierRef = doc(db, "users", person.uid);

      const auditId = createAuditRecord(batch, {
        targetUid: person.uid,
        targetName: getName(person),
        targetEmail: person.email || "",
        action: auditAction,

        previousStorekeeperUid: previousUid,
        previousStorekeeperName:
          previousStorekeeper
            ? getName(previousStorekeeper)
            : person.assignedStorekeeperName || null,

        newStorekeeperUid: nextUid,
        newStorekeeperName: selectedStorekeeper
          ? getName(selectedStorekeeper)
          : null,
      });

      batch.update(supplierRef, {
        assignedStorekeeperUid: nextUid,
        assignedStorekeeperName: selectedStorekeeper
          ? getName(selectedStorekeeper)
          : null,
        assignedStorekeeperEmail:
          selectedStorekeeper?.email || null,
        assignedAt: nextUid ? serverTimestamp() : null,
        assignedBy: user.uid,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();

      setActionMessage(
        !nextUid
          ? `Storekeeper removed from ${getName(person)}.`
          : `${getName(selectedStorekeeper)} assigned to ${getName(person)}.`
      );
    } catch (error) {
      console.error("Storekeeper assignment failed:", error);
      setActionMessage(`Assignment failed: ${error.message}`);
    } finally {
      setBusyUid("");
    }
  }

  const assignStorekeeperToOrder = async (order, storekeeper) => {
    try {
      await updateDoc(doc(db, "purchaseOrders", order.id), {
        assignedStorekeeperUid: storekeeper.uid,
        assignedStorekeeperName: getName(storekeeper),
        assignedStorekeeperEmail: storekeeper.email || "",
        assignedAt: serverTimestamp(),
        assignedBy: user.uid,
        updatedAt: serverTimestamp(),
      });

      alert("Storekeeper assigned to this purchase order.");
    } catch (error) {
      console.error("Storekeeper assignment failed:", error);
      alert(error.message || "Could not assign Storekeeper.");
    }
  };

  // ------------------------------------------------
  // OVERVIEW STATISTICS
  // ------------------------------------------------

  const managerStats = [
    {
      label: "Pending Cook Sign-Ins",
      value: staffLoading ? "…" : pendingCooks.length,
      detail: "Awaiting approval",
      icon: "♙",
      color: "text-[#781F00] dark:text-[#E7A184]",
    },
    {
      label: "Pending Supplier Sign-Ins",
      value: staffLoading ? "…" : pendingSuppliers.length,
      detail: "Awaiting approval",
      icon: "▤",
      color: "text-[#A66A16] dark:text-[#E9BB70]",
    },
    {
      label: "Appointed Chief Cook",
      value: staffLoading ? "…" : chiefCooks.length,
      detail: "Current appointments",
      icon: "♨",
      color: "text-[#006A63] dark:text-[#65C7B9]",
    },
    {
      label: "Approved Suppliers",
      value: staffLoading ? "…" : approvedSuppliers.length,
      detail: "Registered suppliers",
      icon: "✓",
      color: "text-[#006A63] dark:text-[#65C7B9]",
    },
    {
      label: "Approved Storekeepers",
      value: staffLoading ? "…" : approvedStorekeepers.length,
      detail: "Available for assignment",
      icon: "♟",
      color: "text-[#A66A16] dark:text-[#E9BB70]",
    },
    {
      label: "Assigned Suppliers",
      value: staffLoading ? "…" : assignedSupplierCount,
      detail: "Suppliers with a Storekeeper",
      icon: "⇄",
      color: "text-[#006A63] dark:text-[#65C7B9]",
    },
  ];

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

  return (
    <DashboardLayout
      role="manager"
      title="Manager Command Center"
    >
      {/* OVERVIEW */}

      <section id="overview" className="scroll-mt-24">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#3B261C] dark:text-[#F1E9DF]">
              Management Overview
            </h3>

            <p className="mt-1 text-sm text-[#82776B] dark:text-[#AAA197]">
              A summary of your kitchen operations
            </p>
          </div>

          <span className="rounded-full border border-[#DCCDBA] bg-[#F1E8DC] px-3 py-1.5 text-[11px] font-semibold text-[#781F00] dark:border-[#594438] dark:bg-[#352820] dark:text-[#E7A184]">
            Live staff records
          </span>
        </div>

        {staffError && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            Unable to load staff: {staffError}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {managerStats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm dark:border-[#39352F] dark:bg-[#211F1B]"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="max-w-[190px] text-sm font-medium leading-5 text-[#766D63] dark:text-[#B8AEA2]">
                  {stat.label}
                </p>

                <span className={`text-2xl ${stat.color}`}>
                  {stat.icon}
                </span>
              </div>

              <p className="mt-5 font-mono text-3xl font-bold text-[#30271F] dark:text-[#F5EDE3]">
                {stat.value}
              </p>

              <p className="mt-2 text-xs text-[#92877A] dark:text-[#A69B90]">
                {stat.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* APPROVALS AND KITCHEN TEAM */}

      <section
        id="cook-approvals"
        className="mt-9 scroll-mt-24 rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm sm:p-6 dark:border-[#39352F] dark:bg-[#211F1B]"
      >
        <SectionHeading
          title="Team, Chief Cook & Staff Approvals"
          description="Review Cook and Supplier registrations, and manage kitchen leadership."
        />

        {actionMessage && (
          <p className="mb-4 rounded-lg bg-[#F1E8DC] p-3 text-sm text-[#514438] dark:bg-[#352820] dark:text-[#E9E1D5]">
            {actionMessage}
          </p>
        )}

        {staffLoading ? (
          <EmptyState
            title="Loading registrations"
            description="Retrieving staff registrations from Firestore."
          />
        ) : (
          <div className="grid gap-6 xl:grid-cols-2">
            <div>
              <h4 className="mb-3 text-sm font-bold text-[#514438] dark:text-[#E9E1D5]">
                Pending Cook Sign-Ins ({pendingCooks.length})
              </h4>

              {pendingCooks.length === 0 ? (
                <EmptyState
                  title="No pending Cook registrations"
                  description="New Cook registration requests will appear here."
                />
              ) : (
                <div className="space-y-3">
                  {pendingCooks.map((person) => (
                    <PendingRegistrationCard
                      key={person.uid}
                      person={person}
                      busyUid={busyUid}
                      onApprove={(p) =>
                        manageRegistration(p, "approve")
                      }
                      onReject={(p) =>
                        manageRegistration(p, "reject")
                      }
                    />
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="mb-3 text-sm font-bold text-[#514438] dark:text-[#E9E1D5]">
                Pending Supplier Sign-Ins ({pendingSuppliers.length})
              </h4>

              {pendingSuppliers.length === 0 ? (
                <EmptyState
                  title="No pending Supplier registrations"
                  description="New Supplier registration requests will appear here."
                />
              ) : (
                <div className="space-y-3">
                  {pendingSuppliers.map((person) => (
                    <PendingRegistrationCard
                      key={person.uid}
                      person={person}
                      busyUid={busyUid}
                      onApprove={(p) =>
                        manageRegistration(p, "approve")
                      }
                      onReject={(p) =>
                        manageRegistration(p, "reject")
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* KITCHEN ROSTER */}

        <div className="mt-8">
          <h4 className="mb-3 text-sm font-bold text-[#514438] dark:text-[#E9E1D5]">
            Kitchen Roster & Chief Cook Appointments
          </h4>

          {staffLoading ? (
            <EmptyState
              title="Loading kitchen roster"
              description="Retrieving approved kitchen staff."
            />
          ) : approvedStaff.length === 0 ? (
            <EmptyState
              title="No approved kitchen staff"
              description="Approved Cooks and Chief Cook appointments will appear here."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {approvedStaff.map((person) => (
                <div
                  key={person.uid}
                  className="rounded-xl border border-[#E9E1D5] p-4 dark:border-[#494239]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                        {getName(person)}
                      </p>

                      <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
                        {person.email}
                      </p>
                    </div>

                    <span className="rounded-full bg-[#F1E8DC] px-3 py-1 text-[10px] font-bold text-[#781F00] dark:bg-[#352820] dark:text-[#E7A184]">
                      {person.role === "chiefCook"
                        ? "Chief Cook"
                        : "Cook"}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {person.role === "cook" ? (
                      <StaffButton
                        variant="primary"
                        disabled={!!busyUid}
                        onClick={() =>
                          manageCook(person, "promote")
                        }
                      >
                        Appoint Chief Cook
                      </StaffButton>
                    ) : (
                      <StaffButton
                        variant="neutral"
                        disabled={!!busyUid}
                        onClick={() =>
                          manageCook(person, "demote")
                        }
                      >
                        Revoke Chief Cook Role
                      </StaffButton>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* STOREKEEPER MANAGEMENT */}

      <section
        id="storekeeper-edits"
        className="mt-6 scroll-mt-24 rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm sm:p-6 dark:border-[#39352F] dark:bg-[#211F1B]"
      >
        <SectionHeading
          title="Storekeeper Management"
          description="View approved Storekeepers and see how many Suppliers are assigned to each person."
        />

        {staffLoading ? (
          <EmptyState
            title="Loading Storekeepers"
            description="Retrieving approved Storekeeper accounts."
          />
        ) : approvedStorekeepers.length === 0 ? (
          <EmptyState
            title="No approved Storekeepers"
            description="Approved Storekeeper accounts will appear here and can then be assigned to Suppliers."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {approvedStorekeepers.map((storekeeper) => {
              const assignedSuppliers = approvedSuppliers.filter(
                (supplier) =>
                  supplier.assignedStorekeeperUid === storekeeper.uid
              );

              return (
                <div
                  key={storekeeper.uid}
                  className="rounded-xl border border-[#E9E1D5] p-4 dark:border-[#494239]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                        {getName(storekeeper)}
                      </p>

                      <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
                        {storekeeper.email}
                      </p>
                    </div>

                    <span className="rounded-full bg-[#E0F0E9] px-3 py-1 text-[10px] font-bold text-[#006A63] dark:bg-[#203B34] dark:text-[#83D3C4]">
                      Approved
                    </span>
                  </div>

                  <div className="mt-4 rounded-lg bg-[#FAF7F1] p-3 dark:bg-[#29251F]">
                    <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
                      Assigned Suppliers
                    </p>

                    <p className="mt-1 font-mono text-2xl font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                      {assignedSuppliers.length}
                    </p>
                  </div>

                  {assignedSuppliers.length > 0 && (
                    <div className="mt-3">
                      <p className="mb-2 text-xs font-bold text-[#514438] dark:text-[#E9E1D5]">
                        Current Suppliers
                      </p>

                      <div className="space-y-2">
                        {assignedSuppliers.map((supplier) => (
                          <div
                            key={supplier.uid}
                            className="rounded-lg border border-[#E9E1D5] px-3 py-2 text-xs dark:border-[#494239]"
                          >
                            <p className="font-semibold text-[#514438] dark:text-[#E9E1D5]">
                              {getName(supplier)}
                            </p>

                            <p className="mt-1 text-[#82776B] dark:text-[#AAA197]">
                              {supplier.email}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SUPPLIERS AND ASSIGNMENTS */}

      <section
        id="suppliers-pay"
        className="mt-6 scroll-mt-24 rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm sm:p-6 dark:border-[#39352F] dark:bg-[#211F1B]"
      >
        <SectionHeading
          title="Suppliers, Agreements & Payments"
          description="Manage Supplier accounts and assign one Storekeeper to each Supplier. A Storekeeper may serve multiple Suppliers."
        />

        {staffLoading ? (
          <EmptyState
            title="Loading suppliers"
            description="Retrieving Supplier accounts."
          />
        ) : approvedSuppliers.length === 0 &&
          suspendedSuppliers.length === 0 ? (
          <EmptyState
            title="No approved suppliers"
            description="Once a Supplier is approved, their account will appear here."
          />
        ) : (
          <>
            <div className="mb-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-[#FAF7F1] p-4 dark:bg-[#29251F]">
                <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
                  Approved Suppliers
                </p>

                <p className="mt-2 font-mono text-2xl font-bold text-[#006A63] dark:text-[#83D3C4]">
                  {approvedSuppliers.length}
                </p>
              </div>

              <div className="rounded-xl bg-[#FAF7F1] p-4 dark:bg-[#29251F]">
                <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
                  Assigned
                </p>

                <p className="mt-2 font-mono text-2xl font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                  {assignedSupplierCount}
                </p>
              </div>

              <div className="rounded-xl bg-[#FAF7F1] p-4 dark:bg-[#29251F]">
                <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
                  Suspended
                </p>

                <p className="mt-2 font-mono text-2xl font-bold text-red-700 dark:text-red-300">
                  {suspendedSuppliers.length}
                </p>
              </div>
            </div>

            {approvedSuppliers.length > 0 && (
              <>
                <h4 className="mb-3 text-sm font-bold text-[#514438] dark:text-[#E9E1D5]">
                  Approved Suppliers
                </h4>

                <div className="grid gap-4 md:grid-cols-2">
                  {approvedSuppliers.map((person) => (
                    <SupplierCard
                      key={person.uid}
                      person={person}
                      storekeepers={approvedStorekeepers}
                      busyUid={busyUid}
                      onAssignStorekeeper={assignStorekeeper}
                      onSuspend={(p) =>
                        manageSupplierStatus(p, "suspend")
                      }
                      onRestore={(p) =>
                        manageSupplierStatus(p, "restore")
                      }
                    />
                  ))}
                </div>
              </>
            )}

            {suspendedSuppliers.length > 0 && (
              <div className="mt-7">
                <h4 className="mb-3 text-sm font-bold text-red-700 dark:text-red-300">
                  Suspended Suppliers
                </h4>

                <div className="grid gap-4 md:grid-cols-2">
                  {suspendedSuppliers.map((person) => (
                    <SupplierCard
                      key={person.uid}
                      person={person}
                      storekeepers={approvedStorekeepers}
                      busyUid={busyUid}
                      onAssignStorekeeper={assignStorekeeper}
                      onSuspend={(p) =>
                        manageSupplierStatus(p, "suspend")
                      }
                      onRestore={(p) =>
                        manageSupplierStatus(p, "restore")
                      }
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <div className="mt-7 border-t border-[#E9E1D5] pt-5 dark:border-[#494239]">
          <p className="text-xs leading-5 text-[#82776B] dark:text-[#AAA197]">
            Purchase agreements, delivery confirmations, receipts and payment records will be connected here when their Firestore workflows and permissions are implemented.
          </p>
        </div>
      </section>

      {/* SUPPLIER MARKETPLACE */}

      <SupplierMarketplace
        suppliers={approvedSuppliers}
        manager={user}
        managerName={getManagerName(profile)}
      />

      {/* PURCHASE ORDERS */}

      <PurchaseOrdersPanel
        orders={orders}
        loading={ordersLoading}
        error={ordersError}
        receipts={receipts}
        storekeepers={approvedStorekeepers}
        onAssignStorekeeper={assignStorekeeperToOrder}
      />

      {/* COOK MEAL DEMAND REPORTS */}

      <DemandReportsPanel
        reports={demandReports}
        loading={demandReportsLoading}
        error={demandReportsError}
        manager={user}
        managerName={getManagerName(profile)}
      />

      {/* DELIVERY RECEIPTS & STOCK APPROVAL */}

      <DeliveryReceiptsPanel
        receipts={receipts}
        loading={receiptsLoading}
        error={receiptsError}
        orders={orders}
        manager={user}
      />

      {/* SUPPLIER COMMUNICATION */}

      <section
        id="supplier-communications"
        className="mt-6 scroll-mt-24 rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm sm:p-6 dark:border-[#39352F] dark:bg-[#211F1B]"
      >
        <SectionHeading
          title="Supplier Communication"
          description="Contact registered Suppliers while the shared in-app messaging feature is being connected."
        />

        {approvedSuppliers.length === 0 ? (
          <EmptyState
            title="No approved Suppliers"
            description="Approved Supplier contacts will appear here."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {approvedSuppliers.map((person) => (
              <div
                key={person.uid}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E9E1D5] p-4 dark:border-[#494239]"
              >
                <div>
                  <p className="text-sm font-bold text-[#3B261C] dark:text-[#F1E9DF]">
                    {getName(person)}
                  </p>

                  <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
                    {person.email}
                  </p>
                </div>

                <a
                  href={`mailto:${person.email || ""}`}
                  className="rounded-lg bg-[#781F00] px-3 py-2 text-xs font-semibold text-white hover:bg-[#5F1900]"
                >
                  Send Email
                </a>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AUDIT HISTORY */}

      <section
        id="audit-history"
        className="mt-6 scroll-mt-24 rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm sm:p-6 dark:border-[#39352F] dark:bg-[#211F1B]"
      >
        <SectionHeading
          title="Management Audit History"
          description="Recent approvals, role changes, Supplier status changes and Storekeeper assignments."
        />

        {auditError && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            Unable to load audit history: {auditError}
          </p>
        )}

        {auditLoading ? (
          <EmptyState
            title="Loading audit history"
            description="Retrieving recent management actions."
          />
        ) : auditLogs.length === 0 ? (
          <EmptyState
            title="No audit records yet"
            description="Management actions will be recorded here."
          />
        ) : (
          <div className="space-y-3">
            {auditLogs.map((record) => (
              <AuditCard
                key={record.id}
                record={record}
              />
            ))}
          </div>
        )}
      </section>

      {/* BROADCASTS AND CHAT */}

      <section
        id="broadcasts-chat"
        className="mt-6 scroll-mt-24 rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm sm:p-6 dark:border-[#39352F] dark:bg-[#211F1B]"
      >
        <SectionHeading
          title="Broadcasts & Chat"
          description="Communicate with kitchen staff and Suppliers."
        />

        <EmptyState
          title="In-app messaging is not connected yet"
          description="The shared messaging collection and its security rules need to be implemented before messages can be sent or received here."
        />
      </section>
    </DashboardLayout>
  );
}