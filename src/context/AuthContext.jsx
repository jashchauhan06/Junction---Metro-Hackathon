import { createContext, useContext, useState } from 'react';

const AUTH_STORAGE_KEY = 'sparegrid_auth_user';
const WORKSPACES_STORAGE_KEY = 'sparegrid_workspaces';
const REMEMBER_EMAIL_KEY = 'sparegrid_remember_email';

const DEFAULT_USER = {
  workspaceId: 'ws-1',
  name: 'Jash Chauhan',
  email: 'jash@vidarbhatools.in',
  company: 'Vidarbha Tools',
  businessType: 'Factory / Manufacturing Unit',
  designation: 'Plant Operations Lead',
  industrialArea: 'Hingna MIDC',
  location: 'Nagpur',
  gstin: '27AABCV4821K1Z5',
  avatarUrl: 'https://i.pravatar.cc/150?img=11',
};

const DEFAULT_WORKSPACES = [
  {
    id: 'ws-1',
    company: 'Vidarbha Tools',
    industrialArea: 'Hingna MIDC',
    location: 'Nagpur',
    gstin: '27AABCV4821K1Z5',
    role: 'Primary Plant',
  },
  {
    id: 'ws-2',
    company: 'Vidarbha CNC Unit II',
    industrialArea: 'Butibori MIDC',
    location: 'Nagpur',
    gstin: '27AABCV4821K2Z4',
    role: 'Manufacturing Unit',
  },
  {
    id: 'ws-3',
    company: 'Central Spares Depot',
    industrialArea: 'MIHAN',
    location: 'Nagpur',
    gstin: '27AABCV4821K3Z3',
    role: 'Warehouse',
  },
];

const AuthContext = createContext(null);

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) || DEFAULT_USER : DEFAULT_USER;
  } catch {
    return DEFAULT_USER;
  }
}

function loadStoredWorkspaces() {
  try {
    const raw = localStorage.getItem(WORKSPACES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_WORKSPACES;
  } catch {
    return DEFAULT_WORKSPACES;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadStoredUser);
  const [workspaces, setWorkspaces] = useState(loadStoredWorkspaces);

  const persistUser = (nextUser) => {
    setUser(nextUser);
    if (nextUser) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  };

  const persistWorkspaces = (nextList) => {
    setWorkspaces(nextList);
    localStorage.setItem(WORKSPACES_STORAGE_KEY, JSON.stringify(nextList));
  };

  const signInWithCredentials = ({ email, rememberMe }) => {
    if (rememberMe) {
      localStorage.setItem(REMEMBER_EMAIL_KEY, email);
    } else {
      localStorage.removeItem(REMEMBER_EMAIL_KEY);
    }

    const signedInUser = {
      ...DEFAULT_USER,
      email,
    };
    persistUser(signedInUser);
    return signedInUser;
  };

  const signInWithGoogle = () => {
    persistUser(DEFAULT_USER);
    return DEFAULT_USER;
  };

  const signUpWorkspace = (profile) => {
    const registeredUser = {
      ...(user || DEFAULT_USER),
      ...profile,
    };
    persistUser(registeredUser);
    if (profile.company) {
      const updated = workspaces.map((ws) =>
        ws.id === registeredUser.workspaceId
          ? {
              ...ws,
              company: profile.company,
              industrialArea: profile.industrialArea || ws.industrialArea,
              location: profile.location || ws.location,
              gstin: profile.gstin || ws.gstin,
            }
          : ws
      );
      persistWorkspaces(updated);
    }
    return registeredUser;
  };

  const switchWorkspace = (workspace) => {
    const nextUser = {
      ...(user || DEFAULT_USER),
      workspaceId: workspace.id,
      company: workspace.company,
      industrialArea: workspace.industrialArea,
      location: workspace.location,
      gstin: workspace.gstin || DEFAULT_USER.gstin,
    };
    persistUser(nextUser);
  };

  const addWorkspace = ({ company, industrialArea, location = 'Nagpur' }) => {
    const newWs = {
      id: `ws-${Date.now()}`,
      company: company.trim(),
      industrialArea,
      location: location.trim() || 'Nagpur',
      gstin: DEFAULT_USER.gstin,
      role: 'Branch Unit',
    };
    const nextList = [...workspaces, newWs];
    persistWorkspaces(nextList);
    switchWorkspace(newWs);
  };

  const signOut = () => {
    persistUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        workspaces,
        isAuthenticated: Boolean(user),
        rememberedEmailKey: REMEMBER_EMAIL_KEY,
        signInWithCredentials,
        signInWithGoogle,
        signUpWorkspace,
        switchWorkspace,
        addWorkspace,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
