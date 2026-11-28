import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CatalogList, TrackList } from "@/features/listening/track-list";
import { samples } from "@/features/listening/tracks";
import { ListenButton } from "@/features/player/player";
import { searchDiscovery } from "@/server/discovery";

export const dynamic = "force-dynamic";

const filters = [
  { label: "All music", href: "/" },
  { label: "Human-created", href: "/discover?origin=HUMAN_CREATED" },
  { label: "AI-assisted", href: "/discover?origin=AI_ASSISTED" },
  { label: "AI-generated", href: "/discover?origin=AI_GENERATED" },
];

export default async function HomePage() {
  const catalog = await searchDiscovery({ q: "", page: 1 }).catch(() => null);
  const featured = samples[1]!;
  return (
    <main className="listening-home">
      <div className="listening-welcome">
        <p className="listening-kicker"><span /> The listening room</p>
        <h1>Good to hear you.</h1>
        <p>Find something worth playing twice.</p>
      </div>
      <nav className="listening-filters" aria-label="Filter by creative origin">
        {filters.map(({ label, href }) => <Link key={label} href={href} aria-current={href === "/" ? "page" : undefined}>{label}</Link>)}
      </nav>
      <section aria-labelledby="featured-title">
        <div className="listening-section-head"><h2 id="featured-title">Curated for you</h2><span>Encore Sessions</span></div>
        <div className="listening-feature">
          <img src={featured.artwork} alt="" fetchPriority="high" />
          <div className="listening-feature-copy">
            <p>Featured track</p>
            <h3>Soft Circuit</h3>
            <p>A warm bassline for the late hours.</p>
            <ListenButton track={featured} queue={samples} className="listening-feature-play" />
          </div>
        </div>
      </section>
      <section className="listening-section" aria-labelledby="sessions-title">
        <div className="listening-section-head"><h2 id="sessions-title">Encore Sessions</h2><span>3 AI-generated tracks</span></div>
        <TrackList tracks={samples} />
      </section>
      <section className="listening-section" aria-labelledby="catalog-title">
        <div className="listening-section-head">
          <h2 id="catalog-title">From the catalog</h2>
          <Link href="/discover">Browse <ArrowRight size={15} /></Link>
        </div>
        {catalog?.tracks.length ? <CatalogList tracks={catalog.tracks.slice(0, 4)} /> :
          <p className="listening-muted">{catalog ? "Published releases will appear here." : "The catalog is temporarily unavailable."}</p>}
      </section>
    </main>
  );
}
