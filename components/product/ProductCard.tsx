"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Heart, ShoppingCart, Star } from "lucide-react";
import { useStore } from "@/lib/store";
import { formatCurrency } from "@/lib/format";
import { useAuth } from "@/components/layout/AuthProvider";
import { parseJsonArray } from "@/lib/json";

export type ProductCardData = {
    id: string; name: string; slug: string; price: number; originalPrice?: number; original_price?: number;
    discount: number; rating: number; reviewCount?: number; review_count?: number; images: unknown; stock: number;
    vendor_id?: string; booth?: { business_name?: string; slug?: string }; vendor_booth?: { business_name?: string; slug?: string };
};

export default function ProductCard({ product }: { product: ProductCardData }) {
    const addToCart = useStore((state) => state.addToCart);
    const toggleWishlist = useStore((state) => state.toggleWishlist);
    const wishlist = useStore((state) => state.wishlist);
    const images = parseJsonArray(product.images);
    const router = useRouter();
    const { user, loading } = useAuth();

    function add() {
        if (product.stock <= 0) {
            toast.error("This item is out of stock");
            return;
        }
        if (!loading && !user) {
            router.push(`/account?mode=signup&next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
            toast("Sign in or create an account to add items");
            return;
        }
        if (loading) return;
        addToCart({ id: product.id, name: product.name, slug: product.slug, price: product.price, image: images[0] || "" });
        toast.success("Added to cart");
    }

    return (
        <article className="group relative rounded-lg bg-white p-2 shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:p-3">
            <button onClick={() => toggleWishlist(product.id)} aria-label="Toggle wishlist" className="absolute right-3 top-3 z-10 rounded-full bg-white p-1.5 shadow">
                <Heart size={18} className={wishlist.includes(product.id) ? "fill-red-500 text-red-500" : "text-gray-500"} />
            </button>
            {product.discount > 0 && <span className="absolute left-2 top-2 z-10 rounded bg-[#7A1F33] px-2 py-1 text-xs font-bold text-white">-{product.discount}%</span>}
            <Link href={`/products/${product.slug}`} className="block">
                <div className="aspect-square overflow-hidden rounded-md bg-gray-100">
                    <img src={images[0] || ""} alt={product.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                </div>
                <h3 className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-gray-800">{product.name}</h3>
            </Link>
            <div className="mt-2 flex flex-col gap-2 sm:mt-1 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                    <p className="font-bold text-gray-900">{formatCurrency(product.price)}</p>
                    {Number(product.originalPrice ?? product.original_price ?? 0) > Number(product.price) && <p className="text-xs text-gray-400 line-through">{formatCurrency(Number(product.originalPrice ?? product.original_price))}</p>}
                    <div className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                        <Star size={13} className="fill-[#E9B872] text-[#E9B872]" /><span>{product.rating}</span><span>({product.reviewCount ?? product.review_count ?? 0})</span>
                    </div>
                </div>
                <button
                    onClick={add}
                    disabled={product.stock <= 0}
                    aria-label={product.stock <= 0 ? `${product.name} is out of stock` : `Add ${product.name} to cart`}
                    className="flex w-full shrink-0 items-center justify-center rounded-md bg-[#7A1F33] px-2 py-2 text-xs font-bold text-white transition hover:bg-[#5C1727] disabled:cursor-not-allowed disabled:bg-gray-300 sm:w-auto sm:px-3 sm:text-sm"
                >
                    <ShoppingCart size={15} className="mr-1" />
                    <span>{product.stock <= 0 ? "Out of Stock" : "Add to Cart"}</span>
                </button>
            </div>
            {(product.booth || product.vendor_booth) && <Link href={`/booths/${(product.booth || product.vendor_booth)?.slug}`} className="mt-1 block truncate text-xs font-bold text-[#7A1F33] hover:underline">Sold by {(product.booth || product.vendor_booth)?.business_name}</Link>}
        </article>
    );
}
