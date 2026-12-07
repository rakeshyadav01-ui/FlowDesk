
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    
    Users,
    ClipboardList,
    AlertCircle,
    Plus,
    Search,
    Clock,
    CheckCircle2,
    CircleDashed,
    TrendingUp,
    
    Pencil,
    Trash2,
    X,
    RefreshCw,
    Building2,
    UserRound,
    ArrowUpRight,
    
    AlertTriangle,
    MessageCircle,
    Send,
    ArrowLeft,
} from 'lucide-react';

import api from '../../services/api';
import ManagerLayout from '../../components/layout/ManagerLayout';

import {
    getManagerDashboard,
    getTeamMembers,
    getManagerTasks,
    createTask,
    updateTask,
    deleteTask,
    getManagerOverdueTasks,
    getOrganizationManagers,
} from '../../services/managerService';

// Types
interface Employee {
    _id: string;
    firstName: string;
    lastName?: string;
    emailId: string;
    isActive: boolean;
    profilePhoto?: string | null;
}

interface ManagerContact {
    _id: string;
    firstName: string;
    lastName?: string;
    emailId: string;
    department?: {
        _id?: string;
        name?: string;
    } | null;
}

type ChatContact = ManagerContact | Employee;

interface ChatMessage {
    _id: string;
    sender: Person | string;
    recipient: Person | string;
    content: string;
    isRead: boolean;
    createdAt: string;
    readAt?: string | null;
}

interface Person {
    _id?: string;
    firstName?: string;
    lastName?: string;
    emailId?: string;
}

interface Task {
    _id: string;
    title: string;
    description?: string;
    assignedTo: Person | string;
    assignedBy?: Person | string;
    priority: 'low' | 'medium' | 'high';
    status: 'pending' | 'in-progress' | 'completed';
    dueDate: string;
    createdAt?: string;
}


interface DashboardStats {
    organization: string;
    department: string;
    totalEmployees: number;
    activeEmployees: number;
    inactiveEmployees: number;
}

type PageName =
    | 'Dashboard'
    | 'Team Members'
    | 'Tasks'
    | 'Overdue Tasks'
    | 'Messages';

interface TaskForm {
    title: string;
    description: string;
    assignedTo: string;
    priority: 'low' | 'medium' | 'high';
    dueDate: string;
}

const emptyForm: TaskForm = {
    title: '',
    description: '',
    assignedTo: '',
    priority: 'medium',
    dueDate: '',
};

// Helpers
const getObject = (value: unknown): Record<string, unknown> => {
    if (typeof value === 'object' && value !== null) {
        return value as Record<string, unknown>;
    }
    return {};
};

const getArray = (
    value: unknown,
    keys: string[] = []
): unknown[] => {
    if (Array.isArray(value)) return value;

    const object = getObject(value);

    for (const key of keys) {
        if (Array.isArray(object[key])) {
            return object[key] as unknown[];
        }
    }

    return [];
};

const getText = (value: unknown, fallback = ''): string => {
    return typeof value === 'string' ? value : fallback;
};

const getPersonName = (person: Person | string | undefined): string => {
    if (!person) return 'Unknown';

    if (typeof person === 'string') return 'Employee';

    return `${person.firstName || ''} ${person.lastName || ''}`.trim() || 'Unknown';
};

const getPersonEmail = (person: Person | string | undefined): string => {
    if (!person || typeof person === 'string') return '';
    return person.emailId || '';
};

const formatDate = (date: string) => {
    if (!date) return 'No date';

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return 'Invalid date';

    return parsed.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
};

const getDateTimeValue = (date: string) => {
    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return '';

    const offset = parsed.getTimezoneOffset() * 60000;
    return new Date(parsed.getTime() - offset).toISOString().slice(0, 16);
};

const isOverdue = (task: Task) => {
    return (
        task.status !== 'completed' &&
        new Date(task.dueDate).getTime() < Date.now()
    );
};

