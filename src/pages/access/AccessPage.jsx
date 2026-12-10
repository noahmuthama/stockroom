
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getSavedTheme, saveTheme } from "../../utils/theme";

const card =
  'rounded-xl border border-[#e5ddd2] bg-white dark:bg-[#29251f] dark:border-[#494137]'

const muted = 'text-[#655e55] dark:text-[#c4b9aa]'

const steps = [
  {
    icon: 'verified_user',
    color: 'text-[#87320d]',
    title: 'Role-Verified Access',
    text: 'Managers & Storekeepers sign in via 6-digit email OTP; Cooks & Suppliers register for approval.',
  },
  {
    icon: 'calculate',
    color: 'text-[#14766d]',
    title: 'Live Cookable Portions',
    text: 'Chief Cook recipes automatically compute how many portions can be cooked from Storekeeper stock.',
  },
  {
    icon: 'receipt_long',
    color: 'text-[#a46a18]',
    title: 'Receipt-to-Payment Chain',
    text: 'Storekeeper inspects deliveries, logs shortages or spoilage per kg, and sends receipt photos to Manager.',
  },
]

const roles = [
  {
    icon: 'admin_panel_settings',
    color: 'text-[#87320d]',
    title: 'Manager',
    text: 'Accepts cooks, appoints Chief Cook, edits store entries, broadcasts messages, and pays supplier receipts.',
  },
  {
    icon: 'inventory_2',
    color: 'text-[#14766d]',
    title: 'Storekeeper',
    text: 'Inspects deliveries, uploads receipts, issues Chief Cook material requests, and logs waste per kg.',
  },
  {
    icon: 'restaurant',
    color: 'text-[#87320d]',
    title: 'Cook & Chief Cook',
    text: 'Cooks view cookable meals and report demand; Chief Cook publishes recipes and requests store materials.',
  },
  {
    icon: 'local_shipping',
    color: 'text-[#a46a18]',
    title: 'Suppliers',
    text: 'Register to receive Storekeeper contact details, chat directly, and fulfill Manager purchase agreements.',
  },
]

const contacts = [
  {
    label: 'Storekeeper & Loading Bay',
    name: 'Peter Mwangi',
    value: '+254 712 440 819',
    accent: true,
  },
  {
    label: 'Kitchen Manager Desk',
    name: 'Grace Wanjiku',
    value: '+254 720 884 102',
    accent: true,
  },
  {
    label: 'Operations Email',
    value: 'ops@savannagrand.co.ke',
  },
  {
    label: 'Location & Gate Hours',
    value: 'Westlands, Nairobi · 06:00–19:00',
    plain: true,
  },
]

const Icon = ({ name, className = '' }) => (
  <span
    className={`material-symbols-outlined ${className}`}
    aria-hidden="true"
  >
    {name}
  </span>
)

