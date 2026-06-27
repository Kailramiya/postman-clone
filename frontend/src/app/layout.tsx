import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "API Client — Postman Clone",
  description:
    "A Postman-style API client. Build, send, and inspect real HTTP requests.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
