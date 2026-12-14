"use client";

import { usePathname } from "next/navigation";

export default function SiteFooter() {
    const pathname = usePathname();
    if (pathname?.startsWith("/admin") || pathname?.startsWith("/vendor")) return null;

    return (
        <footer className="mt-10 bg-[#2d2d2d] px-6 py-8 text-sm text-gray-300">
            <div className="mx-auto flex max-w-[1380px] flex-col justify-between gap-4 sm:flex-row">
                <span className="text-lg font-black text-white">SHOPHUB</span>
                <span>© 2026 ShopHub Marketplace</span>
            </div>
        </footer>
    );
}
