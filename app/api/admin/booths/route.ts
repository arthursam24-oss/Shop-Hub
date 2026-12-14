import { NextRequest } from "next/server";
import { requireAdminToken } from "@/lib/admin-auth";

export async function PATCH(request: NextRequest) {
    const body = await request.json();
    const access = await requireAdminToken(request);
    if (access.error || !access.supabase) return Response.json({ error: access.error }, { status: access.status });
    const supabase = access.supabase;

    const { id, status } = body;
    if (!id || !["approved", "pending", "rejected"].includes(status)) return Response.json({ error: "Invalid booth status" }, { status: 400 });
    const { data, error } = await supabase.from("vendor_booths").update({ status }).eq("id", id).select("*").single();
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json(data);
}
