import { useEffect, useMemo, useState } from "react";

import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  where,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../../firebase/firebase";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";

function Panel({ children, className = "", id }) {
  return (
    <section
      id={id}
      className={`rounded-xl border border-[#DECFC4] bg-white p-5 shadow-sm dark:border-[#494239] dark:bg-[#211F1B] sm:p-6 ${className}`}
    >
      {children}
    </section>
  );
}

function SectionTitle({ children, description }) {
  return (
    <div>
      <h2 className="font-semibold text-lg text-[#3B261C] dark:text-[#F1E9DF]">
        {children}
      </h2>

      {description && (
        <p className="mt-1 text-sm text-[#82776B] dark:text-[#AAA197]">
          {description}
        </p>
      )}
    </div>
  );
}

function EmptyState({ icon, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#DCCFBE] bg-[#FAF7F1] px-5 py-10 text-center dark:border-[#494239] dark:bg-[#25221E]">
      <span className="material-symbols-outlined mb-3 text-4xl text-[#82776B] dark:text-[#AAA197]">
        {icon}
      </span>

      <h3 className="font-semibold text-sm text-[#514438] dark:text-[#E9E1D5]">
        {title}
      </h3>

      <p className="mt-2 max-w-sm text-xs leading-5 text-[#82776B] dark:text-[#AAA197]">
        {description}
      </p>
    </div>
  );
}

function SummaryCard({ label, value, detail, icon, accent }) {
  return (
    <div className="rounded-xl border border-[#DECFC4] bg-white p-5 dark:border-[#494239] dark:bg-[#211F1B]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-[#766D63] dark:text-[#B8AEA2]">
          {label}
        </p>

        <span className={`material-symbols-outlined text-2xl ${accent}`}>
          {icon}
        </span>
      </div>

      <p className="mt-5 font-mono text-3xl font-bold text-[#30271F] dark:text-[#F5EDE3]">
        {value}
      </p>

      <p className="mt-2 text-xs text-[#92877A] dark:text-[#A69B90]">
        {detail}
      </p>
    </div>
  );
}

function SupplierNavLink({ href, icon, children }) {
  return (
    <a
      href={href}
      className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#DECFC4] bg-white px-4 py-2.5 text-xs font-semibold text-[#57423C] transition hover:bg-[#F1EDE7] dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#DEC0B7] dark:hover:bg-[#302B25]"
    >
      <span className="material-symbols-outlined text-lg">{icon}</span>
      {children}
    </a>
  );
}

// Defined outside the component so it keeps a stable reference
const initialProductForm = {
  productName: "",
  category: "Grains",
  unit: "kg",
  availableQuantity: "",
  unitPrice: "",
  minimumOrder: "",
  availability: "available",
  description: "",
};

