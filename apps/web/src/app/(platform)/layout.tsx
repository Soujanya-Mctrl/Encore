import type { ReactNode } from "react";
import Link from "next/link";
import { AudioLines, ArrowUpRight, Search } from "lucide-react";
import { PreviewProvider } from "@/features/player/player";
import { ListeningNavigation } from "@/features/listening/navigation";
import { getAuthenticatedUser } from "@/server/request-context";
import "./listening.css";

export default async function PlatformLayout({ children }: { children: ReactNode }) {
  const user = await getAuthenticatedUser().catch(() => null);
  const studioHref = !user ? "/login" : user.roles.includes("artist") ? "/studio/dashboard" : "/onboarding?journey=artist";
  return (
    <div className="listening-shell">
      <header className="listening-top">
        <Link href="/" className="listening-brand" aria-label="Encore home"><AudioLines size={25} /> encore<span>.</span></Link>
        <div className="listening-top-links">
          <Link href="/discover" className="listening-icon" aria-label="Search music"><Search size={20} /></Link>
          <Link href={studioHref} className="listening-studio">Artist Studio <ArrowUpRight size={15} /></Link>
        </div>
      </header>
      <div className="listening-workspace">
        <PreviewProvider><div className="listening-content">{children}</div></PreviewProvider>
      </div>
      <ListeningNavigation signedIn={Boolean(user)} />
    </div>
  );
}
