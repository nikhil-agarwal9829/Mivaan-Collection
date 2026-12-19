import { formatProductPrice } from "@/lib/format";
import type { Product } from "@/types/catalogue";

export function sanitizeWhatsappNumber(raw?: string): string {
  return (raw || "").replace(/\D/g, "");
}

export function buildGeneralWhatsappUrl(whatsappNumber: string, customText?: string): string {
  const digits = sanitizeWhatsappNumber(whatsappNumber);
  const message =
    customText ||
    "Hello Mivaan Collection!\n\nI would like to explore your clothing collection and enquire about placing an order.";
  const encoded = encodeURIComponent(message);
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function buildProductWhatsappUrl(
  whatsappNumber: string,
  product: Pick<Product, "name" | "price" | "minPrice" | "maxPrice">,
  categoryName: string,
  selectedSize?: string,
  selectedColour?: string
): string {
  const digits = sanitizeWhatsappNumber(whatsappNumber);
  const priceText = formatProductPrice(product);

  const lines = [
    "Hello Mivaan Collection!",
    "",
    "I am interested in this product.",
    "",
    `Product: ${product.name}`,
    `Price: ${priceText}`,
    `Category: ${categoryName}`,
  ];

  if (selectedSize) {
    lines.push(`Preferred Size: ${selectedSize}`);
  }
  if (selectedColour) {
    lines.push(`Preferred Colour: ${selectedColour}`);
  }

  lines.push("", "Please share more details.");

  const encoded = encodeURIComponent(lines.join("\n"));
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
