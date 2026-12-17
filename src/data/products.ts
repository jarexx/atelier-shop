import { getCollection, type CollectionEntry } from "astro:content";

type ProductEntry = CollectionEntry<"products">;
export type Product = ProductEntry["data"] & { slug: string; description: string };

function slugFromEntry(entry: ProductEntry): string {
  return entry.id.replace(/\.(md|mdx)$/, "");
}

function descriptionFromEntry(entry: ProductEntry): string {
  return (entry.body ?? "").trim().replace(/\s+/g, " ");
}

function byOrderThenName(a: Product, b: Product): number {
  return a.order - b.order || a.name.localeCompare(b.name);
}

export async function getProducts(): Promise<Product[]> {
  const entries = await getCollection("products");
  return entries
    .map((entry: ProductEntry) => ({
      slug: slugFromEntry(entry),
      description: descriptionFromEntry(entry),
      ...entry.data,
    }))
    .sort(byOrderThenName);
}

export async function getProduct(slug: string): Promise<Product | undefined> {
  const products = await getProducts();
  return products.find((product) => product.slug === slug);
}

export function getRelated(products: Product[], slug: string, limit = 3): Product[] {
  const current = products.find((product) => product.slug === slug);
  
  // Filter out the current product and any Private Collection drawings
  const candidates = products.filter(
    (product) => product.slug !== slug && product.leadTime !== "Private Collection"
  );

  if (!current) return candidates.slice(0, limit);

  return candidates
    .sort((a, b) => {
      const aScore = a.category === current.category ? -1 : 1;
      const bScore = b.category === current.category ? -1 : 1;
      return aScore - bScore || byOrderThenName(a, b);
    })
    .slice(0, limit);
}

export function getProductFilters(products: Product[]): {
  categories: string[];
  materials: string[];
} {
  const categories = [...new Set(products.map((product) => product.category))];
  const materials = [...new Set(products.flatMap((product) =>
    product.material ? product.material.split(",").map((s) => s.trim()) : []
  ))];
  return {
    categories,
    materials,
  };
}

export const SHOP_LOCALE = "pl-PL";
export const SHOP_CURRENCY = "PLN";

export function formatPrice(value: number): string {
  return new Intl.NumberFormat(SHOP_LOCALE, {
    style: "currency",
    currency: SHOP_CURRENCY,
    maximumFractionDigits: 0,
  }).format(value);
}

export function isPrivateCollection(product: Pick<Product, "leadTime">): boolean {
  return product.leadTime === "Private Collection";
}

export function formatArtworkAlt(product: Pick<Product, "name" | "material">): string {
  const details = product.material ? ` — rysunek (${product.material})` : " — oryginalny rysunek 1/1";
  return `${product.name}${details}, Jarek Sikorski Art`;
}

export function getProductCollections(products: Product[]): string[] {
  const preferredOrder = ["The Silhouette", "The Human", "The Horizon"];
  const unique = [...new Set(products.map((product) => product.collection).filter(Boolean))];
  return unique.sort((a, b) => {
    const ai = preferredOrder.indexOf(a);
    const bi = preferredOrder.indexOf(b);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return a.localeCompare(b);
  });
}

export function productForJson(product: Product) {
  return {
    slug: product.slug,
    name: product.name,
    collection: product.collection,
    category: product.category,
    material: product.material,
    price: product.price,
    shortDescription: product.shortDescription,
    description: product.description,
    dimensions: product.dimensions,
    finish: product.finish,
    leadTime: product.leadTime,
  };
}
