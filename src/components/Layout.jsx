import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { isDemo } from '../lib/supabase';
import { resetDemoData } from '../lib/localDb';

const NAV = [
  { to: '/', label: 'Today', icon: '◐', end: true },
  { to: '/schedule', label: 'Schedule', icon: '▦' },
  { to: '/clients', label: 'Clients', icon: '☺' },
  { to: '/invoices', label: 'Invoices', icon: 'R' },
  { to: '/settings', label: 'Settings', icon: '⚙' },
];

export default function Layout() {
  const { session, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="space-y-1">
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.end}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isActive ? 'bg-white/15 text-white' : 'text-navy-100 hover:bg-white/10 hover:text-white'
            }`
          }
        >
          <span className="grid h-6 w-6 place-items-center rounded-md bg-white/10 text-xs" aria-hidden>
            {n.icon}
          </span>
          {n.label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="no-print hidden w-60 shrink-0 flex-col bg-navy p-4 text-white lg:flex lg:sticky lg:top-0 lg:h-screen">
        <Brand />
        <div className="mt-8 flex-1">{nav}</div>
        <Footer email={session.user.email} onSignOut={signOut} />
      </aside>

      {/* Mobile top bar */}
      <header className="no-print sticky top-0 z-40 flex items-center justify-between bg-navy px-4 py-3 text-white lg:hidden">
        <Brand />
        <button onClick={() => setOpen((o) => !o)} className="rounded-lg px-3 py-1.5 text-sm hover:bg-white/10" aria-expanded={open}>
          {open ? 'Close' : 'Menu'}
        </button>
      </header>
      {open && (
        <div className="no-print sticky top-[56px] z-30 bg-navy px-4 pb-4 text-white lg:hidden">
          {nav}
          <div className="mt-4">
            <Footer email={session.user.email} onSignOut={signOut} />
          </div>
        </div>
      )}

      <div className="min-w-0 flex-1">
        {isDemo && (
          <div className="no-print flex flex-wrap items-center justify-center gap-x-3 bg-coral-100 px-4 py-2 text-center text-xs text-coral-800">
            <span>
              <strong>Demo mode</strong> — Supabase isn&apos;t connected yet, so data is fictional and stored only in this browser.
            </span>
            <button
              className="underline"
              onClick={() => {
                resetDemoData();
                window.location.reload();
              }}
            >
              Reset demo data
            </button>
          </div>
        )}
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <img src="/logo.jpg" alt="" className="h-9 w-9 rounded-full bg-white object-cover" />
      <div className="leading-tight">
        <div className="display text-base font-semibold">Mpho Lefophane OT</div>
        <div className="text-[11px] uppercase tracking-wider text-navy-200">Practice admin</div>
      </div>
    </div>
  );
}

function Footer({ email, onSignOut }) {
  return (
    <div className="border-t border-white/10 pt-4 text-xs text-navy-200">
      <div className="truncate">{email}</div>
      {!isDemo && (
        <button onClick={onSignOut} className="mt-2 text-white underline-offset-2 hover:underline">
          Sign out
        </button>
      )}
    </div>
  );
}
