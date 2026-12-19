import type { Product } from "@/types/catalogue";

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatProductPrice(product: Pick<Product, "price" | "minPrice" | "maxPrice">): string {
  if (
    product.minPrice !== null &&
    product.maxPrice !== null &&
    product.maxPrice > product.minPrice
  ) {
    return `${formatINR(product.minPrice)} – ${formatINR(product.maxPrice)}`;
  }
  return formatINR(product.price);
}

export function discountPercent(price: number, originalPrice: number | null): number | null {
  if (!originalPrice || originalPrice <= price) return null;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}
