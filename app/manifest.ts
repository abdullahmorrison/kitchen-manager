import type { MetadataRoute } from "next";
import { config } from "@/lib/config";

export const dynamic = "force-dynamic";

// Makes the app installable.
export default function manifest(): MetadataRoute.Manifest {
  return {
    // Fixed identity, so changing start_url later doesn't make phones see a different app.
    id: "/",
    name: config().kitchenName,
    short_name: "Kitchen",
    description: "Dishes, pantry and shopping list",
    start_url: "/menu",
    display: "standalone",
    background_color: "#141312",
    theme_color: "#141312",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
