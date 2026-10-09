import type { Metadata } from "next";
import "./globals.css";

import { TopBar } from "@/components/layout/top-bar";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { AuthProvider } from "@/features/auth/auth-context";

export const metadata: Metadata = {
  title: "Engineering Hub | Chuka University",
  description:
    "The digital community for engineering students at Chuka University.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-[#F5F8FC] text-[#172033] antialiased">
        <AuthProvider>
          <TopBar />
          <Header />
          {children}
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}