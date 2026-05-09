import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ProductDrop — Winner-Vision for Dropshippers",
  description:
    "Validate dropshipping products instantly. ProductDrop analyzes any product image or URL and returns a 1-100 winner score using the Value-First framework.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
