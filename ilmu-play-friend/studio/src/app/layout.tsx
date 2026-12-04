import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ILMUplay — Play. Debug. Learn. Repeat.",
  description:
    "Learn programming by playing games, finding bugs, and fixing real code. Built for young coders aged 9-15.",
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
