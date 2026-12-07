
import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from 'react';

import {
    getCurrentUser,
    type UserProfile,
} from '../services/profileService';

interface AuthContextType {
    user: UserProfile | null;
    loading: boolean;
    isAuthenticated: boolean;
    refreshUser: () => Promise<void>;
    clearUser: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
    children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    // Fetch currently logged-in user
 const refreshUser = async () => {
    try {
        const userData = await getCurrentUser();

        if (!userData) {
            throw new Error('User data not received');
        }

        setUser(userData);
    } catch (error) {
        console.error('Authentication check failed:', error);
        setUser(null);
        throw error;
    }
};

    // Clear user information
    const clearUser = () => {
        setUser(null);
    };

    // Check authentication when application starts
    useEffect(() => {
        const checkAuthentication = async () => {
            try {
                await refreshUser();
            } finally {
                setLoading(false);
            }
        };

        checkAuthentication();
    }, []);

    const value: AuthContextType = {
        user,
        loading,
        isAuthenticated: !!user,
        refreshUser,
        clearUser,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// Custom hook to access authentication
export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth must be used inside AuthProvider');
    }

    return context;
};
