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
    title: 'Book Keeper',
    text: 'Research on suppliers and feed the system what they actually sell providing background data from which a request order  message can be generated directly from manager to send to supplier contact area',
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
  const [dark, setDark] = useState(() => getSavedTheme() === "dark");

  useEffect(() => {
    saveTheme(dark ? "dark" : "light");
  }, [dark]);

  const navLink = `text-sm ${muted} hover:text-[#87320d] dark:hover:text-[#edaa82]`
  const wrap = 'mx-auto w-full max-w-6xl px-4 sm:px-6'
  const h2 = 'text-xl sm:text-2xl font-bold tracking-tight'
  const line = 'border-[#e8dfd3] dark:border-[#403a32]'
  const solidBtn =
    'inline-flex items-center justify-center gap-2 rounded-full bg-[#87320d] font-semibold text-white transition-colors hover:bg-[#692607]'

  const contactHref = (value) => {
    if (value.includes('@')) return `mailto:${value}`
    if (value.startsWith('+')) return `tel:${value.replaceAll(' ', '')}`
    return null
  }

  return (
    <div className="min-h-screen bg-[#faf7f0] font-['Inter'] text-[#24201b] antialiased dark:bg-[#191713] dark:text-[#f2ede5]">
      <header className={`sticky top-0 z-30 border-b ${line} bg-[#faf7f0]/95 backdrop-blur-sm dark:bg-[#191713]/95`}>
        <div className={`${wrap} flex h-14 items-center justify-between gap-3`}>
          <a href="#overview" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#87320d] text-white">
              <Icon name="skillet" className="text-[18px]" />
            </span>
            <span className="font-bold">StockRoom</span>
          </a>

          <nav className="hidden md:flex items-center gap-6">
            <a href="#overview" className={navLink}>Overview</a>
            <a href="#roles" className={navLink}>Roles</a>
            <a href="#contacts" className={navLink}>Contacts</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Toggle color theme"
              onClick={() => setDark((d) => !d)}
              className="flex h-10 w-10 items-center justify-center rounded-full"
            >
              <Icon name={dark ? 'light_mode' : 'dark_mode'} className="text-[20px]" />
            </button>
            <Link to="/portals" className={`${solidBtn} h-10 px-4 text-sm`}>
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className={wrap}>
        <section id="overview" className="grid scroll-mt-16 gap-10 py-10 sm:py-16 lg:grid-cols-2 lg:items-center">
          <div>
            <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
              One kitchen ledger from loading bay to pass.
            </h1>
            <p className={`mt-4 max-w-md text-base leading-relaxed ${muted}`}>
              Deliveries, recipes, portions and waste, shared by your whole
              kitchen and store team.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/portals" className={`${solidBtn} h-12 px-6 text-sm`}>
                Sign in or register
                <Icon name="arrow_forward" className="text-[18px]" />
              </Link>
              <a href="#contacts" className="py-2 text-center text-sm font-semibold text-[#87320d] dark:text-[#edaa82] sm:px-3">
                Contact the kitchen
              </a>
            </div>
          </div>

          <div className={`divide-y divide-[#e8dfd3] border-y ${line} dark:divide-[#403a32]`}>
            {steps.map((s) => (
              <div key={s.title} className="flex gap-3 py-4">
                <Icon name={s.icon} className={`text-[22px] ${s.color}`} />
                <div>
                  <h3 className="text-sm font-semibold">{s.title}</h3>
                  <p className={`mt-1 text-[13px] leading-relaxed ${muted}`}>{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="roles" className={`scroll-mt-16 border-t ${line} py-10`}>
          <h2 className={h2}>Built for every role</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {roles.map((r) => (
              <article key={r.title} className="flex gap-3 lg:flex-col">
                <Icon name={r.icon} className={`text-[24px] ${r.color}`} />
                <div>
                  <h3 className="text-sm font-semibold">{r.title}</h3>
                  <p className={`mt-1 text-[13px] leading-relaxed ${muted}`}>{r.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="contacts" className={`scroll-mt-16 border-t ${line} py-10`}>
          <h2 className={h2}>Contacts</h2>
          <dl className={`${card} mt-6 grid gap-x-8 gap-y-5 p-5 sm:grid-cols-2 lg:grid-cols-4`}>
            {contacts.map((c) => {
              const href = contactHref(c.value)

              return (
                <div key={c.label}>
                  <dt className={`text-xs ${muted}`}>{c.label}</dt>
                  <dd className="mt-1 break-words text-sm">
                    {c.name && <span className="block font-semibold">{c.name}</span>}
                    {href ? (
                      <a href={href} className="inline-block py-1 text-[#87320d] dark:text-[#edaa82]">
                        {c.value}
                      </a>
                    ) : (
                      c.value
                    )}
                  </dd>
                </div>
              )
            })}
          </dl>
        </section>
      </main>

      <footer className={`border-t ${line}`}>
        <div className={`${wrap} flex flex-col gap-4 py-6 text-xs ${muted} sm:flex-row sm:items-center sm:justify-between`}>
          <span>© 2026 StockRoom · Savanna Grand Hotel</span>
          <nav className="flex flex-wrap gap-x-5 gap-y-2">
            <Link to="/portals" className="py-1">All portals</Link>
            <Link to="/cook-access" className="py-1">Cook sign in</Link>
            <Link to="/supplier-access" className="py-1">Supplier sign in</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}