export default function SupplierDashboard() {
  const { user, profile } = useAuth();

  const [account, setAccount] = useState(profile || null);
  const [accountLoading, setAccountLoading] = useState(true);
  const [accountError, setAccountError] = useState("");

  const [agreementSearch, setAgreementSearch] = useState("");

  // ------------------------------------------------
  // PRODUCT CATALOGUE STATE
  // ------------------------------------------------

  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [productSaving, setProductSaving] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);

  const [productForm, setProductForm] = useState(initialProductForm);
  const [productMessage, setProductMessage] = useState("");

  // ------------------------------------------------
  // LIVE ORDERS AND RECEIPTS STATE
  // ------------------------------------------------

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");

  const [receipts, setReceipts] = useState([]);
  const [receiptsLoading, setReceiptsLoading] = useState(true);
  const [receiptsError, setReceiptsError] = useState("");

  const [orderActionId, setOrderActionId] = useState(null);
  const [orderActionMessage, setOrderActionMessage] = useState("");

  // ------------------------------------------------
  // LIVE SUPPLIER PROFILE AND STOREKEEPER ASSIGNMENT
  // ------------------------------------------------

  useEffect(() => {
    if (!user?.uid) {
      setAccountLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(
      doc(db, "users", user.uid),
      (snapshot) => {
        if (snapshot.exists()) {
          setAccount({
            uid: snapshot.id,
            ...snapshot.data(),
          });
        } else {
          setAccount(profile || null);
        }

        setAccountLoading(false);
        setAccountError("");
      },
      (error) => {
        console.error("Supplier profile listener failed:", error);
        setAccountError(error.message);
        setAccountLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid, profile]);

  // ------------------------------------------------
  // LIVE SUPPLIER PRODUCTS LISTENER
  // ------------------------------------------------

  useEffect(() => {
    if (!user?.uid) {
      setProducts([]);
      setProductsLoading(false);
      return;
    }

    setProductsLoading(true);
    setProductsError("");

    const productsQuery = query(
      collection(db, "supplierProducts"),
      where("supplierUid", "==", user.uid)
    );

    const unsubscribe = onSnapshot(
      productsQuery,
      (snapshot) => {
        const productList = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setProducts(productList);
        setProductsLoading(false);
        setProductsError("");
      },
      (error) => {
        console.error("Supplier products listener failed:", error);
        setProductsError(
          error.code === "permission-denied"
            ? "You do not have permission to access your product catalogue. Check your Firestore rules."
            : error.message
        );
        setProductsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // ------------------------------------------------
  // LIVE MANAGER PURCHASE ORDERS / AGREEMENTS
  // ------------------------------------------------

  useEffect(() => {
    if (!user?.uid) {
      setOrders([]);
      setOrdersLoading(false);
      return;
    }

    setOrdersLoading(true);
    setOrdersError("");

    const ordersQuery = query(
      collection(db, "purchaseOrders"),
      where("supplierUid", "==", user.uid)
    );

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const orderList = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        orderList.sort((a, b) => {
          const dateA = a.createdAt?.toMillis?.() || 0;
          const dateB = b.createdAt?.toMillis?.() || 0;
          return dateB - dateA;
        });

        setOrders(orderList);
        setOrdersLoading(false);
        setOrdersError("");
      },
      (error) => {
        console.error("Supplier purchase orders listener failed:", error);

        setOrdersError(
          error.code === "permission-denied"
            ? "Access denied. Firestore rules must allow this Supplier to read purchase orders where supplierUid matches their account."
            : error.message
        );

        setOrdersLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // ------------------------------------------------
  // LIVE DELIVERY RECEIPTS
  // ------------------------------------------------

  useEffect(() => {
    if (!user?.uid) {
      setReceipts([]);
      setReceiptsLoading(false);
      return;
    }

    setReceiptsLoading(true);
    setReceiptsError("");

    const receiptsQuery = query(
      collection(db, "deliveryReceipts"),
      where("supplierUid", "==", user.uid)
    );

    const unsubscribe = onSnapshot(
      receiptsQuery,
      (snapshot) => {
        const receiptList = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        receiptList.sort((a, b) => {
          const dateA = a.createdAt?.toMillis?.() || 0;
          const dateB = b.createdAt?.toMillis?.() || 0;
          return dateB - dateA;
        });

        setReceipts(receiptList);
        setReceiptsLoading(false);
        setReceiptsError("");
      },
      (error) => {
        console.error("Supplier receipts listener failed:", error);

        setReceiptsError(
          error.code === "permission-denied"
            ? "You cannot read these delivery receipts. Check your Firestore rules."
            : error.message
        );

        setReceiptsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // ------------------------------------------------
  // LIVE ASSIGNED STOREKEEPER INFORMATION
  // ------------------------------------------------

  const assignedStorekeeper = useMemo(() => {
    if (!account?.assignedStorekeeperUid) {
      return null;
    }

    return {
      uid: account.assignedStorekeeperUid,
      name: account.assignedStorekeeperName || "Assigned Storekeeper",
      email: account.assignedStorekeeperEmail || "",
    };
  }, [
    account?.assignedStorekeeperUid,
    account?.assignedStorekeeperName,
    account?.assignedStorekeeperEmail,
  ]);

  const filteredAgreements = useMemo(() => {
    const search = agreementSearch.toLowerCase();

    return orders.filter((order) => {
      const searchable = [
        order.id,
        order.reference,
        order.title,
        order.supplierName,
        order.status,
        order.managerName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(search);
    });
  }, [orders, agreementSearch]);

  // ------------------------------------------------
  // SUPPLIER ORDER RESPONSE (ACCEPT / REJECT)
  // ------------------------------------------------

  async function respondToOrder(order, decision) {
    if (!user?.uid) {
      setOrderActionMessage("Please sign in again.");
      return;
    }

    if (!["accepted", "rejected"].includes(decision)) return;

    if (order.supplierUid !== user.uid) {
      setOrderActionMessage("You cannot respond to another Supplier's order.");
      return;
    }

    if (order.status !== "pending_supplier") {
      setOrderActionMessage(
        `This order cannot be responded to. Current status: ${order.status}`
      );
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to ${decision.replace("ed", "")} this purchase order?`
    );

    if (!confirmed) return;

    setOrderActionId(order.id);
    setOrderActionMessage("");

    try {
      await updateDoc(doc(db, "purchaseOrders", order.id), {
        status: decision,
        supplierResponse: decision,
        respondedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setOrderActionMessage(`Purchase order successfully ${decision}.`);
    } catch (error) {
      console.error("Supplier order response failed:", error);

      setOrderActionMessage(
        error.code === "permission-denied"
          ? "Firestore rejected the response. Check Supplier approval and purchase order ownership."
          : error.message
      );
    } finally {
      setOrderActionId(null);
    }
  }

  // ------------------------------------------------
  // PRODUCT FORM FUNCTIONS
  // ------------------------------------------------

  function handleProductChange(e) {
    const { name, value } = e.target;

    setProductForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function resetProductForm() {
    setProductForm(initialProductForm);
    setEditingProductId(null);
    setProductMessage("");
  }

  function handleEditProduct(product) {
    setEditingProductId(product.id);

    setProductForm({
      productName: product.productName || "",
      category: product.category || "Grains",
      unit: product.unit || "kg",
      availableQuantity: String(product.availableQuantity ?? ""),
      unitPrice: String(product.unitPrice ?? ""),
      minimumOrder: String(product.minimumOrder ?? ""),
      availability: product.availability || "available",
      description: product.description || "",
    });

    setProductMessage("");

    document.getElementById("my-products")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  async function handleProductSubmit(e) {
    e.preventDefault();

    if (!user?.uid) {
      setProductMessage("Please sign in again.");
      return;
    }

    const quantity = Number(productForm.availableQuantity);
    const price = Number(productForm.unitPrice);
    const minimumOrder =
      productForm.minimumOrder === "" ? 0 : Number(productForm.minimumOrder);

    if (
      !productForm.productName.trim() ||
      !Number.isFinite(quantity) ||
      quantity < 0 ||
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isFinite(minimumOrder) ||
      minimumOrder < 0
    ) {
      setProductMessage(
        "Enter a product name, valid available quantity, positive unit price and valid minimum order."
      );
      return;
    }

    if (minimumOrder > quantity && productForm.availability === "available") {
      setProductMessage("Minimum order cannot exceed the available quantity.");
      return;
    }

    const productData = {
      productName: productForm.productName.trim(),
      category: productForm.category,
      unit: productForm.unit,
      availableQuantity: quantity,
      unitPrice: price,
      minimumOrder,
      availability: productForm.availability,
      description: productForm.description.trim(),
      supplierUid: user.uid,
      supplierName:
        account?.businessName ||
        account?.fullName ||
        account?.["full Name"] ||
        supplierName,
      updatedAt: serverTimestamp(),
    };

    setProductSaving(true);
    setProductMessage("");

    try {
      if (editingProductId) {
        const existingProduct = products.find(
          (product) => product.id === editingProductId
        );

        if (!existingProduct) {
          throw new Error("This product could not be found.");
        }

        await updateDoc(
          doc(db, "supplierProducts", editingProductId),
          productData
        );

        setProductMessage("Product updated successfully.");
      } else {
        await addDoc(collection(db, "supplierProducts"), {
          ...productData,
          isActive: true,
          createdAt: serverTimestamp(),
        });

        setProductMessage("Product added to your catalogue.");
      }

      setProductForm(initialProductForm);
      setEditingProductId(null);
    } catch (error) {
      console.error("Product save failed:", error);
      setProductMessage(
        error.code === "permission-denied"
          ? "Permission denied. Your Firestore rules must allow you to manage your own Supplier products."
          : error.message || "Unable to save product."
      );
    } finally {
      setProductSaving(false);
    }
  }

  async function handleProductStatus(product, changes) {
    try {
      await updateDoc(doc(db, "supplierProducts", product.id), {
        ...changes,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Product status update failed:", error);
      setProductsError(
        error.code === "permission-denied"
          ? "You do not have permission to update this product."
          : error.message
      );
    }
  }

  const supplierName =
    account?.fullName ||
    account?.["full Name"] ||
    account?.name ||
    profile?.fullName ||
    "Supplier Account";

  return (
    <DashboardLayout role="supplier" title="Supplier Portal & Agreements">
      <div className="space-y-6">
        {/* OVERVIEW */}

        <div
          id="overview"
          className="scroll-mt-24 flex flex-wrap items-center justify-between gap-4"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#006A63] dark:text-[#80D5CB]">
              Supplier workspace
            </p>

            <h2 className="mt-2 font-serif text-2xl font-bold text-[#3B261C] dark:text-[#F1E9DF] sm:text-3xl">
              Welcome, {supplierName}
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#82776B] dark:text-[#AAA197]">
              Manage your product catalogue, respond to Manager purchase
              orders, review delivery receipts, and contact your assigned
              Storekeeper.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-[#DECFC4] bg-[#F1EDE7] px-3 py-2 dark:border-[#494239] dark:bg-[#302B25]">
            <span className="h-2 w-2 rounded-full bg-[#1B6E3A]" />

            <span className="text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]">
              Supplier Workspace
            </span>
          </div>
        </div>

        {accountError && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            Unable to load your latest Supplier profile: {accountError}
          </p>
        )}

        {/* QUICK NAVIGATION */}

        <nav className="flex gap-2 overflow-x-auto pb-1">
          <SupplierNavLink href="#my-products" icon="inventory_2">
            My Products
          </SupplierNavLink>

          <SupplierNavLink href="#agreements" icon="description">
            Purchase Orders
          </SupplierNavLink>

          <SupplierNavLink href="#payments" icon="receipt_long">
            Delivery Receipts
          </SupplierNavLink>

          <SupplierNavLink href="#storekeeper-contact" icon="person">
            Assigned Storekeeper
          </SupplierNavLink>
        </nav>

        {/* SUMMARY CARDS */}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <SummaryCard
            label="Purchase Orders"
            value={orders.length}
            detail="Live orders issued by Managers"
            icon="description"
            accent="text-[#781F00] dark:text-[#FFB59F]"
          />

          <SummaryCard
            label="Accepted Orders"
            value={orders.filter((o) => o.status === "accepted").length}
            detail="Orders accepted by you"
            icon="inventory"
            accent="text-[#006A63] dark:text-[#80D5CB]"
          />

          <SummaryCard
            label="Delivery Receipts"
            value={receipts.length}
            detail="Receipts submitted by your Storekeeper"
            icon="receipt_long"
            accent="text-[#8C4A00] dark:text-[#FFB978]"
          />
        </div>

        {/* MY AVAILABLE PRODUCTS */}

        <Panel id="my-products" className="scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionTitle description="Manage the cooking materials, quantities and prices that Managers can see when placing orders.">
              My Products
            </SectionTitle>

            <span className="rounded-full bg-[#D9F0E8] px-3 py-1 text-xs font-semibold text-[#006A63] dark:bg-[#164A3F] dark:text-[#9CE4D7]">
              Supplier Catalogue
            </span>
          </div>

          {/* PRODUCT FORM */}

          <form
            onSubmit={handleProductSubmit}
            className="mt-5 space-y-4 rounded-xl border border-[#DECFC4] bg-[#F7F3ED] p-4 dark:border-[#494239] dark:bg-[#302B25]"
          >
            <div>
              <h3 className="font-semibold text-sm text-[#3B261C] dark:text-[#F1E9DF]">
                {editingProductId ? "Edit Product" : "Add a Cooking Material"}
              </h3>
              <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
                Enter the actual quantity you have available and your current
                selling price.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]">
                  Product name *
                </label>
                <input
                  name="productName"
                  value={productForm.productName}
                  onChange={handleProductChange}
                  placeholder="e.g. Rice"
                  required
                  className="w-full rounded-lg border border-[#DECFC4] bg-white px-4 py-3 text-sm text-[#30271F] outline-none focus:border-[#781F00] dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#F1E9DF]"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]">
                  Category *
                </label>
                <select
                  name="category"
                  value={productForm.category}
                  onChange={handleProductChange}
                  className="w-full rounded-lg border border-[#DECFC4] bg-white px-3 py-3 text-sm text-[#30271F] dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#F1E9DF]"
                >
                  {[
                    "Grains",
                    "Vegetables",
                    "Fruits",
                    "Meat",
                    "Poultry",
                    "Fish",
                    "Dairy",
                    "Cooking Oil",
                    "Spices",
                    "Beverages",
                    "Other",
                  ].map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]">
                  Unit of measurement *
                </label>
                <select
                  name="unit"
                  value={productForm.unit}
                  onChange={handleProductChange}
                  className="w-full rounded-lg border border-[#DECFC4] bg-white px-3 py-3 text-sm text-[#30271F] dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#F1E9DF]"
                >
                  {[
                    "kg",
                    "g",
                    "litre",
                    "ml",
                    "packet",
                    "crate",
                    "sack",
                    "piece",
                    "tray",
                    "bunch",
                    "carton",
                  ].map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]">
                  Available quantity *
                </label>
                <input
                  type="number"
                  name="availableQuantity"
                  value={productForm.availableQuantity}
                  onChange={handleProductChange}
                  min="0"
                  step="0.01"
                  placeholder="e.g. 200"
                  required
                  className="w-full rounded-lg border border-[#DECFC4] bg-white px-4 py-3 text-sm text-[#30271F] dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#F1E9DF]"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]">
                  Price per unit (KSh) *
                </label>
                <input
                  type="number"
                  name="unitPrice"
                  value={productForm.unitPrice}
                  onChange={handleProductChange}
                  min="0.01"
                  step="0.01"
                  placeholder="e.g. 150"
                  required
                  className="w-full rounded-lg border border-[#DECFC4] bg-white px-4 py-3 text-sm text-[#30271F] dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#F1E9DF]"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]">
                  Minimum order quantity
                </label>
                <input
                  type="number"
                  name="minimumOrder"
                  value={productForm.minimumOrder}
                  onChange={handleProductChange}
                  min="0"
                  step="0.01"
                  placeholder="e.g. 5"
                  className="w-full rounded-lg border border-[#DECFC4] bg-white px-4 py-3 text-sm text-[#30271F] dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#F1E9DF]"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]">
                  Availability *
                </label>
                <select
                  name="availability"
                  value={productForm.availability}
                  onChange={handleProductChange}
                  className="w-full rounded-lg border border-[#DECFC4] bg-white px-3 py-3 text-sm text-[#30271F] dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#F1E9DF]"
                >
                  <option value="available">Available</option>
                  <option value="temporarily_unavailable">
                    Temporarily unavailable
                  </option>
                  <option value="unavailable">Out of stock</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-semibold text-[#514438] dark:text-[#E9E1D5]">
                  Product description
                </label>
                <textarea
                  name="description"
                  value={productForm.description}
                  onChange={handleProductChange}
                  rows={3}
                  placeholder="Optional product details, quality, packaging or other information..."
                  className="w-full rounded-lg border border-[#DECFC4] bg-white px-4 py-3 text-sm text-[#30271F] dark:border-[#494239] dark:bg-[#211F1B] dark:text-[#F1E9DF]"
                />
              </div>
            </div>

            {productMessage && (
              <p className="rounded-lg bg-[#FFDFC0] p-3 text-xs leading-5 text-[#663600] dark:bg-[#6B3800] dark:text-[#FFDFC0]">
                {productMessage}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={productSaving}
                className="rounded-full bg-[#781F00] px-5 py-3 text-sm font-semibold text-white hover:bg-[#5F1900] disabled:opacity-50 dark:bg-[#FFB59F] dark:text-[#5F1600]"
              >
                {productSaving
                  ? "Saving..."
                  : editingProductId
                    ? "Save Product Changes"
                    : "Add Product"}
              </button>

              {editingProductId && (
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="rounded-full border border-[#DECFC4] px-5 py-3 text-sm font-semibold text-[#514438] dark:border-[#494239] dark:text-[#E9E1D5]"
                >
                  Cancel Editing
                </button>
              )}
            </div>
          </form>

          {/* PRODUCT LIST */}

          <div className="mt-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-sm text-[#3B261C] dark:text-[#F1E9DF]">
                Your Catalogue
              </h3>
              <span className="text-xs text-[#82776B] dark:text-[#AAA197]">
                {products.filter((product) => product.isActive !== false).length}{" "}
                active products
              </span>
            </div>

            {productsLoading ? (
              <EmptyState
                icon="hourglass_empty"
                title="Loading your catalogue"
                description="Fetching your products from Firestore."
              />
            ) : productsError ? (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
                {productsError}
              </p>
            ) : products.length === 0 ? (
              <EmptyState
                icon="inventory_2"
                title="Your catalogue is empty"
                description="Add your first cooking material above. Approved Managers will be able to browse your active products."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {products.map((product) => {
                  const active = product.isActive !== false;
                  const available = product.availability === "available";

                  return (
                    <div
                      key={product.id}
                      className="rounded-xl border border-[#DECFC4] bg-white p-4 dark:border-[#494239] dark:bg-[#211F1B]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="font-semibold text-sm text-[#3B261C] dark:text-[#F1E9DF]">
                            {product.productName}
                          </h4>
                          <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
                            {product.category} · {product.unit}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                            !active
                              ? "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                              : available
                                ? "bg-[#D9F0E8] text-[#006A63] dark:bg-[#164A3F] dark:text-[#9CE4D7]"
                                : "bg-[#FFF0D8] text-[#8C4A00] dark:bg-[#50350F] dark:text-[#FFCA83]"
                          }`}
                        >
                          {!active
                            ? "Deactivated"
                            : product.availability === "available"
                              ? "Available"
                              : product.availability === "unavailable"
                                ? "Out of stock"
                                : "Temporarily unavailable"}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <div className="rounded-lg bg-[#F7F3ED] p-3 dark:bg-[#302B25]">
                          <p className="text-[10px] text-[#82776B] dark:text-[#AAA197]">
                            Available quantity
                          </p>
                          <p className="mt-1 font-mono font-bold text-[#30271F] dark:text-[#F5EDE3]">
                            {product.availableQuantity} {product.unit}
                          </p>
                        </div>

                        <div className="rounded-lg bg-[#F7F3ED] p-3 dark:bg-[#302B25]">
                          <p className="text-[10px] text-[#82776B] dark:text-[#AAA197]">
                            Price per {product.unit}
                          </p>
                          <p className="mt-1 font-mono font-bold text-[#006A63] dark:text-[#80D5CB]">
                            KSh{" "}
                            {Number(product.unitPrice || 0).toLocaleString(
                              "en-KE"
                            )}
                          </p>
                        </div>
                      </div>

                      {product.minimumOrder > 0 && (
                        <p className="mt-3 text-xs text-[#82776B] dark:text-[#AAA197]">
                          Minimum order: {product.minimumOrder} {product.unit}
                        </p>
                      )}

                      {product.description && (
                        <p className="mt-3 text-xs leading-5 text-[#82776B] dark:text-[#AAA197]">
                          {product.description}
                        </p>
                      )}

                      <div className="mt-4 flex flex-wrap gap-2 border-t border-[#EEE7DD] pt-3 dark:border-[#39352F]">
                        <button
                          type="button"
                          onClick={() => handleEditProduct(product)}
                          className="rounded-full border border-[#DECFC4] px-3 py-2 text-xs font-semibold text-[#514438] hover:bg-[#F7F3ED] dark:border-[#494239] dark:text-[#E9E1D5] dark:hover:bg-[#302B25]"
                        >
                          Edit
                        </button>

                        {active ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleProductStatus(product, { isActive: false })
                            }
                            className="rounded-full border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300"
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleProductStatus(product, { isActive: true })
                            }
                            className="rounded-full border border-[#B8DCCB] px-3 py-2 text-xs font-semibold text-[#006A63] hover:bg-[#D9F0E8] dark:border-[#245D4F] dark:text-[#9CE4D7]"
                          >
                            Reactivate
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Panel>

        {/* MAIN CONTENT */}

        <div className="grid items-start gap-6 xl:grid-cols-12">
          {/* LEFT COLUMN */}

          <div className="flex flex-col gap-6 xl:col-span-7">
            {/* PURCHASE ORDERS */}

            <Panel id="agreements" className="scroll-mt-24">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <SectionTitle description="Orders issued to your supplier account by the Manager.">
                  Purchase Orders
                </SectionTitle>

                <span className="rounded-full bg-[#FFDBD1] px-3 py-1 text-xs font-semibold text-[#781F00] dark:bg-[#9A3412] dark:text-[#FFEDE8]">
                  Orders
                </span>
              </div>

              <div className="mt-5">
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#82776B]">
                    search
                  </span>

                  <input
                    type="search"
                    value={agreementSearch}
                    onChange={(e) => setAgreementSearch(e.target.value)}
                    placeholder="Search purchase orders..."
                    className="w-full rounded-full border border-[#DECFC4] bg-[#F7F3ED] py-2.5 pl-10 pr-4 text-sm text-[#30271F] outline-none focus:border-[#781F00] dark:border-[#494239] dark:bg-[#302B25] dark:text-[#F1E9DF] dark:focus:border-[#FFB59F]"
                  />
                </div>
              </div>

              <div className="mt-5 space-y-4">
                {ordersLoading ? (
                  <EmptyState
                    icon="hourglass_empty"
                    title="Loading purchase orders"
                    description="Fetching orders issued by the Manager."
                  />
                ) : ordersError ? (
                  <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
                    {ordersError}
                  </p>
                ) : filteredAgreements.length === 0 ? (
                  <EmptyState
                    icon="description"
                    title={
                      agreementSearch
                        ? "No matching purchase orders"
                        : "No purchase orders yet"
                    }
                    description={
                      agreementSearch
                        ? "Try another reference or title."
                        : "When the Manager creates a purchase order and selects your Supplier account, it will appear here automatically."
                    }
                  />
                ) : (
                  filteredAgreements.map((order) => {
                    const items = Array.isArray(order.items) ? order.items : [];

                    const total = items.reduce(
                      (sum, item) =>
                        sum +
                        Number(item.quantity || 0) *
                          Number(item.unitPrice || item.agreedUnitPrice || 0),
                      0
                    );

                    const status = String(order.status || "pending").toLowerCase();

                    const canRespond = order.status === "pending_supplier";

                    const statusLabel =
                      status === "pending_supplier"
                        ? "Awaiting Supplier response"
                        : status.replaceAll("_", " ");

                    return (
                      <article
                        key={order.id}
                        className="rounded-xl border border-[#DECFC4] bg-[#F7F3ED] p-4 dark:border-[#494239] dark:bg-[#302B25]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#82776B] dark:text-[#AAA197]">
                              Purchase order
                            </p>

                            <h3 className="mt-1 break-all font-semibold text-sm text-[#3B261C] dark:text-[#F1E9DF]">
                              {order.reference || `PO-${order.id.slice(0, 8)}`}
                            </h3>

                            <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
                              Manager: {order.managerName || "StockRoom Manager"}
                            </p>
                          </div>

                          <span
                            className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                              status === "accepted"
                                ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
                                : status === "rejected" || status === "cancelled"
                                  ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            }`}
                          >
                            {statusLabel}
                          </span>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3">
                          <div className="rounded-lg bg-white p-3 dark:bg-[#211F1B]">
                            <p className="text-[10px] text-[#82776B] dark:text-[#AAA197]">
                              Products ordered
                            </p>
                            <p className="mt-1 font-bold text-[#30271F] dark:text-[#F1E9DF]">
                              {items.length}
                            </p>
                          </div>

                          <div className="rounded-lg bg-white p-3 dark:bg-[#211F1B]">
                            <p className="text-[10px] text-[#82776B] dark:text-[#AAA197]">
                              Order total
                            </p>
                            <p className="mt-1 font-bold text-[#006A63] dark:text-[#80D5CB]">
                              KSh {total.toLocaleString("en-KE")}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4">
                          <h4 className="mb-2 text-xs font-bold text-[#514438] dark:text-[#E9E1D5]">
                            Ordered items
                          </h4>

                          {items.length === 0 ? (
                            <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
                              No item details were included in this order.
                            </p>
                          ) : (
                            <div className="overflow-x-auto rounded-lg border border-[#DECFC4] dark:border-[#494239]">
                              <table className="w-full text-left text-xs">
                                <thead className="bg-[#EEE7DD] text-[#514438] dark:bg-[#211F1B] dark:text-[#E9E1D5]">
                                  <tr>
                                    <th className="p-3">Product</th>
                                    <th className="p-3">Quantity</th>
                                    <th className="p-3">Unit price</th>
                                    <th className="p-3">Total</th>
                                  </tr>
                                </thead>

                                <tbody>
                                  {items.map((item, index) => {
                                    const quantity = Number(item.quantity || 0);
                                    const price = Number(
                                      item.unitPrice || item.agreedUnitPrice || 0
                                    );

                                    return (
                                      <tr
                                        key={item.productId || index}
                                        className="border-t border-[#DECFC4] text-[#514438] dark:border-[#494239] dark:text-[#E9E1D5]"
                                      >
                                        <td className="p-3 font-semibold">
                                          {item.productName || "Unnamed product"}
                                        </td>
                                        <td className="p-3">
                                          {quantity} {item.unit || ""}
                                        </td>
                                        <td className="p-3">
                                          KSh {price.toLocaleString("en-KE")}
                                        </td>
                                        <td className="p-3 font-semibold">
                                          KSh{" "}
                                          {(quantity * price).toLocaleString(
                                            "en-KE"
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>

                        <div className="mt-4 grid gap-2 text-xs text-[#82776B] dark:text-[#AAA197] sm:grid-cols-2">
                          <p>
                            Expected delivery:{" "}
                            {order.expectedDeliveryDate || "Not specified"}
                          </p>

                          <p>
                            Storekeeper:{" "}
                            {order.assignedStorekeeperName || "Not assigned yet"}
                          </p>
                        </div>

                        {order.supplierMessage && (
                          <div className="mt-3 rounded-lg bg-white p-3 text-xs text-[#514438] dark:bg-[#211F1B] dark:text-[#E9E1D5]">
                            {order.supplierMessage}
                          </div>
                        )}

                        {canRespond && (
                          <div className="mt-4 flex flex-wrap gap-2 border-t border-[#DECFC4] pt-4 dark:border-[#494239]">
                            <button
                              type="button"
                              disabled={orderActionId === order.id}
                              onClick={() => respondToOrder(order, "accepted")}
                              className="rounded-full bg-[#006A63] px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                            >
                              {orderActionId === order.id
                                ? "Processing..."
                                : "Accept Order"}
                            </button>

                            <button
                              type="button"
                              disabled={orderActionId === order.id}
                              onClick={() => respondToOrder(order, "rejected")}
                              className="rounded-full border border-red-300 px-5 py-2.5 text-xs font-bold text-red-700 disabled:opacity-50 dark:border-red-900 dark:text-red-300"
                            >
                              Reject Order
                            </button>
                          </div>
                        )}

                        {!canRespond && (
                          <p className="mt-4 border-t border-[#DECFC4] pt-3 text-xs font-semibold text-[#006A63] dark:border-[#494239] dark:text-[#80D5CB]">
                            Status: {statusLabel}
                          </p>
                        )}
                      </article>
                    );
                  })
                )}
              </div>

              {orderActionMessage && (
                <p className="mt-4 rounded-lg bg-[#FFDFC0] p-3 text-xs text-[#663600] dark:bg-[#6B3800] dark:text-[#FFDFC0]">
                  {orderActionMessage}
                </p>
              )}
            </Panel>

            {/* DELIVERY RECEIPTS */}

            <Panel id="payments" className="scroll-mt-24">
              <SectionTitle description="Receipts recorded by your Storekeeper for deliveries against your orders.">
                Delivery Receipts
              </SectionTitle>

              <div className="mt-5">
                {receiptsLoading ? (
                  <EmptyState
                    icon="hourglass_empty"
                    title="Loading receipts"
                    description="Fetching your delivery receipts."
                  />
                ) : receiptsError ? (
                  <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
                    {receiptsError}
                  </p>
                ) : receipts.length === 0 ? (
                  <EmptyState
                    icon="receipt_long"
                    title="No delivery receipts yet"
                    description="Receipts submitted against your orders and their statuses will appear here."
                  />
                ) : (
                  <div className="space-y-3">
                    {receipts.map((receipt) => (
                      <div
                        key={receipt.id}
                        className="rounded-lg border border-[#DECFC4] bg-[#F7F3ED] p-4 dark:border-[#494239] dark:bg-[#302B25]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold text-sm text-[#3B261C] dark:text-[#F1E9DF]">
                              Receipt for order:{" "}
                              {receipt.orderId || "Order reference unavailable"}
                            </p>

                            <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
                              Receipt ID: {receipt.id}
                            </p>

                            <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
                              Submitted:{" "}
                              {receipt.createdAt
                                ?.toDate?.()
                                .toLocaleString("en-KE") || "Date unavailable"}
                            </p>
                          </div>

                          <span className="rounded-full bg-[#FFDBD1] px-3 py-1 text-xs font-semibold text-[#781F00] dark:bg-[#9A3412] dark:text-[#FFEDE8]">
                            {String(receipt.status || "submitted").replaceAll(
                              "_",
                              " "
                            )}
                          </span>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3">
                          <div className="rounded-lg bg-white p-3 dark:bg-[#211F1B]">
                            <p className="text-[10px] text-[#82776B] dark:text-[#AAA197]">
                              Accepted quantity
                            </p>

                            <p className="mt-1 font-bold text-[#30271F] dark:text-[#F1E9DF]">
                              {receipt.totalAccepted ?? 0}
                            </p>
                          </div>

                          <div className="rounded-lg bg-white p-3 dark:bg-[#211F1B]">
                            <p className="text-[10px] text-[#82776B] dark:text-[#AAA197]">
                              Recorded payable amount
                            </p>

                            <p className="mt-1 font-bold text-[#006A63] dark:text-[#80D5CB]">
                              KSh{" "}
                              {Number(receipt.totalPayable || 0).toLocaleString(
                                "en-KE"
                              )}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Panel>
          </div>

          {/* RIGHT COLUMN */}

          <aside className="flex flex-col gap-6 xl:col-span-5">
            {/* ASSIGNED STOREKEEPER */}

            <Panel id="storekeeper-contact" className="scroll-mt-24">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SectionTitle>Assigned Storekeeper</SectionTitle>

                <span className="rounded-full bg-[#99EFE5] px-3 py-1 text-[10px] font-semibold text-[#00201D] dark:bg-[#00504A] dark:text-[#B2FFF5]">
                  Manager assigned
                </span>
              </div>

              <div className="mt-5">
                {accountLoading ? (
                  <EmptyState
                    icon="hourglass_empty"
                    title="Loading assignment"
                    description="Checking your current Storekeeper assignment."
                  />
                ) : assignedStorekeeper ? (
                  <div className="rounded-lg border border-[#DECFC4] bg-[#F7F3ED] p-4 dark:border-[#494239] dark:bg-[#302B25]">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#99EFE5] text-[#003733] dark:bg-[#00504A] dark:text-[#B2FFF5]">
                        <span className="material-symbols-outlined text-xl">
                          person
                        </span>
                      </div>

                      <div>
                        <p className="font-semibold text-sm text-[#3B261C] dark:text-[#F1E9DF]">
                          {assignedStorekeeper.name}
                        </p>

                        <p className="mt-1 text-xs text-[#006A63] dark:text-[#80D5CB]">
                          Your assigned Storekeeper
                        </p>
                      </div>
                    </div>

                    {assignedStorekeeper.email && (
                      <div className="mt-4 border-t border-[#DECFC4] pt-3 dark:border-[#494239]">
                        <p className="text-[11px] text-[#82776B] dark:text-[#AAA197]">
                          Email address
                        </p>

                        <p className="mt-1 break-all text-sm text-[#514438] dark:text-[#E9E1D5]">
                          {assignedStorekeeper.email}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <EmptyState
                    icon="person_search"
                    title="No Storekeeper assigned yet"
                    description="The Manager will assign a Storekeeper to coordinate your deliveries and receipts."
                  />
                )}
              </div>

              {assignedStorekeeper?.email && (
                <a
                  href={`mailto:${assignedStorekeeper.email}?subject=${encodeURIComponent(
                    `Coordination with ${supplierName}`
                  )}`}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#006A63] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#00534E] dark:bg-[#80D5CB] dark:text-[#003733] dark:hover:bg-[#B2FFF5]"
                >
                  <span className="material-symbols-outlined text-lg">mail</span>
                  Email Storekeeper
                </a>
              )}

              {!assignedStorekeeper && !accountLoading && (
                <p className="mt-3 text-center text-xs text-[#82776B] dark:text-[#AAA197]">
                  Your Storekeeper contact will appear here after the Manager
                  assigns one.
                </p>
              )}
            </Panel>

            {/* ACCOUNT INFORMATION */}

            <Panel>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFDBD1] text-[#781F00] dark:bg-[#9A3412] dark:text-[#FFEDE8]">
                  <span className="material-symbols-outlined text-xl">
                    local_shipping
                  </span>
                </div>

                <div>
                  <p className="font-semibold text-sm text-[#3B261C] dark:text-[#F1E9DF]">
                    {supplierName}
                  </p>

                  <p className="mt-1 text-xs text-[#82776B] dark:text-[#AAA197]">
                    {account?.email || profile?.email || "Supplier account"}
                  </p>
                </div>
              </div>

              <div className="mt-4 border-t border-[#DECFC4] pt-4 dark:border-[#494239]">
                <p className="text-xs text-[#82776B] dark:text-[#AAA197]">
                  Your account access and Supplier approval are managed by the
                  StockRoom Manager.
                </p>
              </div>
            </Panel>
          </aside>
        </div>
      </div>
    </DashboardLayout>
  );
}