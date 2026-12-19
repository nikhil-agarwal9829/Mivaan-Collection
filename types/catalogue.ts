export type ProductAvailability = "available" | "out_of_stock";

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  images: string[];
  mainImage: string;
  price: number;
  originalPrice: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  sizes: string[];
  colours: string[];
  availability: ProductAvailability;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductsFile {
  products: Product[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  createdAt: string;
}

export interface CategoriesFile {
  categories: Category[];
}

export interface SiteSettings {
  brandName: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImage: string;
  aboutText: string;
  contactAddress: string;
  contactEmail: string;
  instagramUrl: string;
  facebookUrl: string;
  updatedAt: string;
}

export interface PublicConfig {
  whatsappNumber: string;
  siteUrl: string;
}

export interface DashboardStats {
  totalProducts: number;
  totalCategories: number;
  activeCategories: number;
  availableProducts: number;
  outOfStockProducts: number;
  featuredProducts: number;
  recentProducts: Product[];
}
