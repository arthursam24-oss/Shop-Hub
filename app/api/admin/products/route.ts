import { NextRequest } from "next/server";
import { requireAdminToken } from "@/lib/admin-auth";

export async function PATCH(request: NextRequest) {
    const { id, status } = await request.json();
    if (!id || !["approved", "rejected", "pending"].includes(status)) {
        return Response.json({ error: "Invalid product status" }, { status: 400 });
    }

    const access = await requireAdminToken(request);
    if (access.error || !access.supabase) {
        return Response.json({ error: access.error }, { status: access.status });
    }

    const { data, error } = await access.supabase
        .from("products")
        .update({ status })
        .eq("id", id)
        .select("*")
        .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json(data);
}
