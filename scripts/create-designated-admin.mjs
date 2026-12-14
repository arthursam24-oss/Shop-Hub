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
const username = "Admin01";
const password = "admin01";
const email = "admin01@admin.shophub.local";

const { data: existing, error: listError } = await supabase.auth.admin.listUsers();
if (listError) throw listError;

let account = existing.users.find((user) => user.email?.toLowerCase() === email);
if (!account) {
    const { data: created, error } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { role: "admin", username },
    });
    if (error) throw error;
    account = created.user;
} else {
    const { error } = await supabase.auth.admin.updateUserById(account.id, {
        password,
        email_confirm: true,
        user_metadata: { ...account.user_metadata, role: "admin", username },
    });
    if (error) throw error;
}

const primaryEmail = "nanakay@gmail.com";
const primary = existing.users.find((user) => user.email?.toLowerCase() === primaryEmail);
if (primary) {
    const { error } = await supabase.auth.admin.updateUserById(primary.id, {
        user_metadata: { ...primary.user_metadata, role: "customer" },
    });
    if (error) throw error;
}

console.log(`Created or updated administrator: ${username} / ${password}`);
