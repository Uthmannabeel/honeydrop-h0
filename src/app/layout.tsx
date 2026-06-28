import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Honeydrop — Leak Tripwires",
  description:
    "Plant invisible tripwires in your own documents, repos, and credentials. The moment one is opened, Honeydrop tells you where, when, and on what device — so you know the instant your data leaks.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
