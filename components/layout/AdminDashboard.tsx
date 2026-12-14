"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
    Activity,
    BarChart3,
    Building2,
    ChevronRight,
    CircleDollarSign,
    LayoutDashboard,
    LogOut,
    Package,
    Settings,
    ShieldCheck,
    ShoppingBag,
    Store,
    Users,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/layout/AuthProvider";
import { formatCurrency } from "@/lib/format";

type Booth = { id: string; business_name: string; username?: string; phone?: string; status: string; created_at?: string };
type Product = { id: string; name: string; price: number; status?: string; booth?: { business_name?: string } };
type Order = {
    id: string;
    tracking_number: string;
    full_name: string;
    phone?: string;
    address?: string;
    city?: string;
    payment_method?: string;
    delivery_method?: string;
    total: number;
    subtotal?: number;
    delivery_fee?: number;
    status?: string;
    created_at?: string;
    items?: Array<{ id: string; name: string; quantity: number; price: number; image?: string }>;
};

type AdminTab = "overview" | "vendors" | "products" | "orders" | "settings";

export default function AdminDashboard() {
    const router = useRouter();
    const { user, loading } = useAuth();
    const [tab, setTab] = useState<AdminTab>("overview");
    const [booths, setBooths] = useState<Booth[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [message, setMessage] = useState("");
    const [vendor, setVendor] = useState({ businessName: "", username: "", phone: "", password: "", paymentUrl: "", description: "" });

    useEffect(() => {
        if (!loading && (!user || user.user_metadata?.role !== "admin")) {
            router.replace("/admin/login");
        }
    }, [loading, user, router]);

    useEffect(() => {
        if (!supabase || !user || user.user_metadata?.role !== "admin") return;
        let active = true;
        void (async () => {
            const [{ data: boothRows }, { data: productRows }] = await Promise.all([
                supabase.from("vendor_booths").select("*").order("created_at", { ascending: false }),
                supabase.from("products").select("*, booth:vendor_booths(*)").order("created_at", { ascending: false }),
            ]);
            const { data: sessionData } = await supabase.auth.getSession();
            const orderResponse = await fetch("/api/admin/orders", {
                headers: { Authorization: `Bearer ${sessionData.session?.access_token || ""}` },
            });
            const orderRows = orderResponse.ok ? await orderResponse.json() as Order[] : [];
            if (active) {
                setBooths((boothRows || []) as Booth[]);
                setProducts((productRows || []) as Product[]);
                setOrders(orderRows);
            }
        })();
        return () => { active = false; };
    }, [user]);

    async function adminHeaders() {
        const { data } = await supabase?.auth.getSession() ?? { data: null };
        return { "Content-Type": "application/json", Authorization: `Bearer ${data?.session?.access_token || ""}` };
    }

    async function approveBooth(id: string, status: "approved" | "rejected") {
        const response = await fetch("/api/admin/booths", { method: "PATCH", headers: await adminHeaders(), body: JSON.stringify({ id, status }) });
        if (response.ok) {
            const booth = await response.json() as Booth;
            setBooths((items) => items.map((item) => item.id === id ? booth : item));
        }
    }

    async function updateProductStatus(id: string, status: "approved" | "rejected") {
        const response = await fetch("/api/admin/products", { method: "PATCH", headers: await adminHeaders(), body: JSON.stringify({ id, status }) });
        if (response.ok) {
            const product = await response.json() as Product;
            setProducts((items) => items.map((item) => item.id === id ? product : item));
        }
    }

    async function enrollVendor(event: React.FormEvent) {
        event.preventDefault();
        setMessage("");
        const response = await fetch("/api/admin/vendors", { method: "POST", headers: await adminHeaders(), body: JSON.stringify(vendor) });
        const result = await response.json() as { booth?: Booth; error?: string; username?: string; password?: string };
        if (!response.ok) setMessage(result.error || "Could not enroll vendor");
        else {
            if (result.booth) setBooths((items) => [result.booth as Booth, ...items]);
            setMessage(`Vendor created. Login: ${result.username} / Password: ${result.password}`);
            setVendor({ businessName: "", username: "", phone: "", password: "", paymentUrl: "", description: "" });
        }
    }

    async function signOut() {
        await supabase?.auth.signOut();
        router.replace("/");
    }

    async function updateOrderStatus(id: string, status: "Approved" | "Ready for Delivery" | "Delivering" | "Completed" | "Cancelled") {
        const response = await fetch("/api/admin/orders", {
            method: "PATCH",
            headers: await adminHeaders(),
            body: JSON.stringify({ id, status }),
        });
        if (response.ok) {
            const order = await response.json() as Order;
            setOrders((items) => items.map((item) => item.id === id ? order : item));
            setMessage(`Order ${order.tracking_number} updated to ${status}.`);
        } else {
            const result = await response.json() as { error?: string };
            setMessage(result.error || "Could not update order status");
        }
    }

    const revenue = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
    const pendingBooths = booths.filter((booth) => booth.status === "pending").length;
    const pendingProducts = products.filter((product) => product.status !== "approved").length;

    const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "vendors", label: "Vendors", icon: Store },
        { id: "products", label: "Products", icon: Package },
        { id: "orders", label: "Orders", icon: ShoppingBag },
        { id: "settings", label: "Settings", icon: Settings },
    ];

    if (loading) return <main className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-300">Loading control panel...</main>;

    return (
        <main className="flex min-h-screen bg-[#f4f6f9] text-slate-900">
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-800 bg-[#111827] text-slate-300 lg:flex">
                <div className="flex h-20 items-center gap-3 px-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7A1F33] text-white"><ShieldCheck size={22} /></div>
                    <div><p className="text-sm font-black tracking-wide text-white">SHOPHUB</p><p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">Admin Console</p></div>
                </div>
                <nav className="flex-1 space-y-1 px-3 py-5">
                    {navItems.map(({ id, label, icon: Icon }) => (
                        <button key={id} onClick={() => setTab(id)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold transition ${tab === id ? "bg-[#7A1F33] text-white shadow-lg shadow-[#7A1F33]/20" : "text-slate-400 hover:bg-slate-800 hover:text-white"}`}>
                            <Icon size={18} /><span className="flex-1">{label}</span>{id === "vendors" && pendingBooths > 0 && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">{pendingBooths}</span>}
                        </button>
                    ))}
                </nav>
                <div className="border-t border-slate-800 p-3"><button onClick={signOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold text-slate-400 hover:bg-slate-800 hover:text-white"><LogOut size={18} />Sign out</button></div>
            </aside>

            <section className="min-w-0 flex-1 lg:ml-64">
                <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:px-8">
                    <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Management</p><h1 className="mt-1 text-xl font-black text-slate-900">{navItems.find((item) => item.id === tab)?.label}</h1></div>
                    <div className="flex items-center gap-3"><div className="hidden text-right sm:block"><p className="text-sm font-bold">Administrator</p><p className="text-xs text-slate-500">{user?.email || user?.phone}</p></div><div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">A</div></div>
                </header>

                <div className="p-4 lg:p-8">
                    {message && <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{message}</div>}

                    {tab === "overview" && (
                        <>
                            <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-2xl font-black">Business overview</h2><p className="mt-1 text-sm text-slate-500">Live marketplace performance and operational status.</p></div><button onClick={() => setTab("vendors")} className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold shadow-sm">Manage vendors</button></div>
                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                <Metric icon={CircleDollarSign} label="Gross revenue" value={formatCurrency(revenue)} trend="All-time" color="bg-emerald-50 text-emerald-700" />
                                <Metric icon={ShoppingBag} label="Total orders" value={String(orders.length)} trend="Marketplace" color="bg-blue-50 text-blue-700" />
                                <Metric icon={Users} label="Registered vendors" value={String(booths.length)} trend={`${booths.filter((b) => b.status === "approved").length} approved`} color="bg-violet-50 text-violet-700" />
                                <Metric icon={Activity} label="Pending reviews" value={String(pendingBooths + pendingProducts)} trend="Needs attention" color="bg-amber-50 text-amber-700" />
                            </div>
                            <div className="mt-6 grid gap-5 xl:grid-cols-[1fr_320px]">
                                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-6 flex items-center justify-between"><div><h3 className="font-black">Marketplace activity</h3><p className="text-xs text-slate-500">Recent order volume</p></div><BarChart3 size={20} className="text-slate-400" /></div><div className="flex h-56 items-end gap-3 rounded-lg bg-slate-50 px-4 pb-4">{[38, 62, 44, 78, 58, 92, 68, 84, 54, 72, 88, 64].map((height, index) => <div key={index} className="flex-1 rounded-t bg-[#7A1F33] opacity-70" style={{ height: `${height}%` }} />)}</div></section>
                                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h3 className="font-black">Operational queue</h3><div className="mt-5 space-y-3"><QueueItem label="Vendor approvals" value={pendingBooths} onClick={() => setTab("vendors")} /><QueueItem label="Product reviews" value={pendingProducts} onClick={() => setTab("products")} /><QueueItem label="Open orders" value={orders.filter((order) => order.status !== "Completed").length} onClick={() => setTab("orders")} /></div></section>
                            </div>
                        </>
                    )}

                    {tab === "vendors" && <ContentShell title="Vendor management" subtitle="Approve, review and onboard marketplace sellers."><VendorPanel booths={booths} onStatus={approveBooth} vendor={vendor} setVendor={setVendor} onSubmit={enrollVendor} /></ContentShell>}
                    {tab === "products" && <ContentShell title="Product moderation" subtitle="Review product listings before and after publication."><div className="divide-y divide-slate-100">{products.map((product) => <article key={product.id} className="flex flex-wrap items-center gap-4 px-5 py-4"><div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100"><Package size={18} /></div><div className="min-w-0 flex-1"><p className="truncate font-bold">{product.name}</p><p className="text-xs text-slate-500">{product.booth?.business_name || "Platform"} · {product.status || "approved"}</p></div><b className="text-sm">{formatCurrency(product.price)}</b>{product.status !== "approved" && <button onClick={() => updateProductStatus(product.id, "approved")} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white">Approve</button>}<button onClick={() => updateProductStatus(product.id, "rejected")} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700">Reject</button></article>)}</div></ContentShell>}
                    {tab === "orders" && <OrderPanel orders={orders} onStatus={updateOrderStatus} />}
                    {tab === "settings" && <ContentShell title="System settings" subtitle="Administrative account and marketplace configuration."><div className="p-6"><div className="grid max-w-2xl gap-4 sm:grid-cols-2"><Setting label="Marketplace name" value="ShopHub" /><Setting label="Currency" value="GHS" /><Setting label="Support channel" value="help@shophub.com" /><Setting label="Environment" value="Production" /></div></div></ContentShell>}
                </div>
            </section>
        </main>
    );
}

function Metric({ icon: Icon, label, value, trend, color }: { icon: typeof Activity; label: string; value: string; trend: string; color: string }) {
    return <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className={`flex h-11 w-11 items-center justify-center rounded-lg ${color}`}><Icon size={21} /></div><p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-400">{label}</p><p className="mt-1 text-2xl font-black">{value}</p><p className="mt-2 text-xs text-slate-500">{trend}</p></div>;
}

function QueueItem({ label, value, onClick }: { label: string; value: number; onClick: () => void }) {
    return <button onClick={onClick} className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-left hover:border-slate-300"><span className="text-sm font-bold text-slate-700">{label}</span><span className="flex items-center gap-2"><b className="text-sm">{value}</b><ChevronRight size={16} className="text-slate-400" /></span></button>;
}

function ContentShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
    return <><div className="mb-5"><h2 className="text-2xl font-black">{title}</h2><p className="mt-1 text-sm text-slate-500">{subtitle}</p></div><div className="rounded-xl border border-slate-200 bg-white shadow-sm">{children}</div></>;
}

function Setting({ label, value }: { label: string; value: string }) {
    return <label className="block rounded-lg border border-slate-200 p-4"><span className="block text-xs font-bold uppercase tracking-wider text-slate-400">{label}</span><span className="mt-2 block font-bold">{value}</span></label>;
}

function VendorPanel({ booths, onStatus, vendor, setVendor, onSubmit }: { booths: Booth[]; onStatus: (id: string, status: "approved" | "rejected") => void; vendor: { businessName: string; username: string; phone: string; password: string; paymentUrl: string; description: string }; setVendor: (vendor: { businessName: string; username: string; phone: string; password: string; paymentUrl: string; description: string }) => void; onSubmit: (event: React.FormEvent) => void }) {
    return <div className="grid gap-6 p-5 xl:grid-cols-[340px_1fr]"><section className="h-fit rounded-lg border border-slate-200 p-5"><h3 className="mb-4 font-black">Enroll vendor</h3><form onSubmit={onSubmit} className="space-y-3"><input required placeholder="Business name" value={vendor.businessName} onChange={(event) => setVendor({ ...vendor, businessName: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" /><input required placeholder="Username or phone" value={vendor.username} onChange={(event) => setVendor({ ...vendor, username: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" /><input required minLength={8} type="password" placeholder="Temporary password" value={vendor.password} onChange={(event) => setVendor({ ...vendor, password: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" /><input placeholder="Phone number" value={vendor.phone} onChange={(event) => setVendor({ ...vendor, phone: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" /><button className="w-full rounded-lg bg-[#7A1F33] py-3 text-sm font-bold text-white">Create vendor account</button></form></section><section><div className="divide-y divide-slate-100">{booths.map((booth) => <article key={booth.id} className="flex flex-wrap items-center gap-3 px-1 py-4"><div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100"><Building2 size={18} /></div><div className="min-w-0 flex-1"><p className="font-bold">{booth.business_name}</p><p className="text-xs text-slate-500">{booth.username || booth.phone} · {booth.status}</p></div>{booth.status !== "approved" && <button onClick={() => onStatus(booth.id, "approved")} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white">Approve</button>}<button onClick={() => onStatus(booth.id, "rejected")} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700">Reject</button></article>)}</div></section></div>;
}

function OrderPanel({ orders, onStatus }: { orders: Order[]; onStatus: (id: string, status: "Approved" | "Ready for Delivery" | "Delivering" | "Completed" | "Cancelled") => void }) {
    const [filter, setFilter] = useState("All");
    const [search, setSearch] = useState("");
    const filters = ["All", "Pending", "Approved", "Ready for Delivery", "Delivering", "Completed", "Cancelled"];
    const filtered = orders
        .filter((order) => filter === "All" || (order.status || "Pending") === filter)
        .filter((order) => `${order.tracking_number} ${order.full_name}`.toLowerCase().includes(search.toLowerCase()));

    return (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div><h2 className="text-2xl font-black">Orders</h2><p className="mt-1 text-sm text-slate-500">Review payments and move orders through fulfilment.</p></div>
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tracking or customer" className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm sm:w-72" />
            </div>
            <div className="mb-4 flex flex-wrap gap-2">{filters.map((status) => <button key={status} onClick={() => setFilter(status)} className={`rounded-full px-3 py-2 text-xs font-bold ${filter === status ? "bg-[#7A1F33] text-white" : "border border-slate-200 bg-white text-slate-600"}`}>{status}</button>)}</div>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                {filtered.map((order) => {
                    const status = order.status || "Pending";
                    return (
                        <article key={order.id} className="border-b border-slate-100 p-5 last:border-0">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div className="flex gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><ShoppingBag size={19} /></div><div><p className="font-black">{order.tracking_number}</p><p className="mt-1 text-sm text-slate-600">{order.full_name} · {order.phone || "No phone"}</p><p className="mt-1 text-xs text-slate-400">{order.created_at ? new Date(order.created_at).toLocaleString("en-GH") : ""}</p></div></div>
                                <div className="text-right"><p className="font-black">{formatCurrency(order.total)}</p><p className="mt-1 text-xs text-slate-500">{order.payment_method || "cod"} · {order.delivery_method === "pickup" ? "Pickup" : "Door delivery"}</p></div>
                            </div>
                            <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_auto]">
                                <div className="rounded-lg bg-slate-50 p-3 text-sm"><p className="font-bold">Delivery address</p><p className="mt-1 text-slate-600">{order.address || "No address"}, {order.city || ""}</p>{order.items?.length ? <p className="mt-2 text-xs text-slate-500">{order.items.map((item) => `${item.quantity}× ${item.name}`).join(" · ")}</p> : null}</div>
                                <div className="flex flex-wrap items-center gap-2 lg:max-w-lg lg:justify-end">
                                    <span className="mr-1 rounded-full bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700">{status}</span>
                                    {status === "Pending" && <button onClick={() => onStatus(order.id, "Approved")} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white">Approve</button>}
                                    {status === "Approved" && <button onClick={() => onStatus(order.id, "Ready for Delivery")} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white">✓ Done / Ready</button>}
                                    {status === "Ready for Delivery" && <button onClick={() => onStatus(order.id, "Delivering")} className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-bold text-white">Handed to Delivery</button>}
                                    {status === "Delivering" && <button onClick={() => onStatus(order.id, "Completed")} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white">Complete</button>}
                                    {status !== "Completed" && status !== "Cancelled" && <button onClick={() => onStatus(order.id, "Cancelled")} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">Cancel</button>}
                                </div>
                            </div>
                        </article>
                    );
                })}
                {!filtered.length && <div className="p-12 text-center text-sm text-slate-500">No orders found.</div>}
            </div>
        </div>
    );
}
