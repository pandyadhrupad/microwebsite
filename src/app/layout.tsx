import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PaperCard — Micro-Website & Digital Visiting Card Builder",
  description:
    "Combine a free-form artistic collage canvas with a crisp, interactive digital visiting card.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
