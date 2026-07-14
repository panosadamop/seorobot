import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";

export const metadata: Metadata = {
  title: "SeoRobot — SEO & Digital Marketing Suite",
  description: "Universal website crawler, technical SEO audit, and competitive research suite.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="flex min-h-screen">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 pt-14 lg:pt-8">{children}</main>
            <footer className="mx-auto w-full max-w-6xl px-6 py-8 text-xs text-slate-400">
              SeoRobot — SEO &amp; digital-marketing suite. Site Audit, On-Page Checker, and SEOquake
              analyze live pages; competitive-research, keyword, backlink, and rank tools use
              simulated demo data.
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
