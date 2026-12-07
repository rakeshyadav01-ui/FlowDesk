
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
    LayoutDashboard,
    Users,
    ClipboardList,
    AlertCircle,
    Menu,
    X,
    MessageCircle,
    Search,
    ChevronDown,
    LogOut,
    Settings,
    UserCircle,
    Workflow,
    Camera,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

interface ManagerLayoutProps {
    children: React.ReactNode;
    activePage: string;
    onNavigate: (page: string) => void;
    unreadMessagesCount?: number;
}

const navigation = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Team Members', icon: Users },
    { name: 'Tasks', icon: ClipboardList },
    { name: 'Overdue Tasks', icon: AlertCircle },
];

const ManagerLayout = ({
    children,
    activePage,
    onNavigate,
    unreadMessagesCount = 0,
}: ManagerLayoutProps) => {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const { user, clearUser } = useAuth();
    const navigate = useNavigate();

    const handleNavigate = (page: string) => {
        onNavigate(page);
        setMobileOpen(false);
    };

    const openProfile = () => {
        setProfileOpen(false);
        navigate('/manager/profile');
    };

    const handleLogout = async () => {
        setLoggingOut(true);

        try {
            await api.post('/user/logout');
            clearUser();
            navigate('/login', { replace: true });
        } catch (error) {
            console.error('Logout failed:', error);
            window.alert('Unable to logout. Please try again.');
        } finally {
            setLoggingOut(false);
        }
    };

    const initials = `${user?.firstName?.charAt(0) || 'M'}${user?.lastName?.charAt(0) || ''}`.toUpperCase();

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800">

            {/* Mobile overlay */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-slate-950 text-white transition-transform duration-300 lg:translate-x-0 ${
                    mobileOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                {/* Logo */}
                <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500">
                            <Workflow size={23} />
                        </div>

                        <div>
                            <h1 className="text-xl font-bold tracking-wide">
                                FlowDesk
                            </h1>
                            <p className="text-xs text-slate-400">
                                Manager Workspace
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={() => setMobileOpen(false)}
                        className="text-slate-400 hover:text-white lg:hidden"
                    >
                        <X size={22} />
                    </button>
                </div>

                {/* Navigation */}
                <div className="flex-1 px-4 py-8">
                    <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
                        Workspace
                    </p>

                    <nav className="space-y-2">
                        {navigation.map((item) => {
                            const Icon = item.icon;
                            const active = activePage === item.name;

                            return (
                                <button
                                    key={item.name}
                                    onClick={() => handleNavigate(item.name)}
                                    className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                                        active
                                            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950/30'
                                            : 'text-slate-400 hover:bg-white/5 hover:text-white'
                                    }`}
                                >
                                    <Icon size={19} />
                                    {item.name}
                                </button>
                            );
                        })}
                    </nav>
                </div>

                {/* Bottom sidebar */}
                <div className="border-t border-white/10 p-5">
                    <div className="rounded-xl bg-white/5 p-4">
                        <p className="text-sm font-semibold">
                            Need assistance?
                        </p>
                        <p className="mt-1 text-xs leading-5 text-slate-400">
                            Contact your organization administrator for support.
                        </p>
                    </div>

                    <p className="mt-5 text-center text-xs text-slate-500">
                        FlowDesk © 2026
                    </p>
                </div>
            </aside>

            {/* Main area */}
            <div className="min-h-screen lg:pl-72">

                {/* Topbar */}
                <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur-xl sm:px-8">

                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setMobileOpen(true)}
                            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                        >
                            <Menu size={23} />
                        </button>

                        <div>
                            <h2 className="text-lg font-bold text-slate-900">
                                {activePage}
                            </h2>
                            <p className="hidden text-xs text-slate-500 sm:block">
                                Manage your team and organization tasks
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-5">

                        {/* Search */}
                        <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 md:flex">
                            <Search size={17} className="text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search..."
                                className="w-32 bg-transparent text-sm outline-none placeholder:text-slate-400"
                            />
                        </div>

                        {/* Messages / unread indicator */}
                        <button
                            type="button"
                            onClick={() => handleNavigate('Messages')}
                            className="relative rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                            title={unreadMessagesCount > 0
                                ? `${unreadMessagesCount} unread message${unreadMessagesCount === 1 ? '' : 's'}`
                                : 'Open messages'}
                            aria-label={unreadMessagesCount > 0
                                ? `Messages, ${unreadMessagesCount} unread`
                                : 'Messages'}
                        >
                            <MessageCircle size={21} />
                            {unreadMessagesCount > 0 && (
                                <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
                                    {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
                                </span>
                            )}
                        </button>

                        {/* Profile */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setProfileOpen(!profileOpen)}
                                className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-slate-100"
                            >
                                {user?.profilePhoto ? (
                                    <img
                                        src={user.profilePhoto}
                                        alt="Profile"
                                        className="h-9 w-9 rounded-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                                        {initials}
                                    </div>
                                )}

                                <div className="hidden text-left sm:block">
                                    <p className="text-sm font-semibold text-slate-800">
                                        {user?.firstName || 'Manager'}{' '}
                                        {user?.lastName || ''}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        Manager
                                    </p>
                                </div>

                                <ChevronDown
                                    size={16}
                                    className="hidden text-slate-400 sm:block"
                                />
                            </button>

                            {profileOpen && (
                                <>
                                    <button
                                        type="button"
                                        aria-label="Close profile menu"
                                        className="fixed inset-0 z-40 cursor-default"
                                        onClick={() => setProfileOpen(false)}
                                    />

                                    <div className="absolute right-0 top-14 z-50 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">

                                        {/* User details */}
                                        <div className="border-b border-slate-100 px-3 pb-4">
                                            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                                My Account
                                            </p>

                                            <div className="flex items-center gap-3">
                                                {user?.profilePhoto ? (
                                                    <img
                                                        src={user.profilePhoto}
                                                        alt="Profile"
                                                        className="h-12 w-12 rounded-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
                                                        {initials}
                                                    </div>
                                                )}

                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold text-slate-800">
                                                        {user?.firstName}{' '}
                                                        {user?.lastName || ''}
                                                    </p>
                                                    <p className="truncate text-xs text-slate-500">
                                                        {user?.emailId}
                                                    </p>
                                                    <span className="mt-1 inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                                                        Manager
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Profile options */}
                                        <div className="space-y-1 py-2">
                                            <button
                                                type="button"
                                                onClick={openProfile}
                                                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50"
                                            >
                                                <UserCircle size={17} />
                                                My Profile
                                            </button>

                                            <button
                                                type="button"
                                                onClick={openProfile}
                                                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50"
                                            >
                                                <Camera size={17} />
                                                Change Profile Photo
                                            </button>

                                            <button
                                                type="button"
                                                onClick={openProfile}
                                                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50"
                                            >
                                                <Settings size={17} />
                                                Account Settings
                                            </button>

                                            <button
                                                type="button"
                                                onClick={openProfile}
                                                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50"
                                            >
                                                <Settings size={17} />
                                                Change Password
                                            </button>
                                        </div>

                                        {/* Logout */}
                                        <div className="border-t border-slate-100 pt-2">
                                            <button
                                                type="button"
                                                onClick={() => void handleLogout()}
                                                disabled={loggingOut}
                                                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                                            >
                                                <LogOut size={17} />
                                                {loggingOut ? 'Logging out...' : 'Logout'}
                                            </button>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                {/* Page content */}
                <main className="p-5 sm:p-8">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default ManagerLayout;
