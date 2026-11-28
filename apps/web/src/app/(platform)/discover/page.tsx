import Link from "next/link";
import { Search } from "lucide-react";
import { VoiceDiscovery } from "@/features/voice/voice-discovery";
import { getAuthenticatedUser } from "@/server/request-context";
import { searchDiscovery } from "@/server/discovery";
import { CatalogList, TrackList } from "@/features/listening/track-list";
import { samples } from "@/features/listening/tracks";
import { CatalogQuerySchema, EVIDENCE_STATUSES, ORIGIN_CATEGORIES } from "@encore/contracts";

export const dynamic = "force-dynamic";
const readable = (value: string) => value.toLowerCase().replaceAll("_", " ");

export default async function Discover({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const raw = await searchParams;
  const parsed = CatalogQuerySchema.safeParse(Object.fromEntries(Object.entries(raw).filter(([, value]) => value !== "")));
  const query = parsed.success ? parsed.data : { q: "", page: 1 };
  const sampleMatches = query.page === 1 && !query.evidence && (!query.origin || query.origin === "AI_GENERATED")
    ? samples.filter((track) =>
      [track.title, track.artist, track.genre].join(" ").toLowerCase().includes(query.q.toLowerCase()) &&
      (!query.genre || track.genre.toLowerCase() === query.genre.toLowerCase()))
    : [];
  const [result, user] = await Promise.all([
    searchDiscovery(query).catch(() => null),
    getAuthenticatedUser().catch(() => null),
  ]);
  return (
    <main>
      <div className="listening-welcome">
        <h1>Discover Music</h1>
        <p>Find releases and explore the stories in their Music Passports.</p>
      </div>
      <form className="listening-search" action="/discover">
        <div className="listening-search-main">
          <label><span className="sr-only">Search tracks</span><Search size={20} /><input name="q" defaultValue={query.q} placeholder="Title, artist, genre…" /></label>
          <button type="submit">Search</button>
        </div>
        <div className="listening-search-options">
          <select aria-label="Creative origin" name="origin" defaultValue={query.origin ?? ""}>
            <option value="">All creative origins</option>
            {ORIGIN_CATEGORIES.map((origin) => <option key={origin} value={origin}>{readable(origin)}</option>)}
          </select>
          <select aria-label="Evidence status" name="evidence" defaultValue={query.evidence ?? ""}>
            <option value="">All evidence statuses</option>
            {EVIDENCE_STATUSES.map((status) => <option key={status} value={status}>{readable(status)}</option>)}
          </select>
          <input aria-label="Genre" name="genre" defaultValue={query.genre} placeholder="Genre" />
        </div>
      </form>
      {user && process.env.ELEVENLABS_AGENT_ID && <VoiceDiscovery />}
      {sampleMatches.length > 0 && <section className="listening-section" aria-labelledby="sample-results">
        <div className="listening-section-head"><h2 id="sample-results">Encore Sessions</h2><span>AI-generated samples</span></div>
        <TrackList tracks={sampleMatches} />
      </section>}
      {!result ? <p role="alert" className="listening-muted">Catalog is temporarily unavailable. Please try again.</p> : (
        <section className="listening-section" aria-labelledby="results-title">
          <div className="listening-section-head"><h2 id="results-title">Results</h2><span aria-live="polite">{result.total} tracks</span></div>
          {result.tracks.length ? <CatalogList tracks={result.tracks} /> : <p className="listening-muted">No published tracks match these filters.</p>}
          <div className="listening-pagination">
            {query.page > 1 && <Link href={`?${new URLSearchParams({ ...raw, page: String(query.page - 1) })}`}>Previous</Link>}
            {result.total > query.page * 12 && <Link href={`?${new URLSearchParams({ ...raw, page: String(query.page + 1) })}`}>Next</Link>}
          </div>
        </section>
      )}
    </main>
  );
}
