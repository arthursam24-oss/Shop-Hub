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

const email = process.argv[2];
if (!email) throw new Error("Pass the administrator email as the first argument.");

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data, error } = await supabase.auth.admin.listUsers();
if (error) throw error;

const account = data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
if (!account) throw new Error(`No Supabase account found for ${email}`);

const { error: updateError } = await supabase.auth.admin.updateUserById(account.id, {
    user_metadata: { ...account.user_metadata, role: "admin" },
});
if (updateError) throw updateError;

console.log(`Set ${email} as administrator.`);
