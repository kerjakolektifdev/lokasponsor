'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Bell, LogOut, Menu, Search, ShieldCheck, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/browser';

type Account = {
  user: { fullName: string; email?: string };
  organization: { name?: string } | null;
  role: string;
};
type Props = { onMenuToggle: () => void; menuOpen: boolean };

export function WorkspaceHeader({ onMenuToggle, menuOpen }: Props) {
  const [account, setAccount] = useState<Account | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    fetch('/api/account', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => setAccount(j.data ?? null))
      .catch(() => setAccount(null));
    fetch('/api/admin/account', { cache: 'no-store' })
      .then((r) => {
        setIsAdmin(r.ok);
      })
      .catch(() => setIsAdmin(false));
  }, []);
  const name = account?.user.fullName || account?.user.email?.split('@')[0] || 'Workspace';
  const initial = name.slice(0, 1).toUpperCase();
  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.assign('/login');
  }
  return (
    <header className="topbar">
      <button
        type="button"
        className="mobile-toggle"
        aria-label={menuOpen ? 'Tutup navigasi' : 'Buka navigasi'}
        aria-controls="workspace-nav"
        aria-expanded={menuOpen}
        onClick={onMenuToggle}
      >
        {menuOpen ? <X size={19} /> : <Menu size={19} />}
      </button>
      <Link href="/search" className="searchbox">
        <Search size={14} style={{ display: 'inline', marginRight: 8 }} />
        Cari proposal, brand, atau pitch… <kbd>Ctrl K</kbd>
      </Link>
      <div className="workspace-actions">
        {isAdmin && (
          <Link
            href="/admin"
            aria-label="Buka Admin Console"
            className="icon-link"
            title="Admin Console"
          >
            <ShieldCheck size={18} />
          </Link>
        )}
        <Link href="/inbox" aria-label="Kotak masuk" className="icon-link">
          <Bell size={18} />
        </Link>
        <div className="account-chip">
          <div className="account-avatar">{initial}</div>
          <div className="account-details">
            <b>{name}</b>
            <small>{account?.organization?.name ?? 'Workspace'}</small>
          </div>
        </div>
        <button className="icon-link" onClick={() => void logout()} aria-label="Keluar">
          <LogOut size={17} />
        </button>
      </div>
    </header>
  );
}
