import { getSupabaseServer } from "@/lib/supabase-server";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
    const body = await request.json();
    const items = body.items as Array<{ id: string; name: string; image: string; price: number; quantity: number }>;

    if (!items?.length) {
        return Response.json({ error: "Cart is empty" }, { status: 400 });
    }

    const supabase = getSupabaseServer();

    if (!supabase) {
        return Response.json({ error: "Supabase is not configured" }, { status: 503 });
    }

    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const deliveryFee = body.deliveryMethod === "pickup" ? 3 : subtotal >= 100 ? 0 : 8;
    const tracking = `SH${Date.now().toString().slice(-8)}`;

    const authorization = request.headers.get("authorization") || "";
    const token = authorization.replace(/^Bearer\s+/i, "");
    let userId: string | null = null;
    if (token) {
        const { data: authData } = await supabase.auth.getUser(token);
        userId = authData.user?.id || null;
    }

    const { data: order, error } = await supabase
        .from("orders")
        .insert({
            tracking_number: tracking,
            full_name: String(body.fullName),
            phone: String(body.phone),
            address: String(body.address),
            city: String(body.city),
            delivery_method: String(body.deliveryMethod),
            payment_method: String(body.paymentMethod),
            status: "Pending",
            user_id: userId,
            subtotal,
            delivery_fee: deliveryFee,
            total: subtotal + deliveryFee,
        })
        .select("*")
        .single();

    if (error || !order) {
        return Response.json({ error: error?.message || "Could not create order" }, { status: 500 });
    }

    const orderItems = items.map(item => ({
        order_id: order.id,
        product_id: item.id,
        name: item.name,
        image: item.image,
        price: item.price,
        quantity: item.quantity,
    }));

    const { error: itemsError } = await supabase.from("order_items").insert(orderItems);

    if (itemsError) {
        return Response.json({ error: itemsError.message }, { status: 500 });
    }

    const { data: paymentProducts } = await supabase
        .from("products")
        .select("payment_vendor:vendor_booths(payment_url)")
        .in("id", items.map(item => item.id));
    const paymentUrl = (paymentProducts || [])
        .map((row: { payment_vendor?: { payment_url?: string }[] | { payment_url?: string } | null }) => {
            const vendor = Array.isArray(row.payment_vendor) ? row.payment_vendor[0] : row.payment_vendor;
            return vendor?.payment_url;
        })
        .find((url: string | undefined) => Boolean(url));

    return Response.json({ ...order, payment_url: paymentUrl || null });
}

export async function GET(request: NextRequest) {
    const supabase = getSupabaseServer();

    if (!supabase) {
        return Response.json([]);
    }

    const authorization = request.headers.get("authorization") || "";
    const token = authorization.replace(/^Bearer\s+/i, "");
    if (!token) return Response.json({ error: "Please sign in" }, { status: 401 });

    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !authData.user) return Response.json({ error: "Please sign in" }, { status: 401 });

    const { data: orders } = await supabase
        .from("orders")
        .select("*, items:order_items(*)")
        .eq("user_id", authData.user.id)
        .order("created_at", { ascending: false });

    return Response.json(orders || []);
}