// Main component
function ManagerDashboard() {
    const [activePage, setActivePage] = useState<PageName>('Dashboard');

    const [stats, setStats] = useState<DashboardStats>({
        organization: 'Your Organization',
        department: 'Your Department',
        totalEmployees: 0,
        activeEmployees: 0,
        inactiveEmployees: 0,
    });

    const [employees, setEmployees] = useState<Employee[]>([]);
    const [managers, setManagers] = useState<ManagerContact[]>([]);
    const [managerLoading, setManagerLoading] = useState(false);
    const [managerError, setManagerError] = useState('');
    const [selectedChat, setSelectedChat] = useState<ChatContact | null>(null);
    const [chatType, setChatType] = useState<'manager' | 'employee'>('manager');
    const [contactSearch, setContactSearch] = useState('');
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
    const [chatLoading, setChatLoading] = useState(false);
    const [chatSending, setChatSending] = useState(false);
    const [chatError, setChatError] = useState('');
    const [messageDraft, setMessageDraft] = useState('');
    const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
    const [unreadByContact, setUnreadByContact] = useState<Record<string, number>>({});
    const [tasks, setTasks] = useState<Task[]>([]);
    const [overdueTasks, setOverdueTasks] = useState<Task[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [form, setForm] = useState<TaskForm>(emptyForm);
    const [saving, setSaving] = useState(false);

    const loadData = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const results = await Promise.allSettled([
                getManagerDashboard(),
                getTeamMembers(),
                getManagerTasks(),
                getManagerOverdueTasks(),
            ]);

            const [dashboardResult, employeeResult, taskResult, overdueResult] = results;

            if (dashboardResult.status === 'fulfilled') {
                const data = getObject(dashboardResult.value);

                setStats({
                    organization: getText(data.organization, 'Your Organization'),
                    department: getText(data.department, 'Your Department'),
                    totalEmployees: Number(data.totalEmployees || 0),
                    activeEmployees: Number(data.activeEmployees || 0),
                    inactiveEmployees: Number(data.inactiveEmployees || 0),
                });
            }

            if (employeeResult.status === 'fulfilled') {
                const data = employeeResult.value;

                const employeeList = getArray(data, ['employees']).map(
                    (item) => getObject(item) as unknown as Employee
                );

                setEmployees(employeeList);
                
            }

            if (taskResult.status === 'fulfilled') {
                const taskList = getArray(taskResult.value, ['tasks']).map(
                    (item) => getObject(item) as unknown as Task
                );

                setTasks(taskList);
            }

            if (overdueResult.status === 'fulfilled') {
                const overdueList = getArray(
                    overdueResult.value,
                    ['overdueTasks', 'tasks']
                ).map((item) => getObject(item) as unknown as Task);

                setOverdueTasks(overdueList);
            }

            const allFailed = results.every(
                (result) => result.status === 'rejected'
            );

            if (allFailed) {
                setError('Unable to load dashboard data. Please try again.');
            }
        } catch {
            setError('Something went wrong while loading dashboard data.');
        } finally {
            setLoading(false);
        }
    }, []);

    const loadOrganizationManagers = useCallback(async () => {
        setManagerLoading(true);
        setManagerError('');

        try {
            const response = await getOrganizationManagers();

            const managerList = getArray(response, ['managers']).map(
                (item) => getObject(item) as unknown as ManagerContact
            );

            setManagers(managerList);
        } catch {
            setManagerError('Unable to load managers. Please try again.');
        } finally {
            setManagerLoading(false);
        }
    }, []);

    const loadUnreadMessagesCount = useCallback(async () => {
        try {
            const response = await api.get('/messages/conversations');
            const conversations = response.data?.data?.conversations;

            if (Array.isArray(conversations)) {
                const unreadMap: Record<string, number> = {};

                conversations.forEach((conversation: any) => {
                    const contactId =
                        conversation.otherUser?._id ||
                        conversation.user?._id ||
                        conversation.contact?._id ||
                        conversation.participant?._id ||
                        conversation.otherUserId ||
                        conversation.userId ||
                        '';

                    const count = Number(conversation.unreadCount) || 0;

                    if (contactId && count > 0) {
                        unreadMap[String(contactId)] = count;
                    }
                });

                setUnreadByContact(unreadMap);
                setUnreadMessagesCount(
                    Object.values(unreadMap).reduce((total, count) => total + count, 0)
                );
            }
        } catch (error) {
            // Keep the dashboard usable if the unread-count request temporarily fails.
            console.error('Unable to refresh unread message count:', error);
        }
    }, []);

    const getUserId = (person: Person | string | undefined): string => {
        if (!person) return '';
        return typeof person === 'string' ? person : person._id || '';
    };

    const loadConversation = useCallback(async (contact: ChatContact) => {
        setSelectedChat(contact);
        setChatLoading(true);
        setChatError('');
        setChatMessages([]);

        try {
            const response = await api.get(`/messages/${contact._id}`);
            const responseData = getObject(response.data);

            // Backend returns the conversation inside response.data.data.
            const conversationData = getObject(responseData.data);
            const messages = getArray(conversationData, ['messages']).map(
                (item) => getObject(item) as unknown as ChatMessage
            );

            setChatMessages(messages);

            // Mark incoming messages as read. The backend verifies that the
            // logged-in user is the recipient before allowing this update.
            const unreadIncoming = messages.filter(
                (message) =>
                    getUserId(message.sender) === contact._id &&
                    !message.isRead
            );

            await Promise.allSettled(
                unreadIncoming.map((message) =>
                    api.patch(`/messages/${message._id}/read`)
                )
            );

            if (unreadIncoming.length > 0) {
                setChatMessages((current) =>
                    current.map((message) =>
                        unreadIncoming.some((unread) => unread._id === message._id)
                            ? { ...message, isRead: true }
                            : message
                    )
                );
            }

            await loadUnreadMessagesCount();
        } catch {
            setChatError('Unable to load this conversation. Please try again.');
        } finally {
            setChatLoading(false);
        }
    }, [loadUnreadMessagesCount]);

    const handleSendMessage = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!selectedChat || !messageDraft.trim() || chatSending) return;

        const content = messageDraft.trim();
        setChatSending(true);
        setChatError('');

        try {
            await api.post(`/messages/send/${selectedChat._id}`, { content });
            setMessageDraft('');
            await loadConversation(selectedChat);
            await loadUnreadMessagesCount();
        } catch {
            setChatError('Unable to send your message. Please try again.');
        } finally {
            setChatSending(false);
        }
    };


    useEffect(() => {
        void loadData();
    }, [loadData]);

    useEffect(() => {
        void loadUnreadMessagesCount();

        const intervalId = window.setInterval(() => {
            void loadUnreadMessagesCount();
        }, 10000);

        return () => window.clearInterval(intervalId);
    }, [loadUnreadMessagesCount]);


    useEffect(() => {
        if (activePage === 'Messages') {
            void loadOrganizationManagers();
        }
    }, [activePage, loadOrganizationManagers]);

    const handleNavigate = (page: string) => {
        if (
            [
                'Dashboard',
                'Team Members',
                'Tasks',
                'Overdue Tasks',
                'Messages'
            ].includes(page)
        ) {
            setActivePage(page as PageName);
            setSearch('');
        }
    };

    const openCreateModal = () => {
        setEditingTask(null);
        setForm(emptyForm);
        setModalOpen(true);
    };

    const openEditModal = (task: Task) => {
        setEditingTask(task);

        setForm({
            title: task.title,
            description: task.description || '',
            assignedTo:
                typeof task.assignedTo === 'string'
                    ? task.assignedTo
                    : task.assignedTo?._id || '',
            priority: task.priority,
            dueDate: getDateTimeValue(task.dueDate),
        });

        setModalOpen(true);
    };

    const handleSaveTask = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!form.title.trim() || !form.assignedTo || !form.dueDate) {
            return;
        }

        const dueDate = new Date(form.dueDate);

        if (Number.isNaN(dueDate.getTime()) || dueDate <= new Date()) {
            setError('Please select a future due date.');
            return;
        }

        const taskData = {
            title: form.title.trim(),
            description: form.description.trim(),
            assignedTo: form.assignedTo,
            priority: form.priority,
            dueDate: dueDate.toISOString(),
        };

        setSaving(true);
        setError('');

        try {
            if (editingTask) {
                await updateTask(editingTask._id, taskData);
            } else {
                await createTask(taskData);
            }

            setModalOpen(false);
            setForm(emptyForm);
            setEditingTask(null);

            await loadData();
        } catch {
            setError('Unable to save task. Please check the details and try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteTask = async (taskId: string) => {
        const confirmed = window.confirm(
            'Are you sure you want to delete this task? This action cannot be undone.'
        );

        if (!confirmed) return;

        try {
            await deleteTask(taskId);
            await loadData();
        } catch {
            setError('Unable to delete task. Please try again.');
        }
    };


    const filteredEmployees = useMemo(() => {
        return employees.filter((employee) => {
            const name = `${employee.firstName} ${employee.lastName || ''}`;
            return `${name} ${employee.emailId}`
                .toLowerCase()
                .includes(search.toLowerCase());
        });
    }, [employees, search]);

    const filteredTasks = useMemo(() => {
        return tasks.filter((task) => {
            const assignedName = getPersonName(task.assignedTo);

            return `${task.title} ${assignedName}`
                .toLowerCase()
                .includes(search.toLowerCase());
        });
    }, [tasks, search]);

    const pendingTasks = tasks.filter((task) => task.status === 'pending').length;
    const inProgressTasks = tasks.filter(
        (task) => task.status === 'in-progress'
    ).length;
    const completedTasks = tasks.filter(
        (task) => task.status === 'completed'
    ).length;

    const completionRate = tasks.length
        ? Math.round((completedTasks / tasks.length) * 100)
        : 0;

    const statCards = [
        {
            title: 'Department Employees',
            value: stats.totalEmployees,
            subtitle: 'People in your department',
            icon: Users,
            color: 'bg-blue-50 text-blue-600',
        },
        {
            title: 'Active Employees',
            value: stats.activeEmployees,
            subtitle: 'Currently active accounts',
            icon: UserRound,
            color: 'bg-emerald-50 text-emerald-600',
        },
        {
            title: 'Total Tasks',
            value: tasks.length,
            subtitle: 'Tasks in your department',
            icon: ClipboardList,
            color: 'bg-violet-50 text-violet-600',
        },
        {
            title: 'Overdue Tasks',
            value: overdueTasks.length,
            subtitle: 'Require your attention',
            icon: AlertCircle,
            color: 'bg-rose-50 text-rose-600',
        },
    ];

    const renderStatus = (status: string) => {
        const styles: Record<string, string> = {
            pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
            'in-progress': 'bg-blue-50 text-blue-700 ring-blue-600/20',
            completed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
        };

        const labels: Record<string, string> = {
            pending: 'Pending',
            'in-progress': 'In Progress',
            completed: 'Completed',
        };

        return (
            <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                    styles[status] || 'bg-slate-100 text-slate-600'
                }`}
            >
                {labels[status] || status}
            </span>
        );
    };

    const renderPriority = (priority: string) => {
        const styles: Record<string, string> = {
            low: 'text-slate-500',
            medium: 'text-amber-600',
            high: 'text-rose-600',
        };

        return (
            <span
                className={`text-xs font-semibold capitalize ${
                    styles[priority] || 'text-slate-500'
                }`}
            >
                {priority}
            </span>
        );
    };

    const renderTaskTable = (list: Task[], showActions = true) => (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
                <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-400">
                        <th className="px-5 py-4 font-semibold">Task</th>
                        <th className="px-5 py-4 font-semibold">Assigned to</th>
                        <th className="px-5 py-4 font-semibold">Priority</th>
                        <th className="px-5 py-4 font-semibold">Status</th>
                        <th className="px-5 py-4 font-semibold">Due date</th>
                        {showActions && (
                            <th className="px-5 py-4 text-right font-semibold">
                                Actions
                            </th>
                        )}
                    </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                    {list.map((task) => (
                        <tr
                            key={task._id}
                            className="transition hover:bg-slate-50/80"
                        >
                            <td className="px-5 py-4">
                                <p className="max-w-64 truncate text-sm font-semibold text-slate-800">
                                    {task.title}
                                </p>
                                <p className="mt-1 max-w-64 truncate text-xs text-slate-400">
                                    {task.description || 'No description'}
                                </p>
                            </td>

                            <td className="px-5 py-4">
                                <p className="text-sm font-medium text-slate-700">
                                    {getPersonName(task.assignedTo)}
                                </p>
                                <p className="mt-1 text-xs text-slate-400">
                                    {getPersonEmail(task.assignedTo)}
                                </p>
                            </td>

                            <td className="px-5 py-4">
                                {renderPriority(task.priority)}
                            </td>

                            <td className="px-5 py-4">
                                {renderStatus(task.status)}
                            </td>

                            <td className="px-5 py-4">
                                <span
                                    className={`text-sm ${
                                        isOverdue(task)
                                            ? 'font-semibold text-rose-600'
                                            : 'text-slate-600'
                                    }`}
                                >
                                    {formatDate(task.dueDate)}
                                </span>
                            </td>

                            {showActions && (
                                <td className="px-5 py-4">
                                    <div className="flex justify-end gap-2">
                                        <button
                                            onClick={() => openEditModal(task)}
                                            title="Edit task"
                                            className="rounded-lg p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                                        >
                                            <Pencil size={16} />
                                        </button>

                                        <button
                                            onClick={() => void handleDeleteTask(task._id)}
                                            title="Delete task"
                                            className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </td>
                            )}
                        </tr>
                    ))}

                    {list.length === 0 && (
                        <tr>
                            <td
                                colSpan={showActions ? 6 : 5}
                                className="px-5 py-12 text-center"
                            >
                                <ClipboardList
                                    size={30}
                                    className="mx-auto text-slate-300"
                                />
                                <p className="mt-3 text-sm font-medium text-slate-600">
                                    No tasks found
                                </p>
                                <p className="mt-1 text-xs text-slate-400">
                                    Tasks will appear here when available.
                                </p>
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );

    const renderDashboard = () => (
        <div className="space-y-7">

            {/* Welcome section */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p className="text-sm font-medium text-indigo-600">
                        MANAGER WORKSPACE
                    </p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                        Good to see you!
                    </h1>
                    <p className="mt-2 text-sm text-slate-500">
                        Here's what's happening with your team today.
                    </p>
                </div>

                <button
                    onClick={openCreateModal}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700"
                >
                    <Plus size={18} />
                    Create new task
                </button>
            </div>

            {/* Organization banner */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-indigo-950 to-indigo-800 p-6 text-white shadow-xl shadow-indigo-950/10 sm:p-7">
                <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex items-center gap-2 text-sm text-indigo-200">
                            <Building2 size={16} />
                            YOUR ORGANIZATION · YOUR DEPARTMENT
                        </div>
                        <h2 className="mt-3 text-2xl font-bold">
                            {stats.organization}
                        </h2>
                        <p className="mt-2 text-sm text-indigo-200">
                            Department: {stats.department}
                        </p>
                        <p className="mt-1 text-sm text-indigo-200">
                            Manage your department team, assign work and track progress.
                        </p>
                    </div>

                    <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15">
                            <Users size={21} />
                        </div>
                        <div>
                            <p className="text-2xl font-bold">
                                {stats.totalEmployees}
                            </p>
                            <p className="text-xs text-indigo-200">
                                Department employees
                            </p>
                        </div>
                    </div>
                </div>

                <div className="absolute -right-12 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />
                <div className="absolute -bottom-32 right-40 h-64 w-64 rounded-full border-[35px] border-white/5" />
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {statCards.map((card) => {
                    const Icon = card.icon;

                    return (
                        <div
                            key={card.title}
                            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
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

                            <h3 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                                {card.value}
                            </h3>

                            <p className="mt-2 text-xs text-slate-400">
                                {card.subtitle}
                            </p>
                        </div>
                    );
                })}
            </div>

            {/* Task analytics */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="font-bold text-slate-900">
                                Task overview
                            </h3>
                            <p className="mt-1 text-sm text-slate-500">
                                Current task distribution
                            </p>
                        </div>
                        <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                            <TrendingUp size={19} />
                        </div>
                    </div>

                    <div className="mt-7 grid grid-cols-3 gap-3">
                        <div className="rounded-xl bg-amber-50 p-4">
                            <Clock size={19} className="text-amber-600" />
                            <p className="mt-3 text-2xl font-bold text-slate-900">
                                {pendingTasks}
                            </p>
                            <p className="mt-1 text-xs font-medium text-slate-500">
                                Pending
                            </p>
                        </div>

                        <div className="rounded-xl bg-blue-50 p-4">
                            <CircleDashed size={19} className="text-blue-600" />
                            <p className="mt-3 text-2xl font-bold text-slate-900">
                                {inProgressTasks}
                            </p>
                            <p className="mt-1 text-xs font-medium text-slate-500">
                                In progress
                            </p>
                        </div>

                        <div className="rounded-xl bg-emerald-50 p-4">
                            <CheckCircle2 size={19} className="text-emerald-600" />
                            <p className="mt-3 text-2xl font-bold text-slate-900">
                                {completedTasks}
                            </p>
                            <p className="mt-1 text-xs font-medium text-slate-500">
                                Completed
                            </p>
                        </div>
                    </div>

                    <div className="mt-7">
                        <div className="mb-3 flex items-center justify-between">
                            <p className="text-sm font-semibold text-slate-700">
                                Overall completion
                            </p>
                            <p className="text-sm font-bold text-indigo-600">
                                {completionRate}%
                            </p>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                            <div
                                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                                style={{ width: `${completionRate}%` }}
                            />
                        </div>

                        <p className="mt-2 text-xs text-slate-400">
                            Based on {tasks.length} tasks currently loaded
                        </p>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-2">
                        <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                            <Users size={19} />
                        </div>
                        <h3 className="font-bold text-slate-900">
                            Team status
                        </h3>
                    </div>

                    <div className="mt-7 space-y-6">
                        <div>
                            <div className="mb-2 flex justify-between text-sm">
                                <span className="text-slate-500">Active</span>
                                <span className="font-semibold text-slate-800">
                                    {stats.activeEmployees}
                                </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100">
                                <div
                                    className="h-2 rounded-full bg-emerald-500"
                                    style={{
                                        width: `${
                                            stats.totalEmployees
                                                ? (stats.activeEmployees / stats.totalEmployees) * 100
                                                : 0
                                        }%`,
                                    }}
                                />
                            </div>
                        </div>

                        <div>
                            <div className="mb-2 flex justify-between text-sm">
                                <span className="text-slate-500">Inactive</span>
                                <span className="font-semibold text-slate-800">
                                    {stats.inactiveEmployees}
                                </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100">
                                <div
                                    className="h-2 rounded-full bg-slate-400"
                                    style={{
                                        width: `${
                                            stats.totalEmployees
                                                ? (stats.inactiveEmployees / stats.totalEmployees) * 100
                                                : 0
                                        }%`,
                                    }}
                                />
                            </div>
                        </div>

                        <div className="border-t border-slate-100 pt-5">
                            <p className="text-sm text-slate-500">
                                Employee accounts
                            </p>
                            <p className="mt-1 text-2xl font-bold text-slate-900">
                                {stats.totalEmployees}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent tasks */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6">
                    <div>
                        <h3 className="font-bold text-slate-900">
                            Recent tasks
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                            Latest tasks from your department
                        </p>
                    </div>

                    <button
                        onClick={() => handleNavigate('Tasks')}
                        className="text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                        View all
                    </button>
                </div>

                {renderTaskTable(tasks.slice(0, 5), false)}
            </div>
        </div>
    );

    const renderTeamMembers = () => (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        My Department Team
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        View employees assigned to your department.
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600">
                    {employees.length} employees loaded
                </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h3 className="font-bold text-slate-900">
                            Department employee directory
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                            Employees assigned to your department
                        </p>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5">
                        <Search size={17} className="text-slate-400" />
                        <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search employees..."
                            className="w-full bg-transparent text-sm outline-none sm:w-56"
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] text-left">
                        <thead>
                            <tr className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-400">
                                <th className="px-6 py-4 font-semibold">Employee</th>
                                <th className="px-6 py-4 font-semibold">Email</th>
                                <th className="px-6 py-4 font-semibold">Status</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {filteredEmployees.map((employee) => (
                                <tr
                                    key={employee._id}
                                    className="transition hover:bg-slate-50"
                                >
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            {employee.profilePhoto ? (
                                                <img
                                                    src={employee.profilePhoto}
                                                    alt=""
                                                    className="h-10 w-10 rounded-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 font-bold text-indigo-600">
                                                    {employee.firstName?.charAt(0).toUpperCase()}
                                                </div>
                                            )}

                                            <span className="text-sm font-semibold text-slate-800">
                                                {employee.firstName} {employee.lastName || ''}
                                            </span>
                                        </div>
                                    </td>

                                    <td className="px-6 py-4 text-sm text-slate-500">
                                        {employee.emailId}
                                    </td>

                                    <td className="px-6 py-4">
                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                employee.isActive
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : 'bg-slate-100 text-slate-500'
                                            }`}
                                        >
                                            {employee.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                </tr>
                            ))}

                            {filteredEmployees.length === 0 && (
                                <tr>
                                    <td colSpan={3} className="px-6 py-12 text-center text-sm text-slate-500">
                                        No employees found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );

    const renderTasks = () => (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Task Management
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Create, assign and manage tasks for your department.
                    </p>
                </div>

                <button
                    onClick={openCreateModal}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700"
                >
                    <Plus size={18} />
                    Create task
                </button>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                    { label: 'All tasks', value: tasks.length, color: 'text-slate-900' },
                    { label: 'Pending', value: pendingTasks, color: 'text-amber-600' },
                    { label: 'In progress', value: inProgressTasks, color: 'text-blue-600' },
                    { label: 'Completed', value: completedTasks, color: 'text-emerald-600' },
                ].map((item) => (
                    <div
                        key={item.label}
                        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                        <p className="text-sm text-slate-500">{item.label}</p>
                        <p className={`mt-2 text-2xl font-bold ${item.color}`}>
                            {item.value}
                        </p>
                    </div>
                ))}
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h3 className="font-bold text-slate-900">
                            All tasks
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                            Manage tasks assigned to your employees.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5">
                        <Search size={17} className="text-slate-400" />
                        <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search tasks..."
                            className="w-full bg-transparent text-sm outline-none sm:w-52"
                        />
                    </div>
                </div>

                {renderTaskTable(filteredTasks)}
            </div>
        </div>
    );

    const renderMessages = () => {
        const contacts: ChatContact[] =
            chatType === 'manager'
                ? managers
                : employees.filter((employee) => employee.isActive);

        const getContactDepartment = (contact: ChatContact) =>
            'department' in contact ? contact.department?.name || '' : '';

        const filteredContacts = contacts.filter((contact) => {
            const searchableText = [
                contact.firstName,
                contact.lastName || '',
                contact.emailId,
                getContactDepartment(contact),
            ].join(' ').toLowerCase();

            return searchableText.includes(contactSearch.trim().toLowerCase());
        });

        return (
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Messages</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Chat with managers in your organization or employees in your department.
                    </p>
                </div>

                <div className="grid min-h-[560px] grid-cols-1 gap-5 lg:grid-cols-[minmax(260px,340px)_minmax(0,1fr)]">
                    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <div className="border-b border-slate-100 p-4">
                            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setChatType('manager');
                                        setSelectedChat(null);
                                        setChatMessages([]);
                                        setChatError('');
                                    }}
                                    className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                                        chatType === 'manager'
                                            ? 'bg-white text-indigo-700 shadow-sm'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    Managers
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setChatType('employee');
                                        setSelectedChat(null);
                                        setChatMessages([]);
                                        setChatError('');
                                    }}
                                    className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                                        chatType === 'employee'
                                            ? 'bg-white text-emerald-700 shadow-sm'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    Employees
                                </button>
                            </div>
                            <div className="mt-3 flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-500/10">
                                <Search size={16} className="shrink-0 text-slate-400" />
                                <input
                                    type="search"
                                    value={contactSearch}
                                    onChange={(event) => setContactSearch(event.target.value)}
                                    placeholder={chatType === 'manager' ? 'Search managers...' : 'Search employees...'}
                                    className="min-w-0 flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                                />
                                {contactSearch && (
                                    <button
                                        type="button"
                                        onClick={() => setContactSearch('')}
                                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>
                            <p className="mt-2 text-xs text-slate-500">
                                {filteredContacts.length} of {contacts.length} {chatType === 'manager' ? 'managers' : 'active employees'}
                            </p>
                        </div>

                        <div className="max-h-[470px] space-y-2 overflow-y-auto p-3">
                            {chatType === 'manager' && managerLoading ? (
                                <p className="p-4 text-sm text-slate-500">Loading managers...</p>
                            ) : chatType === 'manager' && managerError ? (
                                <div className="p-4">
                                    <p className="text-sm text-rose-600">{managerError}</p>
                                    <button
                                        type="button"
                                        onClick={() => void loadOrganizationManagers()}
                                        className="mt-3 text-sm font-semibold text-indigo-600"
                                    >
                                        Try again
                                    </button>
                                </div>
                            ) : contacts.length === 0 ? (
                                <p className="p-4 text-sm text-slate-500">
                                    No {chatType === 'manager' ? 'other managers' : 'active employees'} available.
                                </p>
                            ) : filteredContacts.length === 0 ? (
                                <p className="p-4 text-sm text-slate-500">
                                    No contacts match "{contactSearch}".
                                </p>
                            ) : (
                                filteredContacts.map((contact) => {
                                    const isSelected = selectedChat?._id === contact._id;
                                    const fullName = `${contact.firstName} ${contact.lastName || ''}`.trim();

                                    return (
                                        <button
                                            type="button"
                                            key={contact._id}
                                            onClick={() => void loadConversation(contact)}
                                            className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                                                isSelected
                                                    ? 'border-indigo-200 bg-indigo-50'
                                                    : 'border-transparent hover:border-slate-200 hover:bg-slate-50'
                                            }`}
                                        >
                                            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold ${
                                                chatType === 'manager'
                                                    ? 'bg-indigo-100 text-indigo-700'
                                                    : 'bg-emerald-100 text-emerald-700'
                                            }`}>
                                                {contact.firstName?.charAt(0).toUpperCase() || 'U'}
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-sm font-semibold text-slate-800">
                                                    {fullName}
                                                </span>
                                                <span className="block truncate text-xs text-slate-500">
                                                    {getContactDepartment(contact) || contact.emailId}
                                                </span>
                                            </span>
                                            <span className="relative ml-auto flex shrink-0 items-center gap-2">
                                                {unreadByContact[contact._id] > 0 && (
                                                    <span
                                                        className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[11px] font-bold text-white shadow-sm"
                                                        title={`${unreadByContact[contact._id]} unread message${unreadByContact[contact._id] === 1 ? '' : 's'}`}
                                                    >
                                                        {unreadByContact[contact._id] > 99 ? '99+' : unreadByContact[contact._id]}
                                                    </span>
                                                )}
                                                <MessageCircle size={16} className="text-slate-400" />
                                            </span>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </section>

                    <section className="flex min-h-[560px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        {selectedChat ? (
                            <>
                                <div className="flex items-center gap-3 border-b border-slate-100 p-4">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedChat(null);
                                            setChatMessages([]);
                                            setChatError('');
                                        }}
                                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
                                        aria-label="Back to contacts"
                                    >
                                        <ArrowLeft size={18} />
                                    </button>
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 font-semibold text-indigo-700">
                                        {selectedChat.firstName?.charAt(0).toUpperCase() || 'U'}
                                    </div>
                                    <div className="min-w-0">
                                        <h2 className="truncate font-bold text-slate-900">
                                            {selectedChat.firstName} {selectedChat.lastName || ''}
                                        </h2>
                                        <p className="truncate text-xs text-slate-500">
                                            {selectedChat.emailId}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4 sm:p-6">
                                    {chatLoading ? (
                                        <div className="flex h-full min-h-48 items-center justify-center">
                                            <span className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
                                        </div>
                                    ) : chatError && chatMessages.length === 0 ? (
                                        <div className="flex min-h-48 items-center justify-center text-center text-sm text-rose-600">
                                            {chatError}
                                        </div>
                                    ) : chatMessages.length === 0 ? (
                                        <div className="flex min-h-48 flex-col items-center justify-center text-center">
                                            <MessageCircle size={30} className="text-slate-300" />
                                            <p className="mt-3 text-sm font-semibold text-slate-600">
                                                No messages yet
                                            </p>
                                            <p className="mt-1 text-xs text-slate-400">
                                                Send the first message to start this conversation.
                                            </p>
                                        </div>
                                    ) : (
                                        chatMessages.map((message) => {
                                            const isOutgoing =
                                                getUserId(message.sender) !== selectedChat._id;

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

                                <form onSubmit={handleSendMessage} className="flex items-end gap-3 border-t border-slate-100 p-3 sm:p-4">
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
                                        <span className="hidden sm:inline">{chatSending ? 'Sending...' : 'Send'}</span>
                                    </button>
                                </form>
                            </>
                        ) : (
                            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                                    <MessageCircle size={30} />
                                </div>
                                <h2 className="mt-4 text-lg font-bold text-slate-900">
                                    Select a conversation
                                </h2>
                                <p className="mt-2 max-w-sm text-sm text-slate-500">
                                    Choose a {chatType === 'manager' ? 'manager' : 'department employee'} from the list to view messages and start chatting.
                                </p>
                            </div>
                        )}
                    </section>
                </div>
            </div>
        );
    };

    const renderOverdueTasks = () => (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Overdue Tasks
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Monitor tasks that have passed their due date.
                    </p>
                </div>

                <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                    <AlertTriangle size={18} />
                    {overdueTasks.length} overdue
                </div>
            </div>

            <div className="rounded-2xl border border-rose-100 bg-rose-50/70 p-5">
                <div className="flex gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                        <AlertCircle size={21} />
                    </div>
                    <div>
                        <h3 className="font-bold text-rose-900">
                            Attention required
                        </h3>
                        <p className="mt-1 text-sm leading-6 text-rose-700">
                            These tasks have passed their deadlines and are not marked as completed.
                            Follow up with the assigned employees.
                        </p>
                    </div>
                </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-5">
                    <h3 className="font-bold text-slate-900">
                        Overdue task list
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                        Sorted by deadline from your backend.
                    </p>
                </div>

                {renderTaskTable(overdueTasks)}
            </div>
        </div>
    );

    return (
        <ManagerLayout
            activePage={activePage}
            onNavigate={handleNavigate}
            unreadMessagesCount={unreadMessagesCount}
        >
            <div className="mx-auto max-w-[1600px] space-y-5">

                {/* Page toolbar */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span>FlowDesk</span>
                        <span>/</span>
                        <span className="font-medium text-slate-600">
                            {activePage}
                        </span>
                    </div>

                    <button
                        onClick={() => void loadData()}
                        disabled={loading}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={14}
                            className={loading ? 'animate-spin' : ''}
                        />
                        Refresh
                    </button>
                </div>

                {error && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                        <span>{error}</span>
                        <button
                            onClick={() => setError('')}
                            className="shrink-0 rounded-lg p-1 hover:bg-rose-100"
                        >
                            <X size={17} />
                        </button>
                    </div>
                )}

                {loading ? (
                    <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white">
                        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
                        <p className="mt-4 text-sm font-medium text-slate-600">
                            Loading your workspace...
                        </p>
                    </div>
                ) : (
                    <>
                        {activePage === 'Dashboard' && renderDashboard()}
                        {activePage === 'Team Members' && renderTeamMembers()}
                        {activePage === 'Tasks' && renderTasks()}
                        {activePage === 'Overdue Tasks' && renderOverdueTasks()}
                        {activePage === 'Messages' && renderMessages()}
                    </>
                )}
            </div>


            {/* Create / Edit Task Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
                    <div className="my-auto w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
                        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">
                                    {editingTask ? 'Edit task' : 'Create new task'}
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    {editingTask
                                        ? 'Update the task details below.'
                                        : 'Assign a new task to an employee.'}
                                </p>
                            </div>

                            <button
                                onClick={() => setModalOpen(false)}
                                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveTask} className="space-y-5 p-6">
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Task title *
                                </label>
                                <input
                                    required
                                    maxLength={150}
                                    value={form.title}
                                    onChange={(event) =>
                                        setForm({ ...form, title: event.target.value })
                                    }
                                    placeholder="e.g. Complete monthly performance review"
                                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Description
                                </label>
                                <textarea
                                    rows={3}
                                    maxLength={1000}
                                    value={form.description}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            description: event.target.value,
                                        })
                                    }
                                    placeholder="Describe what needs to be completed..."
                                    className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Assign to employee *
                                </label>
                                <select
                                    required
                                    value={form.assignedTo}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            assignedTo: event.target.value,
                                        })
                                    }
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                                >
                                    <option value="">Select an employee</option>
                                    {employees
                                        .filter((employee) => employee.isActive)
                                        .map((employee) => (
                                            <option
                                                key={employee._id}
                                                value={employee._id}
                                            >
                                                {employee.firstName} {employee.lastName || ''} — {employee.emailId}
                                            </option>
                                        ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                                        Priority *
                                    </label>
                                    <select
                                        value={form.priority}
                                        onChange={(event) =>
                                            setForm({
                                                ...form,
                                                priority: event.target.value as TaskForm['priority'],
                                            })
                                        }
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
                                    >
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                                        Due date *
                                    </label>
                                    <input
                                        required
                                        type="datetime-local"
                                        value={form.dueDate}
                                        onChange={(event) =>
                                            setForm({
                                                ...form,
                                                dueDate: event.target.value,
                                            })
                                        }
                                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-indigo-500"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={
                                        saving ||
                                        !employees.some(
                                            (employee) =>
                                                employee._id === form.assignedTo &&
                                                employee.isActive
                                        )
                                    }
                                    className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {saving
                                        ? 'Saving...'
                                        : editingTask
                                            ? 'Save changes'
                                            : 'Create task'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </ManagerLayout>
    );
}

export default ManagerDashboard;
