import type { Metadata } from "next";

import "@/app/globals.css";

export const metadata: Metadata = {
  title: "Phisherman",
  description: "Rule-first phishing detection for student-targeted scam emails."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

