'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AdminWorkspaceHeader } from './AdminWorkspaceHeader';
import {
  Activity,
  Users,
  Building2,
  CreditCard,
  Webhook,
  BriefcaseBusiness,
  Megaphone,
  Flag,
  ClipboardList,
  Settings,
  ShieldCheck,
  Bell,
  UserCog,
  Layers,
  Headset,
  TicketCheck,
  Code2,
} from 'lucide-react';
const items = [
  ['Overview', '/admin', Activity],
  ['Support Inbox', '/admin/support', Headset],
  ['Ticket Management', '/admin/support/tickets', TicketCheck],
  ['Live & Users', '/admin/users', Users],
  ['Organizations', '/admin/organizations', Building2],
  ['Subscriptions', '/admin/subscriptions', Layers],
  ['Payments', '/admin/payments', CreditCard],
  ['Webhooks', '/admin/webhooks', Webhook],
  ['Jobs', '/admin/jobs', BriefcaseBusiness],
  ['Activity', '/admin/activity', Activity],
  ['Alerts', '/admin/alerts', Bell],
  ['Announcements', '/admin/announcements', Megaphone],
  ['Feature Flags', '/admin/flags', Flag],
  ['Audit Logs', '/admin/audit', ClipboardList],
  ['Dev Log', '/admin/dev-logs', Code2],
  ['Admins', '/admin/admins', UserCog],
  ['System', '/admin/system', Settings],
] as const;
export function AdminShell({
  children,
  active = 'Overview',
}: {
  children: ReactNode;
  active?: string;
}) {
  const [navOpen, setNavOpen] = useState(false);
  const closeNav = () => setNavOpen(false);
  return (
    <div className={`shell ${navOpen ? 'nav-open' : ''}`}>
      {navOpen && (
        <button
          type="button"
          className="mobile-nav-backdrop"
          aria-label="Tutup navigasi"
          onClick={closeNav}
        />
      )}
      <aside
        id="admin-nav"
        className="sidebar"
        aria-label="Navigasi admin"
        style={{ borderTop: '4px solid var(--primary)' }}
      >
        <Link href="/admin" onClick={closeNav} className="brand">
          <Image src="/brand/logo-utama-horizontal.png" width={166} height={22} alt="LokaSponsor" />
        </Link>
        <div className="adminbadge">ADMIN CONSOLE</div>
        <div className="navlist">
          {items.map(([name, href, Icon]) => (
            <Link
              href={href}
              key={href}
              onClick={closeNav}
              className={`navlink ${active === name ? 'active' : ''}`}
            >
              <Icon size={17} />
              {name}
            </Link>
          ))}
        </div>
        <div style={{ marginTop: 'auto' }} className="sub">
          <ShieldCheck size={15} /> Secure admin workspace
        </div>
      </aside>
      <main className="main">
        <div className="adminbar" />
        <AdminWorkspaceHeader onMenuToggle={() => setNavOpen((open) => !open)} menuOpen={navOpen} />
        {children}
      </main>
    </div>
  );
}
