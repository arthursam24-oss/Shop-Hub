import { getSupabaseServer } from "@/lib/supabase-server";

export async function requireAdminToken(request: Request) {
    const supabase = getSupabaseServer();
    if (!supabase) return { supabase: null, error: "Supabase is not configured", status: 503 };

    const authorization = request.headers.get("authorization") || "";
    const token = authorization.replace(/^Bearer\s+/i, "");
    const { data: authData, error: authError } = await supabase.auth.getUser(token);

    if (authError || !authData.user) {
        return { supabase, error: "Admin access required", status: 403 };
    }

    let isAdmin = authData.user.user_metadata?.role === "admin";
    if (!isAdmin) {
        const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", authData.user.id)
            .maybeSingle();
        isAdmin = profile?.role === "admin";
    }

    if (!isAdmin) return { supabase, error: "Admin access required", status: 403 };
    return { supabase, error: null, status: 200 };
}
