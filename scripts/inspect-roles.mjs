import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

for (const file of [".env", ".env.local"]) {
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
        const separator = line.indexOf("=");
        if (separator > 0) {
            const key = line.slice(0, separator).trim();
            const value = line.slice(separator + 1).trim().replace(/^"|"$/g, "");
            if (!process.env[key]) process.env[key] = value;
        }
    }
}

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const [{ data: authData, error: authError }, { data: profiles, error: profileError }] = await Promise.all([
    supabase.auth.admin.listUsers(),
    supabase.from("profiles").select("id,full_name,role"),
]);

console.log(JSON.stringify({
    authError: authError?.message,
    profileError: profileError?.message,
    users: authData?.users.map((user) => ({ id: user.id, email: user.email, phone: user.phone, role: user.user_metadata?.role, created_at: user.created_at, last_sign_in_at: user.last_sign_in_at })) || [],
    profiles: profiles || [],
}, null, 2));
