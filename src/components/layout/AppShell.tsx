'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { WorkspaceHeader } from './WorkspaceHeader';
import { AnnouncementBanner } from '@/components/announcements/AnnouncementBanner';
import {
  LayoutDashboard,
  FileText,
  Building2,
  KanbanSquare,
  Send,
  Calculator,
  PanelsTopLeft,
  ChartNoAxesCombined,
  Settings,
  HelpCircle,
  Handshake,
  Users,
  Inbox,
  ListTodo,
  Trash2,
  CreditCard,
  Gift,
  Sparkles,
} from 'lucide-react';
const nav = [
  {
    label: 'WORKSPACE',
    items: [
      ['Dashboard', '/dashboard', LayoutDashboard],
      ['Proposal', '/proposals', FileText],
      ['Templates', '/templates', PanelsTopLeft],
      ['Database Brand', '/brands', Building2],
      ['Pipeline', '/pipeline', KanbanSquare],
      ['Pitching', '/pitching', Send],
      ['Deal Rooms', '/deal-rooms', Handshake],
      ['Tim', '/team', Users],
      ['Kotak Masuk', '/inbox', Inbox],
      ['Tugas', '/tasks', ListTodo],
      ['Sampah', '/trash', Trash2],
    ],
  },
  {
    label: 'TOOLS',
    items: [
      ['Kalkulator Paket', '/calculator', Calculator],
      ['Media Kit', '/media-kit', PanelsTopLeft],
      ['Laporan', '/reports', ChartNoAxesCombined],
      ['Paket & Billing', '/billing', CreditCard],
      ['Referral', '/referrals', Gift],
      ['Pembaruan', '/whats-new', Sparkles],
    ],
  },
] as const;
export function AppShell({
  children,
  active = 'Dashboard',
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
      <aside id="workspace-nav" className="sidebar" aria-label="Navigasi workspace">
        <Link href="/dashboard" className="brand" onClick={closeNav}>
          <Image
            src="/brand/logo-utama-horizontal.png"
            width={180}
            height={24}
            alt="LokaSponsor"
            priority
          />
        </Link>
        <div>
          {nav.map((group) => (
            <div key={group.label} style={{ marginBottom: 22 }}>
              <div className="navlabel">{group.label}</div>
              <div className="navlist">
                {group.items.map(([label, href, Icon]) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={closeNav}
                    className={`navlink ${active === label ? 'active' : ''}`}
                  >
                    <Icon size={17} />
                    {label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 'auto' }}>
          <Link href="/settings" onClick={closeNav} className="navlink">
            <Settings size={17} />
            Pengaturan
          </Link>
          <Link href="/help" onClick={closeNav} className="navlink">
            <HelpCircle size={17} />
            Pusat Bantuan
          </Link>
        </div>
        <div
          className="card"
          style={{ background: 'var(--blue-wash)', boxShadow: 'none', padding: 14 }}
        >
          <b style={{ fontSize: 12 }}>Tingkatkan ke Pro</b>
          <p className="sub" style={{ fontSize: 11 }}>
            Buka lebih banyak proposal dan fitur kolaborasi.
          </p>
          <Link
            href="/billing/plans"
            onClick={closeNav}
            className="btn"
            style={{ width: '100%', fontSize: 11 }}
          >
            Lihat Paket
          </Link>
        </div>
      </aside>
      <main className="main">
        <WorkspaceHeader onMenuToggle={() => setNavOpen((open) => !open)} menuOpen={navOpen} />
        <AnnouncementBanner />
        {children}
      </main>
    </div>
  );
}
