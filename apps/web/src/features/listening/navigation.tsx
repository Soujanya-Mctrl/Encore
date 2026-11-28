"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, Library, Search, UserRound } from "lucide-react";

export function ListeningNavigation({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const links = [
    { label: "Home", href: "/", icon: House },
    { label: "Search", href: "/discover", icon: Search },
    { label: "Library", href: "/library", icon: Library },
    { label: "Profile", href: signedIn ? "/profile" : "/login", icon: UserRound },
  ];
  return (
    <nav className="listening-nav" aria-label="Listening navigation">
      {links.map(({ label, href, icon: Icon }) => (
        <Link key={label} href={href} aria-current={pathname === href ? "page" : undefined}>
          <Icon size={21} aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
