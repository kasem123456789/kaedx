import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    MdDashboard, MdRestaurant, MdSchedule,
    MdVideocam, MdMonitor, MdLogout, MdPets
} from 'react-icons/md';

const navItems = [
    { to: '/', icon: MdDashboard, label: 'แดชบอร์ด', end: true },
    { to: '/feed', icon: MdRestaurant, label: 'ให้อาหาร' },
    { to: '/schedule', icon: MdSchedule, label: 'ตั้งเวลา' },
    { to: '/camera', icon: MdVideocam, label: 'กล้อง' },
    { to: '/status', icon: MdMonitor, label: 'สถานะ' },
];

export default function Layout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="layout">
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="sidebar-brand">
                    <MdPets className="brand-icon" />
                    <span>Pet Feeder</span>
                </div>
                <nav className="sidebar-nav">
                    {navItems.map(({ to, icon: Icon, label, end }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={end}
                            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                        >
                            <Icon size={20} />
                            <span>{label}</span>
                        </NavLink>
                    ))}
                </nav>
                <div className="sidebar-footer">
                    <div className="user-info">
                        <div className="user-avatar">{user?.username?.[0]?.toUpperCase()}</div>
                        <div>
                            <div className="user-name">{user?.full_name || user?.username}</div>
                            <div className="user-role">{user?.role === 'admin' ? 'ผู้ดูแลระบบ' : 'ผู้ใช้งาน'}</div>
                        </div>
                    </div>
                    <button className="logout-btn" onClick={handleLogout}>
                        <MdLogout size={18} />
                        <span>ออกจากระบบ</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="main-content">
                <Outlet />
            </main>
        </div>
    );
}
