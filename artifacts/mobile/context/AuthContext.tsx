import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { setAuthTokenGetter, setBaseUrl } from "@workspace/api-client-react";
import { post } from "@/services/api";
import type { AuthResponse, User } from "@/services/types";
import { router } from "expo-router";
const REFRESH_KEY = "medibook_refresh_token";

interface AuthContextValue {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    name: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const storeTokens = useCallback(async (access: string, refresh: string) => {
    setAccessToken(access);
    await AsyncStorage.setItem(REFRESH_KEY, refresh);
  }, []);

  const clearTokens = useCallback(async () => {
    setAccessToken(null);
    setUser(null);
    await AsyncStorage.removeItem(REFRESH_KEY);
  }, []);

  useEffect(() => {
    setAuthTokenGetter(() => accessToken);
  }, [accessToken]);

  // useEffect(() => {
  //   if (process.env.EXPO_PUBLIC_DOMAIN) {
  //     setBaseUrl(`https://${process.env.EXPO_PUBLIC_DOMAIN}`);
  //   }
  //   tryAutoLogin();
  // }, []);
  useEffect(() => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    setBaseUrl(process.env.EXPO_PUBLIC_API_URL);
  }

  tryAutoLogin();
}, []);

  async function tryAutoLogin() {
    try {
      const refresh = await AsyncStorage.getItem(REFRESH_KEY);
      if (!refresh) return;
      const data = await post<AuthResponse>("/auth/refresh", { refreshToken: refresh });
      await storeTokens(data.accessToken, data.refreshToken);
      setUser(data.user);
    } catch {
      await clearTokens();
    } finally {
      setIsLoading(false);
    }
  }

  // const login = useCallback(async (email: string, password: string) => {
  //   const data = await post<AuthResponse>("/auth/login", { email, password });
  //   await storeTokens(data.accessToken, data.refreshToken);
  //   setUser(data.user);
  // }, [storeTokens]);
  
const login = useCallback(async (email: string, password: string) => {
  const data = await post<AuthResponse>("/auth/login", {
    email,
    password,
  });

  console.log("LOGIN RESPONSE:", JSON.stringify(data, null, 2));

  await storeTokens(data.accessToken, data.refreshToken);

  console.log("USER:", data.user);

  setUser(data.user);
}, [storeTokens]);


  const register = useCallback(async (formData: {
    name: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
  }) => {
    const data = await post<AuthResponse>("/auth/register", formData);
    await storeTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
  }, [storeTokens]);

  const logout = useCallback(async () => {
    try {
      await post("/auth/logout", {});
      router.replace("/(auth)/login");
    } catch {
      // ignore
    } finally {
      await clearTokens();
    }
  }, [clearTokens]);

  const updateUser = useCallback((updated: User) => {
    setUser(updated);
  }, []);

  return (
    <AuthContext.Provider value={{ user, accessToken, isLoading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
