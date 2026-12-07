
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    ClipboardList,
    Clock,
    CheckCircle2,
    CircleDashed,
    Search,
    RefreshCw,
    MessageCircle,
    ChevronDown,
    Workflow,
    AlertCircle,
    CalendarDays,
    UserRound,
    ArrowUpRight,
    X,
    Filter,
    Building2,
    LogOut,
    Settings,
    UserCircle,
    Camera,
    Send,
    ArrowLeft,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

import {
    getEmployeeTasks,
    updateEmployeeTaskStatus,
} from '../../services/employeeService';

interface Person {
    _id?: string;
    firstName?: string;
    lastName?: string;
    emailId?: string;
}

interface EmployeeManager extends Person {
    _id: string;
}

interface ChatMessage {
    _id: string;
    sender: Person | string;
    recipient: Person | string;
    content: string;
    isRead: boolean;
    createdAt: string;
}

interface EmployeeTask {
    _id: string;
    title: string;
    description?: string;
    assignedBy?: Person | string;
    priority: 'low' | 'medium' | 'high';
    status: 'pending' | 'in-progress' | 'completed';
    dueDate: string;
    createdAt?: string;
}

type TaskFilter = 'all' | 'pending' | 'in-progress' | 'completed';

const getPersonName = (person?: Person | string) => {
    if (!person) return 'Manager';

    if (typeof person === 'string') return 'Manager';

    return `${person.firstName || ''} ${person.lastName || ''}`.trim() || 'Manager';
};

const formatDate = (date: string) => {
    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return 'Invalid date';

    return parsed.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
};

const isOverdue = (task: EmployeeTask) => {
    return (
        task.status !== 'completed' &&
        new Date(task.dueDate).getTime() < Date.now()
    );
};

