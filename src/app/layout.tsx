import './courses/learning.css';
import './auth-styles.css';
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rechobothworld Limited | Learn, Grow, Achieve",
  description: "Professional learning, business growth insights and verified opportunities from Rechobothworld Limited."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

