/** Personal settings, from environment variables (see .env.example). Read on each call, never at build time. */
export function config() {
  return {
    kitchenName: process.env.KITCHEN_NAME || "My Kitchen",
    storeName: process.env.STORE_NAME || "Safeway",
    /** Where an assistant reaches the kitchen from outside, if that's set up. */
    assistantUrl: process.env.ASSISTANT_URL ? new URL(process.env.ASSISTANT_URL).origin : undefined,
  };
}
