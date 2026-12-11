import {useState} from 'react';
import {NavLink, Outlet} from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Clock,
  LayoutDashboard,
  Menu,
  Pencil,
  PoundSterling,
  TableProperties,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  {to: '/', label: 'Overview', icon: LayoutDashboard, end: true},
  {to: '/add', label: 'Add', icon: UserPlus},
  {to: '/update', label: 'Update', icon: Pencil},
  {to: '/delete', label: 'Delete', icon: Trash2},
  {to: '/dept-stats', label: 'Dept Stats', icon: BarChart3},
  {to: '/long-stay', label: 'Long Stay', icon: Clock},
  {to: '/avg-cost', label: 'Avg Cost', icon: PoundSterling},
  {to: '/summary', label: 'Summary', icon: TableProperties},
];

export default function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand">
          <span className="brand-mark">
            <Activity size={16} strokeWidth={2.5} aria-hidden="true" />
          </span>
          <span>MedTrack</span>
        </NavLink>

        <nav aria-label="Primary navigation" className="navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({isActive}) =>
                  `nav-link${isActive ? ' active' : ''}`
                }
              >
                <Icon size={16} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {/* Mobile Header */}
      <header className="mobile-header">
        <NavLink
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="brand"
        >
          <span className="brand-mark">
            <Activity size={16} strokeWidth={2.5} aria-hidden="true" />
          </span>
          <span>MedTrack</span>
        </NavLink>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
          className="mobile-menu-btn"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav aria-label="Mobile navigation" className="mobile-drawer">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({isActive}) =>
                  `nav-link${isActive ? ' active' : ''}`
                }
              >
                <Icon size={16} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      )}

      {/* Main Content */}
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
