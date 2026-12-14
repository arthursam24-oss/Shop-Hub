"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

const AuthContext = createContext<{ user: User | null; loading: boolean }>({ user: null, loading: true });

export function useAuth() { return useContext(AuthContext); }

export default function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    async function resolveUser(authUser: User | null) {
        if (!authUser || !supabase) {
            setUser(authUser);
            return;
        }

        const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", authUser.id)
            .maybeSingle();

        const role = profile?.role || authUser.user_metadata?.role;
        setUser(role ? {
            ...authUser,
            user_metadata: { ...authUser.user_metadata, role },
        } : authUser);
    }

    useEffect(() => {
        if (!supabase) {
            queueMicrotask(() => setLoading(false));
            return;
        }

        void supabase.auth.getSession().then(({ data }) => {
            void resolveUser(data.session?.user ?? null).finally(() => setLoading(false));
        });

        const { data } = supabase.auth.onAuthStateChange((_event, session) => {
            setLoading(true);
            void resolveUser(session?.user ?? null).finally(() => setLoading(false));
        });

        return () => data.subscription.unsubscribe();
    }, []);

    return <AuthContext.Provider value={{ user, loading }}>{children}</AuthContext.Provider>;
}
