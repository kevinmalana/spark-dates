"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { User } from "@supabase/supabase-js";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signIn: async () => ({ error: null }),
  signUp: async () => ({ error: null }),
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let resolved = false;

    const getUser = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!resolved) {
          setUser(session?.user ?? null);
          setLoading(false);
          resolved = true;
        }
      } catch {
        if (!resolved) {
          setUser(null);
          setLoading(false);
          resolved = true;
        }
      }
    };

    getUser();

    // Hard timeout — if getSession() hasn't resolved in 4s, stop loading
    const timeout = setTimeout(() => {
      if (!resolved) {
        setUser(null);
        setLoading(false);
        resolved = true;
      }
    }, 4000);

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!resolved) {
        setUser(session?.user ?? null);
        setLoading(false);
        resolved = true;
        clearTimeout(timeout);
      }
    });

    return () => {
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Login failed" };
    }
  };

  const signUp = async (email: string, password: string) => {
    try {
      // Use admin API to auto-confirm email (no confirmation needed)
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error || "Signup failed" };
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Signup failed" };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
