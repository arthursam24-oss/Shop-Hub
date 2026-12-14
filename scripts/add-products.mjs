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

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
);

const { data: categories, error: categoryError } = await supabase.from("categories").select("id,slug");
if (categoryError) throw categoryError;

const categoryIds = Object.fromEntries(categories.map((category) => [category.slug, category.id]));

const products = [
    ["Logitech MX Master 3S", "logitech-mx-master-3s", "Precision wireless performance mouse.", 89.99, 109.99, 18, 75, 654, "Logitech", ["https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600"], 4.8, 2187, true, "electronics"],
    ["Amazon Kindle Paperwhite", "kindle-paperwhite", "Waterproof 7-inch e-reader with warm light.", 149.99, 159.99, 6, 65, 734, "Amazon", ["https://images.unsplash.com/photo-1592496001020-d31bd830651f?w=600"], 4.7, 1564, false, "electronics"],
    ["Adidas Samba OG", "adidas-samba-og", "Classic leather sneakers for everyday style.", 99.99, 120, 17, 140, 976, "Adidas", ["https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600"], 4.7, 2843, true, "fashion"],
    ["Uniqlo Lightweight Jacket", "uniqlo-lightweight-jacket", "Packable everyday jacket for cool weather.", 59.99, 79.99, 25, 110, 512, "Uniqlo", ["https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600"], 4.5, 934, false, "fashion"],
    ["Google Pixel 8", "google-pixel-8", "Compact flagship phone with AI photography.", 699, 799, 13, 45, 287, "Google", ["https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600"], 4.7, 1145, true, "phones-tablets"],
    ["Samsung Galaxy Tab S9", "samsung-galaxy-tab-s9", "Premium Android tablet with AMOLED display.", 649, 749, 13, 38, 342, "Samsung", ["https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600"], 4.8, 1287, false, "phones-tablets"],
    ["Standing Desk Converter", "standing-desk-converter", "Adjustable sit-to-stand workstation.", 189.99, 249.99, 24, 34, 221, "FlexiSpot", ["https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=600"], 4.6, 785, false, "home-office"],
    ["Philips Air Fryer XXL", "philips-air-fryer-xxl", "Large-capacity air fryer for family meals.", 229.99, 299.99, 23, 42, 689, "Philips", ["https://images.unsplash.com/photo-1585515320310-259814833e62?w=600"], 4.8, 3421, true, "home-office"],
    ["Neutrogena Hydro Boost", "neutrogena-hydro-boost-gel", "Light gel moisturizer with hyaluronic acid.", 22.99, 29.99, 23, 220, 1897, "Neutrogena", ["https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=600"], 4.7, 6543, false, "health-beauty"],
    ["Dyson Supersonic Hair Dryer", "dyson-supersonic-hair-dryer", "Fast hair drying with heat protection.", 399.99, 499.99, 20, 22, 312, "Dyson", ["https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=600"], 4.8, 1678, true, "health-beauty"],
    ["Organic Rolled Oats", "organic-rolled-oats-1kg", "Wholegrain oats for porridge and smoothies.", 8.99, 11.99, 25, 280, 1456, "Nature Valley", ["https://images.unsplash.com/photo-1517673132405-a56a62b18caf?w=600"], 4.6, 2789, false, "groceries"],
    ["Italian Pasta Selection", "italian-pasta-selection", "Premium durum wheat pasta assortment.", 14.99, 19.99, 25, 175, 923, "Barilla", ["https://images.unsplash.com/photo-1551462147-ff29053bfc14?w=600"], 4.7, 1987, false, "groceries"]
].map((product) => ({
    name: product[0], slug: product[1], description: product[2], price: product[3],
    original_price: product[4], discount: product[5], stock: product[6], sold: product[7],
    brand: product[8], images: product[9], rating: product[10], review_count: product[11],
    is_flash_sale: product[12], category_id: categoryIds[product[13]], specifications: {}, sizes: [], colors: [],
}));

const { data, error } = await supabase
    .from("products")
    .upsert(products, { onConflict: "slug", ignoreDuplicates: false })
    .select("id");

if (error) throw error;
console.log(`Added or updated ${data.length} products.`);
