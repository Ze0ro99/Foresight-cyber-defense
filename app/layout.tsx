import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Foresight Cyber Defense", description: "Defensive vulnerability intelligence, PQC readiness and reviewed hosting" };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) { return <html lang="en"><body>{children}</body></html>; }
