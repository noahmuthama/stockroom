
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const dashboardLinks = {
  manager: [
    { label: "Overview & KPIs", id: "overview", icon: "▦" },
    { label: "Cook Approvals", id: "cook-approvals", icon: "♙" },
    { label: "Storekeeper Edits", id: "storekeeper-edits", icon: "▤" },
    { label: "Suppliers & Pay", id: "suppliers-pay", icon: "₭" },
    { label: "Broadcasts & Chat", id: "broadcasts-chat", icon: "✉" },
  ],

storekeeper: [
  { label: "Overview", id: "overview", icon: "▦" },
  { label: "Purchase Orders", id: "assigned-orders", icon: "▤" },
  { label: "Incoming Deliveries", id: "incoming-deliveries", icon: "↗" },
  { label: "Submitted Receipts", id: "my-receipts", icon: "▣" },
  { label: "Assigned Suppliers", id: "assigned-suppliers", icon: "♙" },
],

  cook: [
    { label: "Cookable Meals", id: "cookable", icon: "▦" },
    { label: "Recipe Guide", id: "recipe-example", icon: "▤" },
    { label: "Report On-Demand", id: "demand", icon: "✎" },
  ],

  chiefCook: [
    { label: "Add & Publish Recipe", id: "add-recipe", icon: "＋" },
    { label: "Recipe Examples", id: "recipe-example", icon: "▤" },
    { label: "Material Requests", id: "material-requests", icon: "♧" },
  ],

  supplier: [
    { label: "Overview", id: "overview", icon: "▦" },
    { label: "Purchase Agreements", id: "agreements", icon: "▤" },
    { label: "Receipts & Payments", id: "payments", icon: "₭" },
    { label: "Storekeeper Contact", id: "storekeeper-contact", icon: "✉" },
  ],
};

const roleNames = {
  manager: "Manager Role",
  storekeeper: "Storekeeper Role",
  cook: "Cook Role",
  chiefCook: "Chief Cook Role",
  supplier: "Supplier Role",
};

const rolePaths = {
  manager: "/manager",
  storekeeper: "/storekeeper",
  cook: "/cook",
  chiefCook: "/chief-cook",
  supplier: "/supplier",
};

export default function Sidebar({ role }) {
  const location = useLocation();
  const navigate = useNavigate();

  const links = dashboardLinks[role] || [];
  const basePath = rolePaths[role] || "/";
  const roleName = roleNames[role] || "Workspace";

  const activeId =
    location.hash.replace("#", "") || links[0]?.id;

  useEffect(() => {
    if (location.pathname !== basePath) return;

    const id = location.hash.replace("#", "");
    if (!id) return;

    const frame = requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [location.pathname, location.hash, basePath]);

  function handleNavigation(id) {
    const target = `${basePath}#${id}`;

    if (
      location.pathname !== basePath ||
      location.hash !== `#${id}`
    ) {
      navigate(target);
    }

    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  return (
    <aside className="sticky top-0 flex h-[calc(100vh-4rem)] w-[72px] shrink-0 flex-col border-r border-[#E9E1D5] bg-[#F1EDE5] transition-colors md:w-[250px] dark:border-[#39352F] dark:bg-[#211F1B]">

      {/* Brand */}
      <div className="border-b border-[#E5DDD0] px-2 py-6 md:px-5 dark:border-[#39352F]">
        <div className="flex items-center justify-center gap-3 md:justify-start">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#781F00] text-xl text-white">
            ✦
          </div>

          <div className="hidden md:block">
            <h2 className="font-serif text-xl font-bold text-[#3B261C] dark:text-[#F1E9DF]">
              StockRoom
            </h2>
            <p className="mt-0.5 text-xs text-[#82776B] dark:text-[#AAA197]">
              Savanna Grand Hotel
            </p>
          </div>
        </div>
      </div>

      {/* Role */}
      <div className="px-2 pb-3 pt-6 md:px-5">
        <p className="hidden text-[10px] font-bold uppercase tracking-[0.18em] text-[#94897C] md:block dark:text-[#92877A]">
          Workspace
        </p>

        <div className="mt-1 flex justify-center md:mt-3 md:justify-start">
          <span className="rounded-full border border-[#DCCDBA] bg-[#E9E0D4] px-2 py-1.5 text-[10px] font-semibold text-[#781F00] md:px-3 md:text-xs dark:border-[#594438] dark:bg-[#352820] dark:text-[#E7A184]">

            <span className="md:hidden">
              {role === "storekeeper"
                ? "SK"
                : role === "manager"
                  ? "M"
                  : role === "chiefCook"
                    ? "CC"
                    : role === "cook"
                      ? "C"
                      : role === "supplier"
                        ? "S"
                        : "U"}
            </span>

            <span className="hidden md:inline">
              {roleName}
            </span>
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav
        aria-label={`${roleName} navigation`}
        className="flex-1 space-y-1 overflow-y-auto px-2 py-3 md:px-3"
      >
        {links.map((link) => {
          const active = activeId === link.id;

          return (
            <button
              key={link.id}
              type="button"
              onClick={() => handleNavigation(link.id)}
              title={link.label}
              aria-current={active ? "location" : undefined}
              className={`group flex w-full items-center justify-center gap-3 rounded-xl px-2 py-3 text-left text-sm font-medium transition-colors md:justify-start md:px-3 ${
                active
                  ? "bg-[#781F00] text-white shadow-sm"
                  : "text-[#62594F] hover:bg-[#E7DED1] hover:text-[#781F00] dark:text-[#C5BAAD] dark:hover:bg-[#35302A] dark:hover:text-[#E7A184]"
              }`}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center text-lg">
                {link.icon}
              </span>

              <span className="hidden md:inline">
                {link.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-[#E5DDD0] p-2 md:p-4 dark:border-[#39352F]">
        <div className="rounded-xl bg-[#E9E0D4] p-2 text-center md:p-3 md:text-left dark:bg-[#302B25]">
          <p className="hidden text-xs font-semibold text-[#514438] md:block dark:text-[#E9E1D5]">
            StockRoom Management
          </p>

          <p className="mt-1 hidden text-[11px] leading-5 text-[#82776B] md:block dark:text-[#AAA197]">
            Inventory and operations workspace
          </p>

          <span className="text-xs text-[#781F00] md:hidden dark:text-[#E7A184]">
            SR
          </span>
        </div>
      </div>
    </aside>
  );
}
