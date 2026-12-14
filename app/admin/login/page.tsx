"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function AdminLoginPage() {
    const router = useRouter();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [checkingSession, setCheckingSession] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!supabase) {
            queueMicrotask(() => setCheckingSession(false));
            return;
        }

        const adminSupabase = supabase;
        void adminSupabase.auth.getSession().then(async ({ data }) => {
            if (!data.session) {
                setCheckingSession(false);
                return;
            }

            const { data: authData } = await adminSupabase.auth.getUser();
            const authUser = authData?.user;
            const { data: profile } = await adminSupabase
                .from("profiles")
                .select("role")
                .eq("id", authUser?.id)
                .maybeSingle();

            const role = profile?.role || authUser?.user_metadata?.role;
            if (role === "admin") router.replace("/admin");
            else setCheckingSession(false);
        });
    }, [router]);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");

        if (!supabase) {
            setError("Authentication service is unavailable.");
            return;
        }

        setLoading(true);
        const normalizedUsername = username.trim().toLowerCase();
        if (normalizedUsername !== "admin01") {
            setError("Invalid administrator credentials.");
            setLoading(false);
            return;
        }

        const { data, error: signInError } = await supabase.auth.signInWithPassword({
            email: "admin01@admin.shophub.local",
            password,
        });

        if (signInError) {
            setError("Invalid administrator credentials.");
            setLoading(false);
            return;
        }

        const authUser = data.user;
        const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", authUser.id)
            .maybeSingle();

        const role = profile?.role || authUser.user_metadata?.role;
        if (role !== "admin") {
            await supabase.auth.signOut();
            setError("This account does not have administrator access.");
            setLoading(false);
            return;
        }

        router.replace("/admin");
    }

    if (checkingSession) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#111827] text-sm text-slate-300">
                Checking administrator session...
            </main>
        );
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-[#111827] px-4 py-10">
            <div className="w-full max-w-[420px]">
                <div className="mb-6 text-center text-white">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#7A1F33] shadow-lg shadow-black/20">
                        <ShieldCheck size={30} />
                    </div>
                    <p className="mt-5 text-xs font-bold uppercase tracking-[0.28em] text-slate-400">ShopHub</p>
                    <h1 className="mt-2 text-2xl font-black">Administrator Login</h1>
                    <p className="mt-2 text-sm text-slate-400">Authorized staff access only</p>
                </div>

                <form onSubmit={submit} className="rounded-2xl border border-slate-700/70 bg-white p-6 shadow-2xl">
                    <label className="block text-sm font-bold text-slate-800">
                        Administrator username
                        <input
                            required
                            type="text"
                            autoComplete="username"
                            value={username}
                            onChange={(event) => setUsername(event.target.value)}
                            placeholder="Admin01"
                            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal outline-none transition focus:border-[#7A1F33] focus:ring-2 focus:ring-[#7A1F33]/10"
                        />
                    </label>

                    <label className="mt-5 block text-sm font-bold text-slate-800">
                        Password
                        <div className="relative mt-2">
                            <LockKeyhole size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                required
                                type={showPassword ? "text" : "password"}
                                autoComplete="current-password"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-11 text-sm font-normal outline-none transition focus:border-[#7A1F33] focus:ring-2 focus:ring-[#7A1F33]/10"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((visible) => !visible)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </label>

                    {error && <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-semibold text-rose-700">{error}</p>}

                    <button
                        disabled={loading}
                        type="submit"
                        className="mt-5 w-full rounded-lg bg-[#7A1F33] py-3 text-sm font-black text-white shadow-lg shadow-[#7A1F33]/20 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? "Authenticating..." : "Sign in to control panel"}
                    </button>
                </form>

                <p className="mt-5 text-center text-xs text-slate-500">Protected by ShopHub administrator authentication</p>
            </div>
        </main>
    );
}
