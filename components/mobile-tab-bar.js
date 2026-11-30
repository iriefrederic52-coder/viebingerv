"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/icons";

function isActive(pathname, item) {
  const matches = item.match || [item.href];
  return matches.some((href) => {
    if (href === "/") return pathname === "/";
    if (item.exact && href === item.href) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  });
}

export default function MobileTabBar({ items, label = "Navigation rapide" }) {
  const pathname = usePathname() || "/";

  return (
    <nav className="mobile-tabbar" aria-label={label}>
      {items.map((item) => {
        const active = isActive(pathname, item);
        const badge = Number(item.badge) || 0;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`mobile-tab${active ? " is-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <span className="mobile-tab-icon">
              <Icon name={item.icon} size={21} />
              {badge > 0 ? (
                <span className="mobile-tab-badge" aria-label={`${badge} non lues`}>
                  {badge > 9 ? "9+" : badge}
                </span>
              ) : null}
            </span>
            <span className="mobile-tab-label">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
