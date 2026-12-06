import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ILMUplay Studio — Interactive Debugging Platform",
  description:
    "ILMUplay Studio is a hands-on debugging platform for young coders aged 9-15. Pair your console, inspect live bugs, and patch real games with Block Coding, JavaScript, and ILMU Mentor.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
