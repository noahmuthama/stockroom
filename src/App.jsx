import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";
import RoleRedirect from "./routes/RoleRedirect";

import AccessPage from "./pages/access/AccessPage";

import ManagerAccess from "./pages/access/ManagerAccess";
import StorekeeperAccess from "./pages/access/StorekeeperAccess";
import CookAccess from "./pages/access/CookAccess";
import SupplierAccess from "./pages/access/SupplierAccess";

import ManagerDashboard from "./pages/dashboards/ManagerDashboard";
import StorekeeperDashboard from "./pages/dashboards/StorekeeperDashboard";
import CookDashboard from "./pages/dashboards/CookDashboard";
import ChiefCookDashboard from "./pages/dashboards/ChiefCookDashboard";
import SupplierDashboard from "./pages/dashboards/SupplierDashboard";

import PendingApproval from "./pages/PendingApproval";
import Unauthorized from "./pages/Unauthorized";

function PortalSelection() {
  const portals = [
    {
      title: "Manager",
      description: "Administration, approvals, stock oversight and supplier payments.",
      path: "/manager-access",
    },
    {
      title: "Storekeeper",
      description: "Receiving, issuing, stock records and kitchen requests.",
      path: "/storekeeper-access",
    },
    {
      title: "Cook & Chief Cook",
      description: "Kitchen stock visibility, ingredient requests and recipes.",
      path: "/cook-access",
    },
    {
      title: "Book Keeper",
      description: "Purchase agreements, delivery confirmations and payment records.",
      path: "/supplier-access",
    },
  ];

  return (
    <main className="min-h-screen bg-[#faf7f0] px-4 py-10 text-[#24201b] dark:bg-[#191713] dark:text-[#f2ede5]">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/"
          className="text-sm font-semibold text-[#87320d] hover:underline dark:text-[#edaa82]"
        >
          ← Back to StockRoom homepage
        </Link>

        <header className="mb-8 mt-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#87320d] dark:text-[#edaa82]">
            StockRoom · Secure portals
          </p>
          <h1 className="mt-2 font-['Playfair_Display'] text-3xl font-bold">
            Select your access portal
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#655e55] dark:text-[#c4b9aa]">
            Choose the role assigned to your account. Your permissions and
            workspace are determined by your approved account profile.
          </p>
        </header>

        <section className="grid gap-4 sm:grid-cols-2">
          {portals.map((portal) => (
            <article
              key={portal.path}
              className="flex flex-col rounded-2xl border border-[#e5ddd2] bg-white p-6 dark:border-[#494137] dark:bg-[#29251f]"
            >
              <h2 className="text-lg font-bold">{portal.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#655e55] dark:text-[#c4b9aa]">
                {portal.description}
              </p>
              <Link
                to={portal.path}
                className="mt-5 inline-flex w-fit items-center justify-center rounded-full bg-[#87320d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#692607]"
              >
                Continue
              </Link>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* The original StockRoom landing page remains the homepage. */}
          <Route path="/" element={<AccessPage />} />

          {/* Role portal selector. */}
          <Route path="/portals" element={<PortalSelection />} />

          {/* Authentication pages. */}
          <Route path="/manager-access" element={<ManagerAccess />} />
          <Route path="/storekeeper-access" element={<StorekeeperAccess />} />
          <Route path="/cook-access" element={<CookAccess />} />
          <Route path="/supplier-access" element={<SupplierAccess />} />

          {/* Account state and post-login routing. */}
          <Route path="/home" element={<RoleRedirect />} />
          <Route path="/pending-approval" element={<PendingApproval />} />
          <Route path="/unauthorized" element={<Unauthorized />} />

          {/* Approved, role-restricted workspaces. */}
          <Route
            path="/manager"
            element={
              <ProtectedRoute allowedRoles={["manager"]}>
                <ManagerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/storekeeper"
            element={
              <ProtectedRoute allowedRoles={["storekeeper"]}>
                <StorekeeperDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cook"
            element={
              <ProtectedRoute allowedRoles={["cook"]}>
                <CookDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chief-cook"
            element={
              <ProtectedRoute allowedRoles={["chiefCook"]}>
                <ChiefCookDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supplier"
            element={
              <ProtectedRoute allowedRoles={["supplier"]}>
                <SupplierDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
