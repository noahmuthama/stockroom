
import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  runTransaction,
} from "firebase/firestore";

import { db } from "../../firebase/firebase";
import { useAuth } from "../../context/AuthContext";
import DashboardLayout from "../../components/DashboardLayout";
import ReceiptCard from "../../components/ReceiptCard";

// --------------------------------------------------
// REUSABLE COMPONENTS
// --------------------------------------------------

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

function Detail({ label, value }) {
  if (value === undefined || value === null || value === "") return null;

  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-wide text-[#92877A] dark:text-[#A69B90]">
        {label}
      </p>
      <p className="mt-1 break-words text-sm text-[#514438] dark:text-[#E9E1D5]">
        {String(value)}
      </p>
    </div>
  );
}

function StatusPill({ status }) {
  const value = String(status || "pending").replace(/_/g, " ");
  const normalized = value.toLowerCase();

  const color =
    normalized === "accepted" || normalized === "approved"
      ? "bg-[#E8F3E9] text-[#287342] dark:bg-[#20382A] dark:text-[#8ED0A1]"
      : normalized === "rejected" || normalized === "cancelled"
      ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300"
      : normalized === "submitted"
      ? "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
      : normalized === "queried"
      ? "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
      : "bg-[#F2E9DC] text-[#80633D] dark:bg-[#3B3023] dark:text-[#E9BB70]";

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${color}`}>
      {value}
    </span>
  );
}

// --------------------------------------------------
// SUPPLIER CARD
// --------------------------------------------------

function SupplierCard({ supplier }) {
  const name =
    supplier.fullName ||
    supplier["full Name"] ||
    supplier.businessName ||
    "Unnamed Supplier";

  const email = supplier.email || "";
  const phone = supplier.phone || supplier.phoneNumber || "";
  const business =
    supplier.businessName ||
    supplier.companyName ||
    supplier.company ||
    "";

  const location =
    supplier.location ||
    supplier.address ||
    supplier.businessAddress ||
    "";

  const products =
    supplier.products ||
    supplier.productsSupplied ||
    supplier.supplyCategories ||
    "";

  const deliveryInfo =
    supplier.deliveryArea ||
    supplier.deliveryLocation ||
    supplier.deliveryTerms ||
    "";

  const productText = Array.isArray(products)
    ? products.join(", ")
    : products;

  return (
    <article className="rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm dark:border-[#39352F] dark:bg-[#211F1B]">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h4 className="font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
            {name}
          </h4>
          {business && (
            <p className="mt-1 text-sm text-[#82776B] dark:text-[#AAA197]">
              {business}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {email && (
            <a
              href={`mailto:${email}`}
              className="rounded-lg bg-[#781F00] px-3 py-2 text-xs font-semibold text-white hover:bg-[#5F1900]"
            >
              Email Supplier
            </a>
          )}
          {phone && (
            <a
              href={`tel:${phone}`}
              className="rounded-lg border border-[#DCCFBE] px-3 py-2 text-xs font-semibold text-[#514438] dark:border-[#494239] dark:text-[#E9E1D5]"
            >
              Call Supplier
            </a>
          )}
        </div>
      </div>

      <div className="my-5 border-t border-[#EEE7DD] dark:border-[#39352F]" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Detail label="Email address" value={email} />
        <Detail label="Phone number" value={phone} />
        <Detail label="Business name" value={business} />
        <Detail label="Business location" value={location} />
        <Detail label="Products supplied" value={productText} />
        <Detail label="Delivery information" value={deliveryInfo} />
      </div>

      {!email && !phone && (
        <p className="mt-4 rounded-lg bg-[#FFF4E5] p-3 text-xs text-[#8A5A18] dark:bg-[#3B2D1B] dark:text-[#E9BB70]">
          No contact details are available. Ask the Manager to update this
          Supplier's profile.
        </p>
      )}
    </article>
  );
}

// --------------------------------------------------
// PURCHASE ORDER CARD
// --------------------------------------------------

function PurchaseOrderCard({ order }) {
  const items = Array.isArray(order.items) ? order.items : [];

  const total = items.reduce(
    (sum, item) =>
      sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
    0
  );

  return (
    <article className="rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm dark:border-[#39352F] dark:bg-[#211F1B]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
            {order.supplierName || "Supplier"}
          </h4>
          <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
            Purchase Order: {order.id}
          </p>
          <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
            Expected delivery: {order.expectedDeliveryDate || "Not specified"}
          </p>
        </div>

        <div className="flex flex-col items-end gap-2">
          <StatusPill status={order.status} />
          <span className="text-[11px] text-[#82776B] dark:text-[#AAA197]">
            Receipt: {order.receiptStatus || "Not submitted"}
          </span>
        </div>
      </div>

      <div className="my-4 border-t border-[#EEE7DD] dark:border-[#39352F]" />

      <h5 className="mb-3 text-xs font-bold uppercase tracking-wide text-[#82776B] dark:text-[#AAA197]">
        Ordered products and agreed prices
      </h5>

      {items.length === 0 ? (
        <p className="text-sm text-[#82776B] dark:text-[#AAA197]">
          No product details were saved on this purchase order.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item, index) => (
            <div
              key={item.productId || `${item.productName}-${index}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#FAF7F1] p-3 dark:bg-[#29251F]"
            >
              <div>
                <p className="text-sm font-semibold text-[#514438] dark:text-[#E9E1D5]">
                  {item.productName || "Product"}
                </p>
                <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
                  Quantity: {item.quantity || 0} {item.unit || ""}
                </p>
              </div>

              <div className="text-right">
                <p className="text-sm font-semibold text-[#514438] dark:text-[#E9E1D5]">
                  KSh {Number(item.unitPrice || 0).toLocaleString()}
                </p>
                <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
                  Line total: KSh{" "}
                  {(Number(item.quantity || 0) * Number(item.unitPrice || 0)).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEE7DD] pt-4 dark:border-[#39352F]">
        <div>
          <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
            Total agreement value
          </p>
          <p className="text-lg font-bold text-[#781F00] dark:text-[#E7A184]">
            KSh {total.toLocaleString()}
          </p>
        </div>
        {order.managerName && (
          <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
            Manager: {order.managerName}
          </p>
        )}
      </div>
    </article>
  );
}

