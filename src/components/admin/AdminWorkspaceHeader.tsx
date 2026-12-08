'use client';

import { useEffect, useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/browser';

type Props = { onMenuToggle: () => void; menuOpen: boolean };

export function AdminWorkspaceHeader({ onMenuToggle, menuOpen }: Props) {
  const [data, setData] = useState<{ name: string; role: string } | null>(null);
  useEffect(() => {
    fetch('/api/admin/account', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => setData(j.data ?? null))
      .catch(() => setData(null));
  }, []);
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
        aria-controls="admin-nav"
        aria-expanded={menuOpen}
        onClick={onMenuToggle}
      >
        {menuOpen ? <X size={19} /> : <Menu size={19} />}
      </button>
      <div className="admin-header-title">
        <b>Admin Console</b>
        <span className="adminbadge">PLATFORM OPERATIONS</span>
      </div>
      <div className="admin-header-actions">
        <span className="pill">{data?.role ?? 'Admin session'}</span>
        <b>{data?.name ?? 'Administrator'}</b>
        <button
          className="icon-link"
          aria-label="Keluar dari Admin Console"
          onClick={() => void logout()}
        >
          <LogOut size={17} />
        </button>
      </div>
    </header>
  );
}