function EmployeeDashboard() {
    const { user, clearUser } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const initialRouteView = new URLSearchParams(location.search).get('view');
    const initialView: 'dashboard' | 'messages' =
        initialRouteView === 'messages' ? 'messages' : 'dashboard';
    const initialNav: 'dashboard' | 'tasks' | 'all-work' | 'messages' =
        initialRouteView === 'messages' ||
        initialRouteView === 'tasks' ||
        initialRouteView === 'all-work'
            ? initialRouteView
            : 'dashboard';
    const [loggingOut, setLoggingOut] = useState(false);

    const [tasks, setTasks] = useState<EmployeeTask[]>([]);
    const [loading, setLoading] = useState(true);
    const [updatingTask, setUpdatingTask] = useState<string | null>(null);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [activeFilter, setActiveFilter] = useState<TaskFilter>('all');
    const [profileOpen, setProfileOpen] = useState(false);
    const [activeView, setActiveView] = useState<'dashboard' | 'messages'>(initialView);
    const [activeNav, setActiveNav] = useState<'dashboard' | 'tasks' | 'all-work' | 'messages'>(
        initialNav
    );
    const [pendingScrollTarget, setPendingScrollTarget] = useState<'top' | 'my-tasks' | null>(null);

    const [assignedManager, setAssignedManager] = useState<EmployeeManager | null>(null);
    const [managerLoading, setManagerLoading] = useState(false);
    const [managerError, setManagerError] = useState('');
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
    const [chatLoading, setChatLoading] = useState(false);
    const [chatSending, setChatSending] = useState(false);
    const [chatError, setChatError] = useState('');
    const [messageDraft, setMessageDraft] = useState('');
    const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
    const [unreadManagerCount, setUnreadManagerCount] = useState(0);
    const initialMessageLoadStarted = useRef(false);

    useEffect(() => {
        const requested = new URLSearchParams(location.search).get('view');
        const validNav =
            requested === 'messages' ||
            requested === 'tasks' ||
            requested === 'all-work'
                ? requested
                : 'dashboard';

        setActiveNav(validNav);
        setActiveView(validNav === 'messages' ? 'messages' : 'dashboard');

        if (validNav === 'all-work') {
            setActiveFilter('all');
        }

        if (validNav === 'tasks' || validNav === 'all-work') {
            setPendingScrollTarget('my-tasks');
        } else if (validNav === 'dashboard') {
            setPendingScrollTarget('top');
        }
    }, [location.search]);

    const showDashboardView = (nav: 'dashboard' | 'tasks' | 'all-work') => {
        setActiveNav(nav);
        setActiveView('dashboard');
        navigate(
            {
                pathname: location.pathname,
                search: nav === 'dashboard' ? '' : `?view=${nav}`,
            },
            { replace: true }
        );
    };

    const openProfile = () => {
        setProfileOpen(false);
        navigate('/employee/profile');
    };

    const handleLogout = async () => {
        setLoggingOut(true);

        try {
            await api.post('/user/logout');
            clearUser();
            navigate('/login', { replace: true });
        } catch (logoutError) {
            console.error('Logout failed:', logoutError);
            setError('Unable to logout. Please try again.');
        } finally {
            setLoggingOut(false);
        }
    };

    const initials = `${user?.firstName?.charAt(0) || 'E'}${user?.lastName?.charAt(0) || ''}`.toUpperCase();

    const loadTasks = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await getEmployeeTasks();

            setTasks(
                Array.isArray(response.tasks)
                    ? response.tasks
                    : []
            );
        } catch {
            setError('Unable to load your tasks. Please try again.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadTasks();
    }, [loadTasks]);

    const loadUnreadMessagesCount = useCallback(async () => {
        try {
            const response = await api.get('/messages/conversations');
            const conversations = response.data?.data?.conversations;

            if (Array.isArray(conversations)) {
                const managerId = assignedManager?._id;
                const managerConversation = conversations.find((conversation: any) => {
                    const contactId =
                        conversation.otherUser?._id ||
                        conversation.user?._id ||
                        conversation.contact?._id ||
                        conversation.participant?._id ||
                        conversation.otherUserId ||
                        conversation.userId ||
                        '';

                    return String(contactId) === String(managerId || '');
                });

                const unreadForManager = Number(managerConversation?.unreadCount) || 0;
                const unreadTotal = conversations.reduce(
                    (total: number, conversation: { unreadCount?: number }) =>
                        total + (Number(conversation.unreadCount) || 0),
                    0
                );

                setUnreadManagerCount(unreadForManager);
                setUnreadMessagesCount(unreadTotal);
            }
        } catch (loadError) {
            console.error('Unable to refresh unread message count:', loadError);
        }
    }, [assignedManager?._id]);

    useEffect(() => {
        void loadUnreadMessagesCount();

        const intervalId = window.setInterval(() => {
            void loadUnreadMessagesCount();
        }, 10000);

        return () => window.clearInterval(intervalId);
    }, [loadUnreadMessagesCount]);

    useEffect(() => {
        if (activeView !== 'dashboard' || !pendingScrollTarget) return;

        const target = pendingScrollTarget;
        setPendingScrollTarget(null);

        requestAnimationFrame(() => {
            if (target === 'top') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
                document.getElementById('my-tasks')?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                });
            }
        });
    }, [activeView, pendingScrollTarget]);

    const handleStatusUpdate = async (
        taskId: string,
        status: EmployeeTask['status']
    ) => {
        setUpdatingTask(taskId);
        setError('');

        try {
            await updateEmployeeTaskStatus(taskId, status);
            await loadTasks();
        } catch {
            setError('Unable to update task status. Please try again.');
        } finally {
            setUpdatingTask(null);
        }
    };

    const getChatUserId = (person: Person | string | undefined): string => {
        if (!person) return '';
        return typeof person === 'string' ? person : person._id || '';
    };

    const loadAssignedManager = useCallback(async () => {
        setManagerLoading(true);
        setManagerError('');

        try {
            const response = await api.get('/employee/manager');
            const manager = response.data?.manager as EmployeeManager | undefined;

            if (!manager?._id) {
                throw new Error('Assigned manager information is missing.');
            }

            setAssignedManager(manager);
            return manager;
        } catch (loadError) {
            console.error('Unable to load assigned manager:', loadError);
            setManagerError('Unable to load your assigned manager. Please try again.');
            return null;
        } finally {
            setManagerLoading(false);
        }
    }, []);

    const loadEmployeeConversation = useCallback(async (
        managerId: string,
        showLoader = true
    ) => {
        if (showLoader) {
            setChatLoading(true);
        }
        setChatError('');

        try {
            const response = await api.get(`/messages/${managerId}`);
            const messages = response.data?.data?.messages;

            if (!Array.isArray(messages)) {
                throw new Error('Unexpected conversation response.');
            }

            const loadedMessages = messages as ChatMessage[];
            setChatMessages(loadedMessages);

            const unreadIncoming = loadedMessages.filter(
                (message) =>
                    getChatUserId(message.sender) === managerId && !message.isRead
            );

            await Promise.allSettled(
                unreadIncoming.map((message) =>
                    api.patch(`/messages/${message._id}/read`)
                )
            );

            if (unreadIncoming.length > 0) {
                const unreadIds = new Set(unreadIncoming.map((message) => message._id));
                setChatMessages((current) =>
                    current.map((message) =>
                        unreadIds.has(message._id) ? { ...message, isRead: true } : message
                    )
                );
            }

            await loadUnreadMessagesCount();
        } catch (loadError) {
            console.error('Unable to load employee conversation:', loadError);
            setChatError('Unable to load this conversation. Please try again.');
        } finally {
            if (showLoader) {
                setChatLoading(false);
            }
        }
    }, [loadUnreadMessagesCount]);

    const openMessages = async () => {
        setActiveView('messages');
        setActiveNav('messages');
        navigate(
            { pathname: location.pathname, search: '?view=messages' },
            { replace: true }
        );
        setChatError('');
        setChatMessages([]);

        const manager = assignedManager || await loadAssignedManager();
        if (manager?._id) {
            await loadEmployeeConversation(manager._id);
        }
    };

    useEffect(() => {
        if (initialView === 'messages' && !initialMessageLoadStarted.current) {
            initialMessageLoadStarted.current = true;
            void openMessages();
        }
    }, []);

    const handleEmployeeSendMessage = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!assignedManager?._id || !messageDraft.trim() || chatSending) return;

        const content = messageDraft.trim();
        setChatSending(true);
        setChatError('');

        try {
            await api.post(`/messages/send/${assignedManager._id}`, { content });
            setMessageDraft('');
            await loadEmployeeConversation(assignedManager._id, false);
            await loadUnreadMessagesCount();
        } catch (sendError) {
            console.error('Unable to send employee message:', sendError);
            setChatError('Unable to send your message. Please try again.');
        } finally {
            setChatSending(false);
        }
    };

    const pendingCount = tasks.filter(
        task => task.status === 'pending'
    ).length;

    const inProgressCount = tasks.filter(
        task => task.status === 'in-progress'
    ).length;

    const completedCount = tasks.filter(
        task => task.status === 'completed'
    ).length;

    const overdueCount = tasks.filter(isOverdue).length;

    const completionRate = tasks.length
        ? Math.round((completedCount / tasks.length) * 100)
        : 0;

    const filteredTasks = useMemo(() => {
        return tasks.filter(task => {
            const matchesStatus =
                activeFilter === 'all' || task.status === activeFilter;

            const matchesSearch =
                `${task.title} ${task.description || ''} ${getPersonName(task.assignedBy)}`
                    .toLowerCase()
                    .includes(search.toLowerCase());

            return matchesStatus && matchesSearch;
        });
    }, [tasks, activeFilter, search]);

    const statusStyles: Record<string, string> = {
        pending: 'bg-amber-50 text-amber-700',
        'in-progress': 'bg-blue-50 text-blue-700',
        completed: 'bg-emerald-50 text-emerald-700',
    };

    const priorityStyles: Record<string, string> = {
        low: 'bg-slate-100 text-slate-600',
        medium: 'bg-orange-50 text-orange-700',
        high: 'bg-rose-50 text-rose-700',
    };

    const statCards = [
        {
            title: 'My Tasks',
            value: tasks.length,
            subtitle: 'Total assigned tasks',
            icon: ClipboardList,
            color: 'bg-indigo-50 text-indigo-600',
        },
        {
            title: 'Pending',
            value: pendingCount,
            subtitle: 'Waiting to be started',
            icon: Clock,
            color: 'bg-amber-50 text-amber-600',
        },
        {
            title: 'In Progress',
            value: inProgressCount,
            subtitle: 'Currently working on',
            icon: CircleDashed,
            color: 'bg-blue-50 text-blue-600',
        },
        {
            title: 'Completed',
            value: completedCount,
            subtitle: 'Successfully finished',
            icon: CheckCircle2,
            color: 'bg-emerald-50 text-emerald-600',
        },
    ];

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800">

            {/* Sidebar */}
            <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-slate-950 text-white lg:flex">

                <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600">
                        <Workflow size={23} />
                    </div>

                    <div>
                        <h1 className="text-xl font-bold">FlowDesk</h1>
                        <p className="text-xs text-slate-400">Employee Workspace</p>
                    </div>
                </div>

                <div className="flex-1 px-4 py-8">
                    <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
                        Workspace
                    </p>

                    <div className="space-y-2">
                        <button
                            type="button"
                            onClick={() => {
                                showDashboardView('dashboard');
                                setPendingScrollTarget('top');
                            }}
                            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                                activeNav === 'dashboard'
                                    ? 'bg-indigo-600 font-semibold text-white'
                                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                            }`}
                        >
                            <LayoutDashboard size={19} />
                            Dashboard
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                showDashboardView('tasks');
                                setPendingScrollTarget('my-tasks');
                            }}
                            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                                activeNav === 'tasks'
                                    ? 'bg-indigo-600 font-semibold text-white'
                                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                            }`}
                        >
                            <ClipboardList size={19} />
                            My Tasks
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                showDashboardView('all-work');
                                setActiveFilter('all');
                                setPendingScrollTarget('my-tasks');
                            }}
                            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                                activeNav === 'all-work'
                                    ? 'bg-indigo-600 font-semibold text-white'
                                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                            }`}
                        >
                            <AlertCircle size={19} />
                            All Work
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setActiveNav('messages');
                                setActiveView('messages');
                                navigate(
                                    { pathname: location.pathname, search: '?view=messages' },
                                    { replace: true }
                                );
                                void openMessages();
                            }}
                            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                                activeNav === 'messages'
                                    ? 'bg-indigo-600 font-semibold text-white'
                                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                            }`}
                        >
                            <MessageCircle size={19} />
                            Messages
                        </button>
                    </div>
                </div>

                <div className="border-t border-white/10 p-5">
                    <div className="rounded-xl bg-white/5 p-4">
                        <p className="text-sm font-semibold">Need assistance?</p>
                        <p className="mt-1 text-xs leading-5 text-slate-400">
                            Contact your manager or organization administrator for support.
                        </p>
                    </div>

                    <p className="mt-5 text-center text-xs text-slate-500">
                        FlowDesk © 2026
                    </p>
                </div>
            </aside>

            {/* Main content */}
            <div className="min-h-screen lg:pl-64">

                {/* Header */}
                <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur-xl sm:px-8">

                    <div>
                        <h2 className="text-lg font-bold text-slate-900">
                            {activeView === 'messages' ? 'Messages' : 'Employee Dashboard'}
                        </h2>
                        <p className="hidden text-xs text-slate-500 sm:block">
                            {activeView === 'messages'
                                ? 'Chat with your assigned department manager'
                                : 'Manage your assigned work and track progress'}
                        </p>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-5">

                        <button
                            onClick={() => void loadTasks()}
                            disabled={loading}
                            title="Refresh tasks"
                            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100"
                        >
                            <RefreshCw
                                size={19}
                                className={loading ? 'animate-spin' : ''}
                            />
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setActiveNav('messages');
                                setActiveView('messages');
                                navigate(
                                    { pathname: location.pathname, search: '?view=messages' },
                                    { replace: true }
                                );
                                void openMessages();
                            }}
                            title={unreadMessagesCount > 0
                                ? `${unreadMessagesCount} unread message${unreadMessagesCount === 1 ? '' : 's'}`
                                : 'Open messages'}
                            aria-label={unreadMessagesCount > 0
                                ? `Messages, ${unreadMessagesCount} unread`
                                : 'Messages'}
                            className="relative rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                        >
                            <MessageCircle size={21} />
                            {unreadMessagesCount > 0 && (
                                <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
                                    {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
                                </span>
                            )}
                        </button>

                        <div className="relative">
                            <button
                                onClick={() => setProfileOpen(!profileOpen)}
                                className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-100"
                            >
                                {user?.profilePhoto ? (
                                    <img
                                        src={user.profilePhoto}
                                        alt="Profile"
                                        className="h-9 w-9 rounded-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                                        {user?.firstName?.charAt(0).toUpperCase() || 'E'}
                                    </div>
                                )}

                                <div className="hidden text-left sm:block">
                                    <p className="text-sm font-semibold text-slate-800">
                                        {user?.firstName || 'Employee'}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        Employee
                                    </p>
                                </div>

                                <ChevronDown size={16} className="text-slate-400" />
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
                                                        {user?.firstName || 'Employee'} {user?.lastName || ''}
                                                    </p>
                                                    <p className="truncate text-xs text-slate-500">
                                                        {user?.emailId}
                                                    </p>
                                                    <span className="mt-1 inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                                                        Employee
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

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

                <main className="mx-auto max-w-[1600px] space-y-7 p-5 sm:p-8">
                    {activeView === 'messages' ? (
                        <section className="grid min-h-[650px] grid-cols-1 gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
                            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                                <div className="border-b border-slate-100 p-5">
                                    <h3 className="font-bold text-slate-900">My Manager</h3>
                                    <p className="mt-1 text-sm text-slate-500">
                                        You can chat with your assigned department manager.
                                    </p>
                                </div>

                                <div className="p-3">
                                    {managerLoading ? (
                                        <p className="p-4 text-sm text-slate-500">Loading manager...</p>
                                    ) : managerError ? (
                                        <div className="p-4">
                                            <p className="text-sm text-rose-600">{managerError}</p>
                                            <button
                                                type="button"
                                                onClick={() => void openMessages()}
                                                className="mt-3 text-sm font-semibold text-indigo-600"
                                            >
                                                Try again
                                            </button>
                                        </div>
                                    ) : assignedManager ? (
                                        <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
                                                {assignedManager.firstName?.charAt(0).toUpperCase() || 'M'}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-semibold text-slate-900">
                                                    {assignedManager.firstName} {assignedManager.lastName || ''}
                                                </p>
                                                <p className="truncate text-xs text-slate-500">
                                                    {assignedManager.emailId}
                                                </p>
                                            </div>
                                            {unreadManagerCount > 0 && (
                                                <span
                                                    className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[11px] font-bold text-white shadow-sm"
                                                    title={`${unreadManagerCount} unread message${unreadManagerCount === 1 ? '' : 's'}`}
                                                >
                                                    {unreadManagerCount > 99 ? '99+' : unreadManagerCount}
                                                </span>
                                            )}
                                        </div>
                                    ) : (
                                        <p className="p-4 text-sm text-slate-500">
                                            No assigned manager is available.
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="flex min-h-[650px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                                {assignedManager ? (
                                    <>
                                        <div className="flex items-center gap-3 border-b border-slate-100 p-4 sm:p-5">
                                            <button
                                                type="button"
                                                onClick={() => showDashboardView('dashboard')}
                                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
                                                aria-label="Back to dashboard"
                                            >
                                                <ArrowLeft size={18} />
                                            </button>
                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
                                                {assignedManager.firstName?.charAt(0).toUpperCase() || 'M'}
                                            </div>
                                            <div className="min-w-0">
                                                <h3 className="truncate font-bold text-slate-900">
                                                    {assignedManager.firstName} {assignedManager.lastName || ''}
                                                </h3>
                                                <p className="truncate text-xs text-slate-500">
                                                    {assignedManager.emailId}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => void loadEmployeeConversation(assignedManager._id)}
                                                disabled={chatLoading}
                                                title="Refresh conversation"
                                                className="ml-auto rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                                            >
                                                <RefreshCw size={17} className={chatLoading ? 'animate-spin' : ''} />
                                            </button>
                                        </div>

                                        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4 sm:p-6">
                                            {chatLoading ? (
                                                <div className="flex min-h-48 items-center justify-center">
                                                    <span className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
                                                </div>
                                            ) : chatError && chatMessages.length === 0 ? (
                                                <div className="flex min-h-48 items-center justify-center text-center text-sm text-rose-600">
                                                    {chatError}
                                                </div>
                                            ) : chatMessages.length === 0 ? (
                                                <div className="flex min-h-48 flex-col items-center justify-center text-center">
                                                    <MessageCircle size={32} className="text-slate-300" />
                                                    <p className="mt-3 text-sm font-semibold text-slate-600">
                                                        No messages yet
                                                    </p>
                                                    <p className="mt-1 text-xs text-slate-400">
                                                        Send the first message to your manager.
                                                    </p>
                                                </div>
                                            ) : (
                                                chatMessages.map((message) => {
                                                    const isOutgoing =
                                                        getChatUserId(message.sender) !== assignedManager._id;

                                                    return (
                                                        <div
                                                            key={message._id}
                                                            className={`flex ${isOutgoing ? 'justify-end' : 'justify-start'}`}
                                                        >
                                                            <div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[75%] ${
                                                                isOutgoing
                                                                    ? 'rounded-br-md bg-indigo-600 text-white'
                                                                    : 'rounded-bl-md border border-slate-200 bg-white text-slate-800'
                                                            }`}>
                                                                <p className="whitespace-pre-wrap break-words text-sm">
                                                                    {message.content}
                                                                </p>
                                                                <p className={`mt-2 text-right text-[10px] ${
                                                                    isOutgoing ? 'text-indigo-100' : 'text-slate-400'
                                                                }`}>
                                                                    {message.createdAt
                                                                        ? new Date(message.createdAt).toLocaleString('en-IN', {
                                                                            day: '2-digit',
                                                                            month: 'short',
                                                                            hour: '2-digit',
                                                                            minute: '2-digit',
                                                                        })
                                                                        : ''}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    );
                                                })
                                            )}
                                            {chatError && chatMessages.length > 0 && (
                                                <p className="text-center text-xs text-rose-600">{chatError}</p>
                                            )}
                                        </div>

                                        <form
                                            onSubmit={handleEmployeeSendMessage}
                                            className="flex items-end gap-3 border-t border-slate-100 p-3 sm:p-4"
                                        >
                                            <textarea
                                                rows={1}
                                                maxLength={2000}
                                                value={messageDraft}
                                                onChange={(event) => setMessageDraft(event.target.value)}
                                                onKeyDown={(event) => {
                                                    if (event.key === 'Enter' && !event.shiftKey) {
                                                        event.preventDefault();
                                                        event.currentTarget.form?.requestSubmit();
                                                    }
                                                }}
                                                placeholder="Write a message..."
                                                className="max-h-28 min-h-11 flex-1 resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                                            />
                                            <button
                                                type="submit"
                                                disabled={chatSending || !messageDraft.trim()}
                                                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                <Send size={16} />
                                                <span className="hidden sm:inline">
                                                    {chatSending ? 'Sending...' : 'Send'}
                                                </span>
                                            </button>
                                        </form>
                                    </>
                                ) : (
                                    <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                                        <MessageCircle size={34} className="text-slate-300" />
                                        <h3 className="mt-4 font-bold text-slate-900">Your manager chat</h3>
                                        <p className="mt-2 text-sm text-slate-500">
                                            {managerLoading
                                                ? 'Loading your assigned manager...'
                                                : 'Your assigned manager will appear here when available.'}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </section>
                    ) : (
                    <>
                    {/* Welcome */}
                    <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                            <p className="text-sm font-semibold text-indigo-600">
                                YOUR WORKSPACE
                            </p>

                            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                                Welcome back, {user?.firstName || 'Employee'}!
                            </h1>

                            <p className="mt-2 text-sm text-slate-500">
                                Here's an overview of your work and tasks.
                            </p>
                        </div>

                        <button
                            onClick={() => {
                                setActiveFilter('all');
                                document.getElementById('my-tasks')?.scrollIntoView({
                                    behavior: 'smooth',
                                });
                            }}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700"
                        >
                            <ClipboardList size={18} />
                            View my tasks
                        </button>
                    </section>

                    {/* Organization banner */}
                    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-indigo-950 to-indigo-800 p-6 text-white shadow-xl sm:p-7">
                        <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                            <div>
                                <div className="flex items-center gap-2 text-sm text-indigo-200">
                                    <Building2 size={16} />
                                    FLOWDESK WORKSPACE
                                </div>

                                <h2 className="mt-3 text-2xl font-bold">
                                    Your work. Your progress.
                                </h2>

                                <p className="mt-2 max-w-lg text-sm text-indigo-200">
                                    Stay organized, complete your assignments and keep your team updated.
                                </p>
                            </div>

                            <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15">
                                    <CheckCircle2 size={21} />
                                </div>

                                <div>
                                    <p className="text-2xl font-bold">
                                        {completionRate}%
                                    </p>
                                    <p className="text-xs text-indigo-200">
                                        Completion rate
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="absolute -right-12 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />
                        <div className="absolute -bottom-32 right-40 h-64 w-64 rounded-full border-[35px] border-white/5" />
                    </section>

                    {/* Error */}
                    {error && (
                        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                            {error}
                            <button onClick={() => setError('')}>
                                <X size={17} />
                            </button>
                        </div>
                    )}

                    {/* Loading */}
                    {loading ? (
                        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white">
                            <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
                            <p className="mt-4 text-sm text-slate-500">
                                Loading your tasks...
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Statistics */}
                            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                {statCards.map(card => {
                                    const Icon = card.icon;

                                    return (
                                        <div
                                            key={card.title}
                                            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.color}`}>
                                                    <Icon size={21} />
                                                </div>
                                                <ArrowUpRight
                                                    size={18}
                                                    className="text-slate-300"
                                                />
                                            </div>

                                            <p className="mt-5 text-sm font-medium text-slate-500">
                                                {card.title}
                                            </p>

                                            <h3 className="mt-1 text-3xl font-bold text-slate-900">
                                                {card.value}
                                            </h3>

                                            <p className="mt-2 text-xs text-slate-400">
                                                {card.subtitle}
                                            </p>
                                        </div>
                                    );
                                })}
                            </section>

                            {/* Progress and overdue */}
                            <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">

                                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="font-bold text-slate-900">
                                                My progress
                                            </h3>
                                            <p className="mt-1 text-sm text-slate-500">
                                                Track your task completion
                                            </p>
                                        </div>

                                        <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                                            <LayoutDashboard size={19} />
                                        </div>
                                    </div>

                                    <div className="mt-7">
                                        <div className="mb-3 flex justify-between">
                                            <span className="text-sm font-medium text-slate-600">
                                                Overall completion
                                            </span>
                                            <span className="text-sm font-bold text-indigo-600">
                                                {completionRate}%
                                            </span>
                                        </div>

                                        <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                                                style={{ width: `${completionRate}%` }}
                                            />
                                        </div>
                                    </div>

                                    <div className="mt-7 grid grid-cols-3 gap-3">
                                        <div className="rounded-xl bg-amber-50 p-4">
                                            <Clock className="text-amber-600" size={19} />
                                            <p className="mt-3 text-2xl font-bold text-slate-900">
                                                {pendingCount}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                Pending
                                            </p>
                                        </div>

                                        <div className="rounded-xl bg-blue-50 p-4">
                                            <CircleDashed className="text-blue-600" size={19} />
                                            <p className="mt-3 text-2xl font-bold text-slate-900">
                                                {inProgressCount}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                In Progress
                                            </p>
                                        </div>

                                        <div className="rounded-xl bg-emerald-50 p-4">
                                            <CheckCircle2 className="text-emerald-600" size={19} />
                                            <p className="mt-3 text-2xl font-bold text-slate-900">
                                                {completedCount}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                Completed
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                                    <div className="flex items-center gap-2">
                                        <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
                                            <AlertCircle size={19} />
                                        </div>
                                        <h3 className="font-bold text-slate-900">
                                            Deadline overview
                                        </h3>
                                    </div>

                                    <div className="mt-7">
                                        <p className="text-sm text-slate-500">
                                            Overdue tasks
                                        </p>
                                        <p className="mt-2 text-4xl font-bold text-rose-600">
                                            {overdueCount}
                                        </p>
                                        <p className="mt-2 text-xs text-slate-400">
                                            Uncompleted tasks past their deadlines
                                        </p>
                                    </div>

                                    <div className="mt-7 border-t border-slate-100 pt-5">
                                        <div className="flex items-center gap-2 text-sm text-slate-500">
                                            <CalendarDays size={17} />
                                            Keep track of your deadlines
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => {
                                            setActiveFilter('all');
                                            document.getElementById('my-tasks')?.scrollIntoView({
                                                behavior: 'smooth',
                                            });
                                        }}
                                        className="mt-5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                                    >
                                        Review my tasks
                                    </button>
                                </div>
                            </section>

                            {/* Tasks */}
                            <section
                                id="my-tasks"
                                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                            >
                                <div className="border-b border-slate-100 p-5 sm:p-6">
                                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                                        <div>
                                            <h3 className="text-lg font-bold text-slate-900">
                                                My Tasks
                                            </h3>
                                            <p className="mt-1 text-sm text-slate-500">
                                                View your assignments and update their progress.
                                            </p>
                                        </div>

                                        <div className="flex flex-col gap-3 sm:flex-row">
                                            <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5">
                                                <Search size={17} className="text-slate-400" />
                                                <input
                                                    value={search}
                                                    onChange={event => setSearch(event.target.value)}
                                                    placeholder="Search tasks..."
                                                    className="w-full bg-transparent text-sm outline-none sm:w-48"
                                                />
                                            </div>

                                            <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5">
                                                <Filter size={16} className="text-slate-400" />
                                                <select
                                                    value={activeFilter}
                                                    onChange={event =>
                                                        setActiveFilter(event.target.value as TaskFilter)
                                                    }
                                                    className="bg-transparent text-sm outline-none"
                                                >
                                                    <option value="all">All tasks</option>
                                                    <option value="pending">Pending</option>
                                                    <option value="in-progress">In Progress</option>
                                                    <option value="completed">Completed</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="divide-y divide-slate-100">
                                    {filteredTasks.map(task => (
                                        <div
                                            key={task._id}
                                            className="p-5 transition hover:bg-slate-50/70 sm:p-6"
                                        >
                                            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h4 className="font-semibold text-slate-900">
                                                            {task.title}
                                                        </h4>

                                                        {isOverdue(task) && (
                                                            <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
                                                                Overdue
                                                            </span>
                                                        )}
                                                    </div>

                                                    <p className="mt-2 text-sm leading-6 text-slate-500">
                                                        {task.description || 'No description provided.'}
                                                    </p>

                                                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <UserRound size={14} />
                                                            {getPersonName(task.assignedBy)}
                                                        </span>

                                                        <span className="inline-flex items-center gap-1.5">
                                                            <CalendarDays size={14} />
                                                            Due: {formatDate(task.dueDate)}
                                                        </span>

                                                        <span className={`rounded-full px-2.5 py-1 font-semibold capitalize ${priorityStyles[task.priority] || priorityStyles.low}`}>
                                                            {task.priority} priority
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                                    <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[task.status] || statusStyles.pending}`}>
                                                        {task.status === 'in-progress'
                                                            ? 'In Progress'
                                                            : task.status.charAt(0).toUpperCase() + task.status.slice(1)}
                                                    </span>

                                                    <select
                                                        value={task.status}
                                                        disabled={updatingTask === task._id}
                                                        onChange={event =>
                                                            void handleStatusUpdate(
                                                                task._id,
                                                                event.target.value as EmployeeTask['status']
                                                            )
                                                        }
                                                        className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-indigo-500 disabled:opacity-50"
                                                    >
                                                        <option value="pending">Pending</option>
                                                        <option value="in-progress">In Progress</option>
                                                        <option value="completed">Completed</option>
                                                    </select>
                                                </div>
                                            </div>

                                            {updatingTask === task._id && (
                                                <p className="mt-3 text-xs font-medium text-indigo-600">
                                                    Updating task status...
                                                </p>
                                            )}
                                        </div>
                                    ))}

                                    {filteredTasks.length === 0 && (
                                        <div className="px-6 py-16 text-center">
                                            <ClipboardList
                                                size={38}
                                                className="mx-auto text-slate-300"
                                            />
                                            <h4 className="mt-4 font-semibold text-slate-700">
                                                No tasks found
                                            </h4>
                                            <p className="mt-2 text-sm text-slate-400">
                                                {tasks.length === 0
                                                    ? 'Your manager has not assigned any tasks yet.'
                                                    : 'Try changing your search or filter.'}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </section>
                        </>
                    )}
                    </>
                    )}
                </main>
            </div>
        </div>
    );
}

export default EmployeeDashboard;
