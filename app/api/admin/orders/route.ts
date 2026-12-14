import { NextRequest } from "next/server";
import { requireAdminToken } from "@/lib/admin-auth";

const allowedStatuses = [
    "Pending",
    "Approved",
    "Ready for Delivery",
    "Delivering",
    "Completed",
    "Cancelled",
] as const;

export async function PATCH(request: NextRequest) {
    const body = await request.json();
    const id = String(body.id || "");
    const status = String(body.status || "");

    if (!id || !allowedStatuses.includes(status as (typeof allowedStatuses)[number])) {
        return Response.json({ error: "Invalid order status" }, { status: 400 });
    }

    const access = await requireAdminToken(request);
    if (access.error || !access.supabase) {
        return Response.json({ error: access.error }, { status: access.status });
    }

    const { data, error } = await access.supabase
        .from("orders")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("*, items:order_items(*)")
        .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json(data);
}

export async function GET(request: NextRequest) {
    const access = await requireAdminToken(request);
    if (access.error || !access.supabase) {
        return Response.json({ error: access.error }, { status: access.status });
    }

    const { data, error } = await access.supabase
        .from("orders")
        .select("*, items:order_items(*)")
        .order("created_at", { ascending: false });

    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json(data || []);
}
