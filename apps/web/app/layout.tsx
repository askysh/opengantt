import type { Metadata } from "next";
import { AuthKitProvider } from "@workos-inc/authkit-nextjs/components";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenGantt",
  description: "Open-source portfolio Gantt planning with Google Sheets sync"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <AuthKitProvider>{children}</AuthKitProvider>
      </body>
    </html>
  );
}
