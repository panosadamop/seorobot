"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

interface NavItem {
  label: string;
  href: string;
}
interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV: NavGroup[] = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", href: "/" }],
  },
  {
    title: "Projects",
    items: [
      { label: "Site Audit", href: "/site-audit" },
      { label: "Position Tracking", href: "/position-tracking" },
      { label: "On Page SEO Checker", href: "/on-page-checker" },
      { label: "Organic Traffic Insights", href: "/traffic-insights" },
    ],
  },
  {
    title: "Competitive Research",
    items: [
      { label: "Domain Overview", href: "/domain-overview" },
      { label: "Organic Rankings", href: "/organic-research" },
      { label: "Top Pages", href: "/top-pages" },
      { label: "Compare Domains", href: "/compare-domains" },
      { label: "Keyword Gap", href: "/keyword-gap" },
      { label: "Backlink Gap", href: "/backlink-gap" },
    ],
  },
  {
    title: "Keyword Research",
    items: [
      { label: "Keyword Overview", href: "/keyword-overview" },
      { label: "Keyword Magic Tool", href: "/keyword-magic" },
      { label: "Keyword Strategy Builder", href: "/keyword-strategy" },
    ],
  },
  {
    title: "Content",
    items: [
      { label: "SEO Writing Assistant", href: "/writing-assistant" },
      { label: "Topic Research", href: "/topic-research" },
    ],
  },
  {
    title: "Link Building",
    items: [
      { label: "Link Building", href: "/link-building" },
      { label: "Referring Domains", href: "/referring-domains" },
      { label: "Backlink Audit", href: "/backlink-audit" },
    ],
  },
  {
    title: "Toolbox",
    items: [
      { label: "Sensor", href: "/sensor" },
      { label: "SEOquake", href: "/seoquake" },
      { label: "Semrush Rank", href: "/rank" },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  return (
    <>
      {/* Mobile toggle */}
      <button
        className="fixed left-3 top-3 z-30 rounded-lg border border-slate-200 bg-white p-2 text-slate-600 shadow-sm lg:hidden"
        onClick={() => setOpen((o) => !o)}
        aria-label="Toggle navigation"
      >
        ☰
      </button>

      {open && <div className="fixed inset-0 z-20 bg-black/20 lg:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed z-20 h-screen w-64 shrink-0 overflow-y-auto border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-slate-100 bg-white px-4 py-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 text-lg font-bold text-white">
            S
          </span>
          <div>
            <div className="text-sm font-semibold text-slate-900">SeoRobot</div>
            <div className="text-[10px] uppercase tracking-wide text-slate-400">marketing suite</div>
          </div>
        </div>

        <nav className="px-3 py-3" onClick={() => setOpen(false)}>
          {NAV.map((group) => (
            <div key={group.title} className="mb-4">
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {group.title}
              </div>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`block rounded-lg px-3 py-1.5 text-sm transition ${
                        isActive(item.href)
                          ? "bg-brand-50 font-medium text-brand-700"
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
