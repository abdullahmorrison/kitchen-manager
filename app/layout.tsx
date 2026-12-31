import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Noto_Emoji } from "next/font/google";
import { Live } from "@/components/live";
import { config } from "@/lib/config";
import { door } from "@/lib/doors";
import "./globals.css";

// Geist for the interface, Fraunces for names and notes.
const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["SOFT", "WONK", "opsz"], variable: "--font-fraunces" });
// One-color emoji for pantry items. Only the pages that show them load it.
const emoji = Noto_Emoji({ subsets: ["emoji"], variable: "--font-noto-emoji", preload: false });

// Everything on screen depends on the kitchen's settings and what's in it right now.
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return {
    title: config().kitchenName,
    description: "Dishes, pantry and shopping list",
    appleWebApp: { capable: true, title: "Kitchen", statusBarStyle: "black-translucent" },
  };
}

export const viewport: Viewport = { themeColor: "#141312", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${fraunces.variable} ${emoji.variable} antialiased`}>
      <body className="font-sans">
        <div className="mx-auto flex min-h-dvh max-w-lg flex-col pt-[env(safe-area-inset-top)]">
          {children}
          {door() === "home" && <Live />}
        </div>
      </body>
    </html>
  );
}
