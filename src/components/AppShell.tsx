import type { ReactNode } from 'react';
import {
  BarChart3,
  Bell,
  Home,
  MessageSquare,
  Mic,
  Monitor,
  Plus,
  Smartphone,
} from 'lucide-react';
import type { ViewId } from '../types';

interface AppShellProps {
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
  mobileFrameMode: boolean;
  onToggleMobileFrame: () => void;
  userName: string;
  onEditName: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: ViewId; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Beranda', icon: Home },
  { id: 'practice', label: 'Latihan', icon: Mic },
  { id: 'report', label: 'Laporan', icon: BarChart3 },
  { id: 'qa', label: 'Tanya Jawab', icon: MessageSquare },
];

export function AppShell({
  activeView,
  onNavigate,
  mobileFrameMode,
  onToggleMobileFrame,
  userName,
  onEditName,
  children,
}: AppShellProps) {
  const activeTabId: ViewId = activeView === 'upload' ? 'home' : activeView;

  const bottomNav = (
    <div className="floating-bottom-nav-wrap">
      <nav className="floating-bottom-nav" aria-label="Navigasi utama">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTabId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`bottom-nav-tab ${isActive ? 'active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={17} strokeWidth={isActive ? 2.4 : 2} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="app-layout">
      <header className="top-header">
        <div className="top-header-inner">
          <button
            type="button"
            className="brand-lockup"
            onClick={() => onNavigate('home')}
          >
            <span className="brand-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <circle
                  cx="12"
                  cy="12"
                  r="8.5"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeDasharray="40 16"
                  strokeLinecap="round"
                />
                <circle cx="12" cy="12" r="3.2" fill="currentColor" />
              </svg>
            </span>
            <span className="brand-name">LatihPresentasi</span>
          </button>

          <nav className="desktop-nav" aria-label="Navigasi desktop">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTabId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`desktop-nav-btn ${isActive ? 'active' : ''}`}
                >
                  <Icon size={15} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="mode-toggle-btn"
              title="Unggah atau siapkan presentasi baru"
            >
              <Plus size={14} />
              <span>Unggah Deck</span>
            </button>

            <button
              type="button"
              onClick={onToggleMobileFrame}
              className={`mode-toggle-btn hide-on-mobile ${
                mobileFrameMode ? 'active' : ''
              }`}
              title="Beralih antara tampilan web penuh dan pratinjau mobile"
            >
              {mobileFrameMode ? <Monitor size={14} /> : <Smartphone size={14} />}
              <span>{mobileFrameMode ? 'Tampilan Web' : 'Mode HP'}</span>
            </button>

            <button
              type="button"
              className="icon-circle-btn"
              onClick={() => onNavigate('report')}
              title="Lihat laporan latihan terbaru"
              aria-label="Notifikasi dan laporan"
            >
              <Bell size={16} />
            </button>

            <button
              type="button"
              className="avatar-pill"
              onClick={onEditName}
              title={`Profil ${userName} (klik untuk ubah nama)`}
            >
              {userName.trim().charAt(0).toUpperCase() || 'R'}
            </button>
          </div>
        </div>
      </header>

      <main
        className={`main-container ${mobileFrameMode ? 'mobile-frame-mode' : ''}`}
      >
        {mobileFrameMode ? (
          <div className="mobile-device-shell">
            <div className="mobile-device-scroll">{children}</div>
            {bottomNav}
          </div>
        ) : (
          <>
            {children}
            {bottomNav}
          </>
        )}
      </main>
    </div>
  );
}
