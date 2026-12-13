import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "MediMind AI | Hospital Operations",
  description: "A privacy-first, human-supervised hospital operations platform.",
  robots: { index: false, follow: false }
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
