
import Header from "./Header";
import Sidebar from "./Sidebar";

export default function DashboardLayout({ role, title, children }) {
  const pageTitle =
    title ||
    (role === "manager"
      ? "Manager Command Center"
      : role === "storekeeper"
        ? "Storekeeper Workspace"
        : role === "chiefCook"
          ? "Chief Cook Recipes & Requests"
          : role === "cook"
            ? "Cook Kitchen & Meal Availability"
            : "Supplier Workspace");

  const descriptions = {
    manager:
      "Manage staff approvals, stock oversight, supplier agreements and payments.",
    storekeeper:
      "Manage deliveries, stock requests, receipts and kitchen waste.",
    cook:
      "View available meals, follow recipes and report kitchen demand.",
    chiefCook:
      "Publish kitchen recipes, manage ingredient requirements and request materials.",
    supplier:
      "Manage supply agreements, deliveries and communication with the hotel.",
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F5EF] text-[#29251F] transition-colors dark:bg-[#191713] dark:text-[#F2EDE5]">
      <Header />

      <div className="flex min-h-0 flex-1">
        <Sidebar role={role} />

        <main
          id="dashboard-scroll-area"
          className="min-h-0 min-w-0 flex-1 overflow-y-auto scroll-smooth"
        >
          <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <div className="mb-7">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#006A63] dark:text-[#72C9BD]">
                StockRoom / {role}
              </p>

              <h2 className="font-serif text-2xl font-bold tracking-tight text-[#29251F] dark:text-[#F2EDE5] sm:text-3xl">
                {pageTitle}
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#777168] dark:text-[#B9B0A5]">
                {descriptions[role] || "Your StockRoom workspace."}
              </p>
            </div>

            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