export default function AccessPage() {
  // Always start in Light Mode
 const [dark, setDark] = useState(
  () => getSavedTheme() === "dark"
);

useEffect(() => {
  saveTheme(dark ? "dark" : "light");
}, [dark]);

  const navLink =
    'text-[12px] text-[#655e55] dark:text-[#c4b9aa] hover:text-[#87320d] dark:hover:text-[#edaa82] transition-colors'

  const primaryBtn =
    'inline-flex items-center justify-center gap-2 min-h-10 px-5 py-2 rounded-full bg-[#87320d] text-white text-[12px] font-semibold hover:bg-[#692607] transition-colors'

  return (
    <div className="min-h-screen flex flex-col bg-[#faf7f0] text-[#24201b] dark:bg-[#191713] dark:text-[#f2ede5] font-['Inter'] antialiased">

      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-[#e8dfd3] dark:border-[#403a32] bg-[#faf7f0]/95 dark:bg-[#191713]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-3 md:px-6 py-2 flex items-center justify-between gap-4">

          <a href="#overview" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-full bg-[#87320d] text-white flex items-center justify-center">
              <Icon name="skillet" className="text-[18px]" />
            </div>

            <div className="flex flex-col">
              <span className="font-['Playfair_Display'] text-[16px] font-bold leading-tight">
                StockRoom
              </span>
              <span className="text-[9px] text-[#655e55] dark:text-[#c4b9aa]">
                Savanna Grand Hotel · Kitchen Ops
              </span>
            </div>
          </a>

          <nav className="hidden sm:flex items-center gap-5">
            <a href="#overview" className={navLink}>Overview</a>
            <a href="#roles" className={navLink}>Roles</a>
            <a href="#contacts" className={navLink}>Contacts</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Toggle color theme"
              onClick={() => setDark(d => !d)}
              className="w-9 h-9 rounded-full border border-[#e5ddd2] dark:border-[#494137] bg-white dark:bg-[#29251f] flex items-center justify-center hover:bg-[#f0eae0] dark:hover:bg-[#39332b] transition-colors"
            >
              <Icon
                name={dark ? 'light_mode' : 'dark_mode'}
                className="text-[17px]"
              />
            </button>

            <Link
              to="/portals"
              className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-[#87320d] text-white text-[11px] font-semibold whitespace-nowrap hover:bg-[#692607] transition-colors"
            >
              Sign In / Register
            </Link>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3 md:px-6 py-6 flex flex-col gap-8">

        {/* HERO */}
        <section
          id="overview"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
        >
          <div className="lg:col-span-7 flex flex-col gap-3">

            <span className="w-fit px-3 py-1 rounded-full bg-[#a5eee5] text-[#003d39] text-[9px] font-semibold">
              Real-Time Kitchen & Store Management
            </span>

            <h1 className="font-['Playfair_Display'] text-[30px] md:text-[36px] leading-[1.12] font-bold tracking-tight max-w-xl">
              One kitchen ledger from loading bay to pass.
            </h1>

            <p className={`text-[12px] leading-[1.65] max-w-xl ${muted}`}>
              StockRoom connects Managers, Storekeepers, Cooks, Chief Cooks,
              and Suppliers in one shared Firebase-backed workspace—tracking
              purchase agreements, arrival inspections, recipes, live cookable
              portions, and kitchen waste per kg.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/portals" className={primaryBtn}>
                Open Sign In & Registration
                <Icon name="arrow_forward" className="text-[15px]" />
              </Link>

              <a
                href="#contacts"
                className="inline-flex items-center justify-center min-h-10 px-5 py-2 rounded-full border border-[#ded5c9] dark:border-[#494137] bg-white dark:bg-[#29251f] text-[11px] font-semibold hover:bg-[#f2eee7] dark:hover:bg-[#39332b] transition-colors"
              >
                View Kitchen Contacts
              </a>
            </div>
          </div>

          {/* HOW IT WORKS */}
          <aside className="lg:col-span-5">
            <article className={`${card} p-4 md:p-5 flex flex-col gap-4`}>
              <h2 className="font-semibold text-[15px]">
                How StockRoom Works
              </h2>

              <div className="flex flex-col gap-3">
                {steps.map(s => (
                  <div key={s.title} className="flex items-start gap-3">
                    <Icon
                      name={s.icon}
                      className={`text-[17px] mt-0.5 ${s.color}`}
                    />

                    <div className="flex flex-col gap-0.5">
                      <span className="text-[11px] font-bold">
                        {s.title}
                      </span>
                      <span className={`text-[10px] leading-[1.5] ${muted}`}>
                        {s.text}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </aside>
        </section>

        {/* ROLES */}
        <section id="roles" className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="font-['Playfair_Display'] text-[18px] font-bold">
              Built for Every Kitchen & Store Role
            </h2>

            <p className={`text-[11px] ${muted}`}>
              Each account sees only the tools and records needed for its station.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch">
            {roles.map(r => (
              <article
                key={r.title}
                className={`${card} p-4 flex flex-col gap-1.5 hover:shadow-sm transition-shadow`}
              >
                <Icon
                  name={r.icon}
                  className={`text-[21px] ${r.color}`}
                />

                <h3 className="text-[12px] font-bold">
                  {r.title}
                </h3>

                <p className={`text-[10px] leading-[1.55] ${muted}`}>
                  {r.text}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* CONTACTS */}
        <section id="contacts">
          <article className={`${card} p-4 md:p-5 flex flex-col gap-3`}>
            <div className="flex flex-col gap-1">
              <h2 className="font-['Playfair_Display'] text-[18px] font-bold">
                Kitchen & Store Contacts
              </h2>

              <p className={`text-[10px] leading-relaxed ${muted}`}>
                Reach the Savanna Grand Hotel operations team for supplier
                onboarding, delivery gate access, or account help.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              {contacts.map(c => (
                <div
                  key={c.label}
                  className="p-3 rounded-md bg-[#f6f2eb] dark:bg-[#211e19] border border-[#e5ddd2] dark:border-[#494137] flex flex-col gap-1"
                >
                  <span className={`text-[9px] ${muted}`}>
                    {c.label}
                  </span>

                  {c.name && (
                    <span className="text-[11px] font-bold">
                      {c.name}
                    </span>
                  )}

                  <span
                    className={`text-[10px] leading-relaxed ${
                      c.plain
                        ? ''
                        : c.accent
                          ? 'text-[#87320d] dark:text-[#edaa82]'
                          : 'text-[#40382f] dark:text-[#e0d5c6]'
                    }`}
                  >
                    {c.value}
                  </span>
                </div>
              ))}
            </div>
          </article>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="w-full bg-[#f3eee5] dark:bg-[#211e19] border-t border-[#e5ddd2] dark:border-[#494137] mt-2">
        <div className="max-w-7xl mx-auto px-3 md:px-6 py-6 flex flex-col gap-5">

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-6">

            {/* BRAND */}
            <div className="lg:col-span-5 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#87320d] text-white flex items-center justify-center">
                  <Icon name="skillet" className="text-[16px]" />
                </div>

                <div className="flex flex-col">
                  <span className="font-['Playfair_Display'] text-[14px] font-bold">
                    StockRoom
                  </span>
                  <span className={`text-[9px] ${muted}`}>
                    Savanna Grand Hotel · Kitchen Ops
                  </span>
                </div>
              </div>

              <p className={`text-[10px] leading-relaxed max-w-sm ${muted}`}>
                One kitchen ledger from loading bay to pass—connecting
                Managers, Storekeepers, Cooks, Chief Cooks, and Suppliers.
              </p>
            </div>

            {/* PORTALS */}
            <div className="lg:col-span-3 flex flex-col gap-2">
              <h2 className="text-[11px] font-bold">
                Portals
              </h2>

              <nav className={`flex flex-col gap-2 text-[10px] ${muted}`}>
                <a href="#overview" className="hover:text-[#87320d]">Overview & Contacts</a>
                <Link to="/portals" className="hover:text-[#87320d]">Manager & Storekeeper Access</Link>
                <Link to="/cook-access" className="hover:text-[#87320d]">Cook Register & Sign In</Link>
                <Link to="/supplier-access" className="hover:text-[#87320d]">Supplier Register & Sign In</Link>
              </nav>
            </div>

            {/* CONTACT DETAILS */}
            <div className="lg:col-span-4 flex flex-col gap-2">
              <h2 className="text-[11px] font-bold">
                Kitchen & Store Desk
              </h2>

              <div className={`flex flex-col gap-2 text-[10px] ${muted}`}>
                <span>
                  Storekeeper · Peter Mwangi — +254 712 440 819
                </span>
                <span>
                  Manager · Grace Wanjiku — +254 720 884 102
                </span>
                <span>
                  ops@savannagrand.co.ke · Westlands, Nairobi
                </span>
                <span>
                  Loading Gate Hours: 06:00–19:00 EAT
                </span>
              </div>
            </div>
          </div>

          {/* COPYRIGHT */}
          <div className="pt-4 border-t border-[#ded5c9] dark:border-[#494137] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <span className={`text-[10px] ${muted}`}>
              © 2026 StockRoom · Savanna Grand Hotel. All rights reserved.
            </span>

            <div className={`flex flex-wrap items-center gap-3 text-[9px] ${muted}`}>
              <span>Role-Locked RBAC</span>
              <span>·</span>
              <span>Firebase Auth + Firestore</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
