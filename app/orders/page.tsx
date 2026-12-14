"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/layout/AuthProvider";
import { formatCurrency } from "@/lib/format";
import OrderTracker from "@/components/cart/OrderTracker";

type OrderRow = {
    id: string;
    tracking_number: string;
    status?: string;
    total: number;
    created_at: string;
    items?: unknown[];
};

export default function OrdersPage() {
    const router = useRouter();
    const { user, loading } = useAuth();
    const [orders, setOrders] = useState<OrderRow[]>([]);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!loading && !user) {
            router.replace("/account?mode=signin&next=%2Forders");
            return;
        }
        if (loading || !user || !supabase) return;

        void supabase
            .from("orders")
            .select("*, items:order_items(*)")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .then(({ data, error: queryError }) => {
                if (queryError) setError(queryError.message);
                else setOrders((data || []) as OrderRow[]);
            });
    }, [loading, user, router]);

    if (loading) return <div className="mx-auto max-w-[1000px] p-8">Loading your orders...</div>;

    return (
        <div className="mx-auto max-w-[1000px] px-3 py-5 lg:px-6">
            <h1 className="mb-4 text-2xl font-black">My Orders</h1>
            <OrderTracker />
            {error && <p className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
            {!orders.length && !error ? (
                <div className="mt-4 rounded-lg bg-white p-12 text-center">
                    <h2 className="text-xl font-bold">No orders yet</h2>
                    <Link
                        href="/products"
                        className="mt-5 inline-block rounded bg-[#7A1F33] px-5 py-2.5 font-bold text-white"
                    >
                        Start Shopping
                    </Link>
                </div>
            ) : (
                <div className="mt-4 space-y-3">
                    {orders.map((order) => {
                        const status = order.status || "Pending";
                        const complete = status === "Completed" || status === "Delivered";
                        return (
                            <Link
                                key={order.id}
                                href={`/orders/${order.id}`}
                                className="block rounded-lg bg-white p-5 hover:shadow"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Tracking number
                                        </p>
                                        <p className="font-black">{order.tracking_number}</p>
                                    </div>
                                    <span
                                        className={`rounded-full px-3 py-1 text-xs font-bold ${complete
                                            ? "bg-green-100 text-green-700"
                                            : status === "Cancelled"
                                                ? "bg-red-100 text-red-700"
                                                : status === "Ready for Delivery"
                                                    ? "bg-blue-100 text-blue-700"
                                                    : "bg-yellow-100 text-yellow-700"
                                            }`}
                                    >
                                        {status}
                                    </span>
                                </div>
                                <div className="mt-3 flex justify-between border-t pt-3 text-sm">
                                    <span>
                                        {order.items?.length || 0} item(s) ·{" "}
                                        {new Date(order.created_at).toLocaleDateString()}
                                    </span>
                                    <b>{formatCurrency(order.total)}</b>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
