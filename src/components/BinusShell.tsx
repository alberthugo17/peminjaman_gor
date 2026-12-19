import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  CalendarCheck2,
  ClipboardList,
  Grip,
  LayoutGrid,
  Menu,
  Package,
  QrCode,
  ShieldCheck,
  Smile,
  Wrench,
  X,
} from 'lucide-react';
import { ROLE_USERS } from '../sim/seed';
import { UserRole } from '../sim/types';
import studentAvatar from '../assets/images/avatar_binus_student_1797695368381.jpg';

export type NavPageId =
  | 'dashboard'
  | 'booking'
  | 'my-qr'
  | 'inventory'
  | 'damage'
  | 'admin'
  | 'reports';

interface BinusShellProps {
  activePage: NavPageId;
  onNavigate: (page: NavPageId) => void;
  currentRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  unreadCount: number;
  pendingCount: number;
  onOpenNotifications: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavPageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: UserRole[];
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'booking', label: 'Reservasi Lapangan', icon: CalendarCheck2 },
  { id: 'my-qr', label: 'Jadwal & QR Saya', icon: QrCode },
  { id: 'inventory', label: 'Peminjaman Alat', icon: Package },
  { id: 'damage', label: 'Laporan Kerusakan', icon: Wrench },
  { id: 'admin', label: 'Verifikasi & Admin', icon: ShieldCheck, roles: ['Administrator', 'FacilityManager'] },
  { id: 'reports', label: 'Laporan Operasional', icon: BarChart3 },
];

export const BinusShell: React.FC<BinusShellProps> = ({
  activePage,
  onNavigate,
  currentRole,
  onChangeRole,
  unreadCount,
  pendingCount,
  onOpenNotifications,
  children,
}) => {
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const user = ROLE_USERS[currentRole];
  const visibleItems = NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(currentRole));

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f6f8] text-[#333333]">
      {/* Exact BINUSMAYA White Global Top Bar */}
      <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-3 sm:px-5 flex items-center justify-between gap-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Buka navigasi"
            className="lg:hidden rounded p-1.5 text-slate-700 hover:bg-slate-100"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2.5 shrink-0 whitespace-nowrap"
          >
            <Grip className="h-5 w-5 text-slate-900 hidden sm:block" />
            <span className="text-[19px] tracking-tight leading-none">
              <span className="font-bold text-slate-900">BINUS</span>
              <span className="font-normal text-[#f3931b]">MAYA</span>
            </span>
          </button>
          <span className="hidden sm:inline-block h-5 w-px bg-slate-300 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline-block text-[12px] tracking-[0.06em] font-medium text-slate-600 uppercase truncate">
            GOR MANAGEMENT SYSTEM
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={`Notifikasi (${unreadCount} belum dibaca)`}
            className="relative rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-red-600 px-1 text-[10px] font-bold text-white flex items-center justify-center tabular-nums">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              aria-label="Profil pengguna SSO BINUSIAN"
              className="flex items-center gap-2 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0090d4]"
            >
              <img
                src={studentAvatar}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-full object-cover border border-slate-200"
              />
            </button>
            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-lg border border-slate-200 bg-white p-3.5 shadow-lg z-50">
                <div className="text-xs font-semibold text-slate-900">{user.name}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{user.email}</div>
                <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600 space-y-0.5">
                  <div>BINUSIAN ID: <span className="font-mono text-slate-900">{user.binusianId}</span></div>
                  <div>Auth: <span className="text-emerald-700 font-medium">SSO BINUSIAN (Demo)</span></div>
                  <div>Peran: <span className="font-semibold text-[#f3931b]">{user.roleLabel}</span></div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setRoleModalOpen(true);
                  }}
                  className="mt-3 w-full rounded bg-[#0090d4] py-1.5 text-xs font-semibold text-white hover:bg-[#0077b2]"
                >
                  Ganti Peran Demo
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Layout: Iconic BINUSMAYA Cyan-Blue Sidebar + Light Gray Canvas */}
      <div className="flex flex-1 min-h-0">
        {/* Mobile Backdrop */}
        {mobileOpen && (
          <div
            className="fixed inset-0 top-14 z-30 bg-black/30 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        <aside
          className={`${
            mobileOpen ? 'fixed inset-y-0 left-0 top-14 z-40 translate-x-0' : 'hidden lg:flex'
          } w-[228px] shrink-0 flex-col bg-[#0090d4] text-white select-none`}
        >
          {/* Inset Role Card matching BINUSMAYA screenshot */}
          <div className="p-3">
            <div className="rounded-lg bg-[#03699c] p-3.5 shadow-inner">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs text-white/95">
                  <Smile className="h-4 w-4 text-white" />
                  <span className="font-medium">Role</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRoleModalOpen(true)}
                  className="rounded bg-[#f3931b] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white hover:bg-[#d97e0d] transition-colors whitespace-nowrap"
                >
                  CHANGE
                </button>
              </div>
              <div className="mt-3.5 text-[15px] font-bold leading-snug text-white">
                {user.roleLabel}
              </div>
              <div className="mt-0.5 text-[11px] text-white/85 leading-snug">
                {user.subtitle}
              </div>
              <div className="text-[11px] text-white/85 leading-snug">
                {user.campus}
              </div>
            </div>
          </div>

          {/* Full-bleed Sidebar Menu Rows */}
          <nav className="flex-1 py-2 overflow-y-auto" aria-label="Menu utama SIM-GOR">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-4 py-2.5 text-left text-[13px] font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#005b86] text-white font-semibold'
                      : 'text-white/95 hover:bg-[#007bb6]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="h-[17px] w-[17px] shrink-0 opacity-95" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'admin' && pendingCount > 0 && (
                    <span className="rounded bg-[#f3931b] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                      {pendingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Subtle footer info */}
          <div className="px-4 py-3 border-t border-white/15 text-[10.5px] text-white/75 flex items-center gap-1.5">
            <ClipboardList className="h-3.5 w-3.5 shrink-0" />
            <span>SIM-GOR · 06:00–19:00 WIB</span>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7 overflow-x-hidden">
          {children}
        </main>
      </div>

      {/* Role Switcher Modal */}
      {roleModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="role-modal-title"
        >
          <div className="w-full max-w-md rounded-lg bg-white border border-slate-200 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 bg-[#0090d4] text-white">
              <h2 id="role-modal-title" className="text-sm font-bold">
                Ganti Peran Pengguna (Demo SSO BINUSIAN)
              </h2>
              <button
                type="button"
                onClick={() => setRoleModalOpen(false)}
                aria-label="Tutup dialog"
                className="rounded p-1 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 space-y-2">
              {(Object.keys(ROLE_USERS) as UserRole[]).map((roleKey) => {
                const ru = ROLE_USERS[roleKey];
                const selected = ru.role === currentRole;
                return (
                  <button
                    key={roleKey}
                    type="button"
                    onClick={() => {
                      onChangeRole(roleKey);
                      setRoleModalOpen(false);
                    }}
                    className={`w-full rounded-lg border p-3.5 text-left transition-colors ${
                      selected
                        ? 'border-[#0090d4] bg-[#eff8fc]'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900">{ru.roleLabel}</span>
                      {selected && (
                        <span className="text-[11px] font-bold text-[#f3931b] uppercase">Aktif</span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-600">{ru.name} · {ru.subtitle}</div>
                    <div className="mt-0.5 font-mono text-[10.5px] text-slate-400">
                      ID: {ru.binusianId} · {ru.email}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
