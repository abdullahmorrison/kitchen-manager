import { config } from "./config";

/**
 * Looks a barcode up in Open Food Facts, a free, open database of groceries, and its sister for household goods.
 * Only the number is sent.
 */
export async function findProduct(code: string): Promise<{ name: string; brands?: string } | undefined> {
  const url = `${config().productsUrl}/api/v2/product/${code}?product_type=all&fields=product_name,product_name_en,brands`;
  const answer = await fetch(url, { headers: { "User-Agent": "kitchen-manager/1.0" }, signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (answer.status === 404) return;
  if (!answer.ok) throw new Error(`The product database answered ${answer.status}`);
  const { product } = (await answer.json()) as { product?: Record<string, unknown> };
  const text = (key: string) => (typeof product?.[key] === "string" ? (product[key] as string).trim() : "");
  const name = text("product_name_en") || text("product_name");
  return name ? { name, brands: text("brands") } : undefined;
}
