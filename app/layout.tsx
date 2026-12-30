import type { Metadata, Viewport } from "next";
import { Fraunces, Geist } from "next/font/google";
import { TabBar } from "@/components/tab-bar";
import { config } from "@/lib/config";
import "./globals.css";

// Geist for the interface, Fraunces for names and notes.
const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["SOFT", "WONK", "opsz"], variable: "--font-fraunces" });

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
    <html lang="en" className={`${geist.variable} ${fraunces.variable} antialiased`}>
      <body className="font-sans">
        <div className="mx-auto flex min-h-dvh max-w-lg flex-col pt-[env(safe-area-inset-top)]">
          <main className="flex flex-1 flex-col px-6 pt-1.5 pb-5">{children}</main>
          <TabBar />
        </div>
      </body>
    </html>
  );
}
