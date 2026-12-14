import React from 'react';
import { Menu, X, Bell, LogOut } from 'lucide-react';
import { LogoCompacto } from '@/components/Logo';

const Sidebar = ({
  sections,
  activeSection,
  setActiveSection,
  menuOpen,
  setMenuOpen,
  user,
  onLogout,
  setShowNotificationSettings
}) => {
  return (
    <>
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[var(--rp-surface)] border-b border-[var(--rp-line)] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
          <LogoCompacto variant="light" showTagline={false} />
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowNotificationSettings(true)}
              className="p-2 hover:bg-[var(--rp-t1)] rounded-lg transition-colors"
              title="Configurar Lembretes"
              data-testid="notification-settings-btn"
            >
              <Bell size={24} className="text-[var(--rp-plum)]" />
            </button>
            <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden p-2 hover:bg-[var(--rp-t1)] rounded-lg">
              {menuOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </header>

      {/* Sidebar Navigation */}
      <aside className={`fixed md:static left-0 top-16 bottom-0 w-80 bg-[var(--rp-surface)] border-r border-[var(--rp-line)] overflow-y-auto transition-transform md:translate-x-0 ${menuOpen ? 'translate-x-0' : '-translate-x-full'} z-40`}>
        <nav className="p-4 space-y-2">
          {sections.map((section) => {
            const Icon = section.icon;
            const isDisabled = section.comingSoon;
            return (
              <button
                key={section.id}
                onClick={() => {
                  if (!isDisabled) {
                    setActiveSection(section.id);
                    setMenuOpen(false);
                  }
                }}
                className={`w-full text-left p-4 rounded-lg transition-all ${activeSection === section.id ? 'bg-[var(--rp-t1)] border-l-4 border-[var(--rp-plum)]' : isDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-[var(--rp-t1)]'}`}
                disabled={isDisabled}
              >
                <div className="flex items-center gap-3">
                  <Icon className={activeSection === section.id ? 'text-[var(--rp-plum)]' : isDisabled ? 'text-[var(--rp-muted)]' : 'text-[var(--rp-muted)]'} size={24} />
                  <div className="text-left">
                    <p className={`font-semibold ${activeSection === section.id ? 'text-[var(--rp-plum)]' : isDisabled ? 'text-[var(--rp-muted)]' : 'text-[var(--rp-ink)]'}`}>
                      {section.title}
                      {isDisabled && <span className="ml-2 text-xs bg-[var(--rp-t1)] text-[var(--rp-muted)] px-2 py-0.5 rounded-full">Em breve</span>}
                    </p>
                    <p className={`text-xs ${isDisabled ? 'text-[var(--rp-muted)]' : 'text-[var(--rp-muted)]'}`}>{section.subtitle}</p>
                  </div>
                </div>
              </button>
            );
          })}

          {/* User Profile & Logout */}
          {user && (
            <div style={{
              marginTop: '1.5rem',
              paddingTop: '1.5rem',
              borderTop: '1px solid var(--rp-line)'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.75rem',
                background: 'var(--rp-t1)',
                borderRadius: '12px',
                marginBottom: '0.75rem'
              }}>
                {user.picture ? (
                  <img
                    src={user.picture}
                    alt={user.name}
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      objectFit: 'cover'
                    }}
                  />
                ) : (
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background: 'var(--rp-plum)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: 600
                  }}>
                    {user.name?.charAt(0).toUpperCase()}
                  </div>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{
                    fontWeight: 600,
                    color: 'var(--rp-plum)',
                    fontSize: '0.9rem',
                    margin: 0,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>{user.name}</p>
                  <p style={{
                    fontSize: '0.75rem',
                    color: 'var(--rp-muted)',
                    margin: 0,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>{user.email}</p>
                </div>
              </div>
              <button
                onClick={onLogout}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem',
                  background: 'transparent',
                  border: '1px solid var(--rp-line)',
                  borderRadius: '8px',
                  color: 'var(--rp-muted)',
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
                data-testid="logout-btn"
              >
                <LogOut size={16} />
                Sair
              </button>
            </div>
          )}
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;
