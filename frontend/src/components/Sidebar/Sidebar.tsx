import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { User } from '../../types';

interface SidebarProps {
  user: User | null;
  onLogout: () => void;
  unreadCount: number;
}

const ROLE_BADGE: Record<string, string> = { Admin: 'danger', Engineer: 'primary', Viewer: 'success' };

const Sidebar: React.FC<SidebarProps> = ({ user, onLogout, unreadCount }) => {
  const navigate = useNavigate();
  const role = user?.RoleName;

  const allNavItems = [
    { to: '/',           icon: '📊', label: 'Dashboard',  roles: ['Admin','Engineer','Viewer'] },
    { to: '/documents',  icon: '📄', label: 'Documents',   roles: ['Admin','Engineer'] },
    { to: '/isometrics', icon: '📐', label: 'Isometrics',  roles: ['Admin','Engineer'] },
    { to: '/workflow',   icon: '🔄', label: 'Workflow',    roles: ['Admin','Engineer','Viewer'] },
  ];

  const navItems = allNavItems.filter(item => role && item.roles.includes(role));

  return (
    <nav className="d-flex flex-column bg-dark text-white" style={{ width: 230, minHeight: '100vh', padding: '1rem 0' }}>
      <div className="px-3 mb-4 border-bottom border-secondary pb-3">
        <h5 className="fw-bold text-warning mb-0">⚙️ PED</h5>
        <small className="text-muted" style={{ fontSize: 11 }}>Project Engineering Dashboard</small>
      </div>

      <ul className="nav flex-column px-2 flex-grow-1">
        {navItems.map(({ to, icon, label }) => (
          <li key={to} className="nav-item mb-1">
            <NavLink to={to} end={to === '/'}
              className={({ isActive }) => `nav-link rounded d-flex align-items-center gap-2 ${isActive ? 'bg-warning text-dark fw-semibold' : 'text-white-50'}`}
              style={{ padding: '0.6rem 0.75rem' }}>
              <span style={{ fontSize: 16 }}>{icon}</span>
              <span style={{ fontSize: 14 }}>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="px-3 mb-3">
        <div className="rounded p-2" style={{ background: 'rgba(255,255,255,0.05)', fontSize: 11 }}>
          <div className="text-muted mb-1">Your permissions:</div>
          {role === 'Admin' && <><div className="text-success">✓ Full access — create, edit, delete</div></>}
          {role === 'Engineer' && <><div className="text-success">✓ Submit docs, update status</div><div className="text-warning">✗ Cannot delete records</div></>}
          {role === 'Viewer' && <><div className="text-success">✓ View dashboard &amp; workflow</div><div className="text-warning">✗ Read only access</div></>}
        </div>
      </div>

      <div className="px-3 pt-3 border-top border-secondary">
        <div className="d-flex align-items-center gap-2 mb-2">
          <div className="rounded-circle bg-warning d-flex align-items-center justify-content-center text-dark fw-bold"
            style={{ width: 34, height: 34, fontSize: 13, flexShrink: 0 }}>
            {user?.FullName?.charAt(0).toUpperCase()}
          </div>
          <div style={{ overflow: 'hidden', flex: 1 }}>
            <div className="text-white fw-semibold text-truncate" style={{ fontSize: 13 }}>{user?.FullName}</div>
            <span className={`badge bg-${ROLE_BADGE[role || 'Viewer']}`} style={{ fontSize: 10 }}>{role}</span>
          </div>
          {unreadCount > 0 && <span className="badge bg-danger rounded-pill" style={{ fontSize: 10 }}>{unreadCount}</span>}
        </div>
        <button className="btn btn-sm btn-outline-danger w-100" onClick={() => { onLogout(); navigate('/login'); }}>Logout</button>
      </div>
    </nav>
  );
};

export default Sidebar;
