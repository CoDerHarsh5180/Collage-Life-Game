import type { Metadata } from "next";
import { Pixelify_Sans, Silkscreen, VT323 } from "next/font/google";
import "./globals.css";

const body = Pixelify_Sans({ variable: "--ff-body", subsets: ["latin"] });
const display = Silkscreen({ variable: "--ff-display", subsets: ["latin"], weight: ["400", "700"] });
const num = VT323({ variable: "--ff-num", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "One More Tab: College Life",
  description: "Juggle lectures, assignments, your phone and your body before burnout hits.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} ${num.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
