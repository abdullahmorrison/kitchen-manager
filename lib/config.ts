/** Personal settings, from environment variables (see .env.example). Read on each call, never at build time. */
export function config() {
  const origin = (url: string | undefined) => (url ? new URL(url).origin : undefined);
  return {
    kitchenName: process.env.KITCHEN_NAME || "My Kitchen",
    storeName: process.env.STORE_NAME || "Safeway",
    /** Where guests find the menu on the home Wi-Fi, if that's set up. */
    guestsUrl: origin(process.env.GUESTS_URL),
    /** Where the app itself is, for sharing. */
    appUrl: origin(process.env.APP_URL),
    /** Where scanned barcodes are looked up. */
    productsUrl: origin(process.env.PRODUCTS_URL) ?? "https://world.openfoodfacts.org",
    /** Where an assistant reaches the kitchen from outside, if that's set up. */
    assistantUrl: origin(process.env.ASSISTANT_URL),
  };
}
