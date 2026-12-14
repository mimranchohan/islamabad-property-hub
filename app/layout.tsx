import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Providers from "./providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Direct Deal Real Estate | Islamabad Property Hub",
  description:
    "Luxury real estate advisory & private property inventory platform in Islamabad, Pakistan — Buy, Sell, Rent & Invest.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" style={{ width: "100%", overflowX: "hidden" }}>
      <body className={inter.className} style={{ width: "100%", overflowX: "hidden" }}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