// --------------------------------------------------
// DELIVERY INSPECTION
// --------------------------------------------------

function DeliveryInspectionCard({ order, storekeeperUid, storekeeperName }) {
  const [lines, setLines] = useState(() =>
    (order.items || []).map((item) => ({
      ...item,
      deliveredQuantity: "",
      acceptedQuantity: "",
      conditionNotes: "",
    }))
  );

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const updateLine = (index, field, value) => {
    setLines((current) =>
      current.map((line, i) =>
        i === index ? { ...line, [field]: value } : line
      )
    );
  };

  const totals = useMemo(
    () =>
      lines.reduce(
        (result, line) => {
          const delivered = Number(line.deliveredQuantity || 0);
          const accepted = Number(line.acceptedQuantity || 0);
          const ordered = Number(line.quantity || 0);

          result.accepted += accepted;
          result.payable += accepted * Number(line.unitPrice || 0);
          result.shortages += Math.max(0, ordered - delivered);
          result.rejected += Math.max(0, delivered - accepted);

          return result;
        },
        { accepted: 0, payable: 0, shortages: 0, rejected: 0 }
      ),
    [lines]
  );

  const submitReceipt = async () => {
    setMessage("");

    if (lines.length === 0) {
      setMessage("This purchase order has no product lines to inspect.");
      return;
    }

    for (const line of lines) {
      const delivered = Number(line.deliveredQuantity);
      const accepted = Number(line.acceptedQuantity);
      const ordered = Number(line.quantity);

      if (
        line.deliveredQuantity === "" ||
        line.acceptedQuantity === "" ||
        !Number.isFinite(delivered) ||
        !Number.isFinite(accepted) ||
        delivered < 0 ||
        accepted < 0 ||
        accepted > delivered ||
        delivered > ordered
      ) {
        setMessage(
          `Check quantities for ${line.productName}. Accepted cannot exceed delivered, and delivered cannot exceed ordered.`
        );
        return;
      }
    }

    setSubmitting(true);

    try {
      const orderRef = doc(db, "purchaseOrders", order.id);
      const receiptRef = doc(collection(db, "deliveryReceipts"));

      const receiptItems = lines.map((line) => {
        const delivered = Number(line.deliveredQuantity);
        const accepted = Number(line.acceptedQuantity);
        const ordered = Number(line.quantity);

        return {
          productId: line.productId || "",
          productName: line.productName || "Product",
          unit: line.unit || "",
          orderedQuantity: ordered,
          agreedUnitPrice: Number(line.unitPrice || 0),
          deliveredQuantity: delivered,
          acceptedQuantity: accepted,
          rejectedQuantity: delivered - accepted,
          shortageQuantity: ordered - delivered,
          linePayable: accepted * Number(line.unitPrice || 0),
          conditionNotes: line.conditionNotes || "",
        };
      });

      const totalPayable = receiptItems.reduce(
        (sum, item) => sum + item.linePayable,
        0
      );

      await runTransaction(db, async (transaction) => {
        const orderSnapshot = await transaction.get(orderRef);

        if (!orderSnapshot.exists()) {
          throw new Error("This purchase order no longer exists.");
        }

        const latestOrder = orderSnapshot.data();

        if (latestOrder.assignedStorekeeperUid !== storekeeperUid) {
          throw new Error("You are no longer assigned to this order.");
        }

        if (latestOrder.status !== "accepted") {
          throw new Error("Only accepted orders can receive a delivery receipt.");
        }

        if (latestOrder.receiptStatus === "submitted") {
          throw new Error("A receipt has already been submitted for this order.");
        }

        transaction.set(receiptRef, {
          orderId: order.id,
          supplierUid: latestOrder.supplierUid,
          supplierName: latestOrder.supplierName,
          managerUid: latestOrder.managerUid,
          storekeeperUid,
          storekeeperName,
          items: receiptItems,
          totalOrdered: receiptItems.reduce((sum, item) => sum + item.orderedQuantity, 0),
          totalDelivered: receiptItems.reduce((sum, item) => sum + item.deliveredQuantity, 0),
          totalAccepted: receiptItems.reduce((sum, item) => sum + item.acceptedQuantity, 0),
          totalRejected: receiptItems.reduce((sum, item) => sum + item.rejectedQuantity, 0),
          totalShortage: receiptItems.reduce((sum, item) => sum + item.shortageQuantity, 0),
          totalPayable,
          currency: "KES",
          status: "submitted",
          createdAt: serverTimestamp(),
        });

        transaction.update(orderRef, {
          receiptStatus: "submitted",
          receiptId: receiptRef.id,
          updatedAt: serverTimestamp(),
        });
      });

      setMessage("Delivery receipt submitted successfully.");
    } catch (error) {
      console.error("Receipt submission error:", error);
      setMessage(error.message || "Could not submit the delivery receipt.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <article className="rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm dark:border-[#39352F] dark:bg-[#211F1B]">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h4 className="font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
            {order.supplierName || "Supplier"}
          </h4>
          <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
            Order: {order.id}
          </p>
          <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
            Expected delivery: {order.expectedDeliveryDate || "Not specified"}
          </p>
        </div>
        <StatusPill status="accepted" />
      </div>

      <div className="my-4 border-t border-[#EEE7DD] dark:border-[#39352F]" />

      <div className="space-y-4">
        {lines.map((line, index) => (
          <div
            key={line.productId || index}
            className="rounded-xl bg-[#FAF7F1] p-4 dark:bg-[#29251F]"
          >
            <p className="font-semibold text-[#514438] dark:text-[#E9E1D5]">
              {line.productName}
            </p>
            <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
              Ordered: {line.quantity} {line.unit} · Agreed price: KSh{" "}
              {Number(line.unitPrice || 0).toLocaleString()}
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium text-[#514438] dark:text-[#E9E1D5]">
                Quantity physically delivered
                <input
                  type="number"
                  min="0"
                  max={line.quantity}
                  step="any"
                  value={line.deliveredQuantity}
                  onChange={(e) => updateLine(index, "deliveredQuantity", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#DCCFBE] bg-white p-2 text-sm dark:border-[#494239] dark:bg-[#211F1B] dark:text-white"
                />
              </label>

              <label className="text-xs font-medium text-[#514438] dark:text-[#E9E1D5]">
                Quantity accepted (good condition)
                <input
                  type="number"
                  min="0"
                  max={line.quantity}
                  step="any"
                  value={line.acceptedQuantity}
                  onChange={(e) => updateLine(index, "acceptedQuantity", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#DCCFBE] bg-white p-2 text-sm dark:border-[#494239] dark:bg-[#211F1B] dark:text-white"
                />
              </label>
            </div>

            <label className="mt-3 block text-xs font-medium text-[#514438] dark:text-[#E9E1D5]">
              Damages, quality problems or other notes
              <textarea
                rows="2"
                value={line.conditionNotes}
                onChange={(e) => updateLine(index, "conditionNotes", e.target.value)}
                placeholder="Describe damaged, spoiled or rejected goods..."
                className="mt-1 w-full rounded-lg border border-[#DCCFBE] bg-white p-2 text-sm dark:border-[#494239] dark:bg-[#211F1B] dark:text-white"
              />
            </label>

            <p className="mt-2 text-xs text-[#82776B] dark:text-[#AAA197]">
              Rejected: {Math.max(0, Number(line.deliveredQuantity || 0) - Number(line.acceptedQuantity || 0))}
              {" · "}Shortage: {Math.max(0, Number(line.quantity || 0) - Number(line.deliveredQuantity || 0))}
              {" · "}Payable: KSh{" "}
              {(Number(line.acceptedQuantity || 0) * Number(line.unitPrice || 0)).toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-5 rounded-xl bg-[#F2E9DC] p-4 dark:bg-[#302820]">
        <h4 className="font-semibold text-[#3B261C] dark:text-[#F1E9DF]">
          Delivery summary
        </h4>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <p>Accepted: {totals.accepted}</p>
          <p>Rejected: {totals.rejected}</p>
          <p>Shortages: {totals.shortages}</p>
          <p className="font-bold">Actual payable: KSh {totals.payable.toLocaleString()}</p>
        </div>
      </div>

      {message && (
        <p className="mt-3 rounded-lg bg-[#FAF7F1] p-3 text-sm text-[#514438] dark:bg-[#29251F] dark:text-[#E9E1D5]">
          {message}
        </p>
      )}

      <button
        type="button"
        disabled={submitting || order.receiptStatus === "submitted"}
        onClick={submitReceipt}
        className="mt-4 w-full rounded-xl bg-[#781F00] px-4 py-3 text-sm font-semibold text-white hover:bg-[#5F1900] disabled:opacity-50"
      >
        {submitting
          ? "Submitting receipt..."
          : order.receiptStatus === "submitted"
          ? "Receipt already submitted"
          : "Submit delivery receipt"}
      </button>
    </article>
  );
}

// --------------------------------------------------
// MAIN STOREKEEPER DASHBOARD
// --------------------------------------------------

export default function StorekeeperDashboard() {
  const { user, profile } = useAuth();

  const [assignedOrders, setAssignedOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [orderError, setOrderError] = useState("");

  const [receipts, setReceipts] = useState([]);
  const [loadingReceipts, setLoadingReceipts] = useState(true);
  const [receiptError, setReceiptError] = useState("");

  const [suppliers, setSuppliers] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [supplierError, setSupplierError] = useState("");

  // ------------------------------------------
  // LIVE PURCHASE ORDERS
  // ------------------------------------------

  useEffect(() => {
    if (!user?.uid) {
      setAssignedOrders([]);
      setLoadingOrders(false);
      return;
    }

    setLoadingOrders(true);
    setOrderError("");

    const ordersQuery = query(
      collection(db, "purchaseOrders"),
      where("assignedStorekeeperUid", "==", user.uid)
    );

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const orders = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        orders.sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() || 0) -
            (a.createdAt?.toMillis?.() || 0)
        );

        setAssignedOrders(orders);
        setLoadingOrders(false);
        setOrderError("");
      },
      (error) => {
        console.error("Assigned orders error:", error);
        setOrderError(
          error.code === "permission-denied"
            ? "You do not have permission to view assigned purchase orders. Check the Firestore rules."
            : error.message || "Unable to load assigned purchase orders."
        );
        setLoadingOrders(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // ------------------------------------------
  // LIVE DELIVERY RECEIPTS
  // ------------------------------------------

  useEffect(() => {
    if (!user?.uid) {
      setReceipts([]);
      setLoadingReceipts(false);
      return;
    }

    setLoadingReceipts(true);
    setReceiptError("");

    const receiptsQuery = query(
      collection(db, "deliveryReceipts"),
      where("storekeeperUid", "==", user.uid)
    );

    const unsubscribe = onSnapshot(
      receiptsQuery,
      (snapshot) => {
        const list = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        list.sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() || 0) -
            (a.createdAt?.toMillis?.() || 0)
        );

        setReceipts(list);
        setLoadingReceipts(false);
        setReceiptError("");
      },
      (error) => {
        console.error("Receipts listener error:", error);
        setReceiptError(error.message || "Unable to load receipts.");
        setLoadingReceipts(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // ------------------------------------------
  // LIVE ASSIGNED SUPPLIERS
  // ------------------------------------------

  useEffect(() => {
    if (!user?.uid) {
      setSuppliers([]);
      setLoadingSuppliers(false);
      return;
    }

    setLoadingSuppliers(true);
    setSupplierError("");

    const assignedSuppliersQuery = query(
      collection(db, "users"),
      where("role", "==", "supplier"),
      where("assignedStorekeeperUid", "==", user.uid)
    );

    const unsubscribe = onSnapshot(
      assignedSuppliersQuery,
      (snapshot) => {
        setSuppliers(
          snapshot.docs.map((item) => ({
            uid: item.id,
            ...item.data(),
          }))
        );
        setLoadingSuppliers(false);
        setSupplierError("");
      },
      (error) => {
        console.error("Assigned suppliers listener error:", error);
        setSupplierError(
          error.code === "permission-denied"
            ? "You do not currently have permission to view assigned Suppliers. Check the Firestore rules."
            : "Unable to load assigned Suppliers."
        );
        setLoadingSuppliers(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // ------------------------------------------
  // DERIVED DATA
  // ------------------------------------------

  const storekeeperName =
    profile?.fullName ||
    profile?.["full Name"] ||
    user?.displayName ||
    "Storekeeper";

  const incomingOrders = useMemo(
    () =>
      assignedOrders.filter(
        (order) =>
          order.status === "accepted" &&
          order.receiptStatus !== "submitted"
      ),
    [assignedOrders]
  );

  const contactableSuppliers = useMemo(
    () =>
      suppliers.filter(
        (supplier) =>
          supplier.email || supplier.phone || supplier.phoneNumber
      ).length,
    [suppliers]
  );

  const stats = [
    {
      label: "Assigned Purchase Orders",
      value: assignedOrders.length,
      icon: "▣",
    },
    {
      label: "Incoming Deliveries",
      value: incomingOrders.length,
      icon: "↗",
    },
    {
      label: "Submitted Receipts",
      value: receipts.length,
      icon: "▤",
    },
    {
      label: "Assigned Suppliers",
      value: suppliers.length,
      icon: "☎",
    },
  ];

  // ------------------------------------------
  // DASHBOARD
  // ------------------------------------------

  return (
    <DashboardLayout
      role="storekeeper"
      title="Storekeeper Dashboard"
    >
      {/* OVERVIEW */}
      <section id="overview" className="scroll-mt-24">
        <div className="mb-5">
          <h3 className="font-serif text-lg font-bold text-[#3B261C] dark:text-[#F1E9DF]">
            Welcome, {storekeeperName}
          </h3>
          <p className="mt-1 text-sm text-[#82776B] dark:text-[#AAA197]">
            Manage assigned purchase orders, inspect deliveries and submit
            delivery receipts.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm dark:border-[#39352F] dark:bg-[#211F1B]"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-[#766D63] dark:text-[#B8AEA2]">
                  {stat.label}
                </p>
                <span className="text-2xl text-[#781F00] dark:text-[#E7A184]">
                  {stat.icon}
                </span>
              </div>
              <p className="mt-5 font-mono text-3xl font-bold text-[#30271F] dark:text-[#F5EDE3]">
                {loadingOrders && stat.label !== "Submitted Receipts" && stat.label !== "Assigned Suppliers"
                  ? "..."
                  : stat.label === "Submitted Receipts" && loadingReceipts
                  ? "..."
                  : stat.label === "Assigned Suppliers" && loadingSuppliers
                  ? "..."
                  : stat.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ASSIGNED PURCHASE ORDERS */}
      <section
        id="assigned-orders"
        className="mt-6 scroll-mt-24 rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm sm:p-6 dark:border-[#39352F] dark:bg-[#211F1B]"
      >
        <SectionHeading
          title="My Assigned Purchase Orders"
          description="Purchase orders assigned to you by the Manager, including their current status and agreed products."
        />

        {loadingOrders ? (
          <p className="py-6 text-center text-sm text-[#82776B]">
            Loading assigned orders...
          </p>
        ) : orderError ? (
          <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {orderError}
          </p>
        ) : assignedOrders.length === 0 ? (
          <EmptyState
            title="No purchase orders assigned yet"
            description="Purchase orders assigned to your account by the Manager will appear here."
          />
        ) : (
          <div className="space-y-4">
            {assignedOrders.map((order) => (
              <PurchaseOrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </section>

      {/* INCOMING DELIVERIES */}
      <section
        id="incoming-deliveries"
        className="mt-6 scroll-mt-24 rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm sm:p-6 dark:border-[#39352F] dark:bg-[#211F1B]"
      >
        <SectionHeading
          title="Incoming Deliveries & Inspection"
          description="Inspect accepted purchase orders, record actual quantities received and submit the delivery receipt."
        />

        {loadingOrders ? (
          <p className="py-6 text-center text-sm text-[#82776B]">
            Loading incoming deliveries...
          </p>
        ) : orderError ? (
          <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {orderError}
          </p>
        ) : incomingOrders.length === 0 ? (
          <EmptyState
            title="No incoming deliveries awaiting inspection"
            description="Accepted purchase orders assigned to you will appear here until their delivery receipt is submitted."
          />
        ) : (
          <div className="space-y-5">
            {incomingOrders.map((order) => (
              <DeliveryInspectionCard
                key={order.id}
                order={order}
                storekeeperUid={user.uid}
                storekeeperName={storekeeperName}
              />
            ))}
          </div>
        )}
      </section>

      {/* SUBMITTED RECEIPTS */}
      <section
        id="my-receipts"
        className="mt-6 scroll-mt-24 rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm sm:p-6 dark:border-[#39352F] dark:bg-[#211F1B]"
      >
        <SectionHeading
          title="My Submitted Receipts"
          description="Track delivery receipts submitted by you and their Manager review status."
        />

        {receiptError && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
            {receiptError}
          </p>
        )}

        {loadingReceipts ? (
          <p className="py-6 text-center text-sm text-[#82776B]">
            Loading receipts...
          </p>
        ) : receipts.length === 0 ? (
          <EmptyState
            title="No receipts submitted yet"
            description="Receipts submitted after delivery inspection will appear here."
          />
        ) : (
          <div className="space-y-3">
            {receipts.map((receipt) => (
              <ReceiptCard key={receipt.id} receipt={receipt} />
            ))}
          </div>
        )}
      </section>

      {/* ASSIGNED SUPPLIERS */}
      <section
        id="assigned-suppliers"
        className="mt-6 scroll-mt-24 rounded-2xl border border-[#E9E1D5] bg-white p-5 shadow-sm sm:p-6 dark:border-[#39352F] dark:bg-[#211F1B]"
      >
        <SectionHeading
          title="My Assigned Suppliers"
          description="Contact the Suppliers assigned to you by the Manager."
        />

        {loadingSuppliers ? (
          <p className="py-8 text-center text-sm text-[#82776B] dark:text-[#AAA197]">
            Loading your assigned Suppliers...
          </p>
        ) : supplierError ? (
          <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            {supplierError}
          </p>
        ) : suppliers.length === 0 ? (
          <EmptyState
            title="No Suppliers assigned yet"
            description="Suppliers assigned to your account by the Manager will appear here."
          />
        ) : (
          <div className="space-y-4">
            {suppliers.map((supplier) => (
              <SupplierCard key={supplier.uid} supplier={supplier} />
            ))}
          </div>
        )}
      </section>
    </DashboardLayout>
  );
}
