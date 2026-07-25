import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LeadPilot — Lead Management Platform",
  description:
    "A modern CRM lead management platform for sales teams. Track leads, manage pipelines, and collaborate with your team.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
