import { CatalogQuerySchema, DirectSupportIntentInputSchema } from "@encore/contracts";
import { z } from "zod";
import { authJson, guardBrowserAuthWrite } from "@/server/browser-auth-request";
import { catalog } from "@/server/catalog";
import { discoveryTracks, searchDiscovery } from "@/server/discovery";
import { requireAuthenticatedUser } from "@/server/request-context";

const inputSchema = z.discriminatedUnion("tool", [
  z.object({ tool: z.literal("search_tracks"), input: CatalogQuerySchema.pick({
    q: true, origin: true, evidence: true, genre: true,
  }).strict() }).strict(),
  z.object({ tool: z.literal("get_passport"), input: z.object({ trackId: z.string().uuid() }).strict() }).strict(),
  z.object({ tool: z.literal("propose_support_intent"), input: DirectSupportIntentInputSchema.pick({
    amountSmallestUnits: true,
  }).extend({ trackId: z.string().uuid() }).strict() }).strict(),
]);

export async function POST(request: Request) {
  const rejected = guardBrowserAuthWrite(request);
  if (rejected) return rejected;
  const auth = await requireAuthenticatedUser();
  if (auth.errorResponse) return auth.errorResponse;
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return authJson({ error: "Invalid voice tool parameters." }, 400);
  const action = parsed.data;

  try {
    if (action.tool === "search_tracks") {
      const { tracks } = await searchDiscovery({ ...action.input, page: 1 });
      return authJson({ tracks: tracks.slice(0, 5).map(({ id, title, artistName, manifest }) => ({
        id, title, artistName, origin: manifest.originCategory, evidenceStatus: manifest.evidenceStatus,
      })) });
    }

    const release = await catalog().repo.get(action.input.trackId);
    if (!release || release.status !== "published" || release.paused) {
      return authJson({ error: "Published track unavailable." }, 404);
    }
    const { manifest, manifestHash } = release;
    if (action.tool === "propose_support_intent") {
      return authJson({
        trackId: release.id,
        title: release.title,
        expectedVersion: manifest.version,
        expectedManifestHash: manifestHash,
        amountSmallestUnits: action.input.amountSmallestUnits,
      });
    }

    const [track] = await discoveryTracks([release]);
    return authJson({
      trackId: release.id, title: release.title, artistName: release.artistName,
      version: manifest.version, origin: manifest.originCategory, evidenceStatus: manifest.evidenceStatus,
      rightsStatus: manifest.rightsStatus, previewAllowed: track?.rights.preview ?? false,
      verification: manifest.provenance?.outcome ?? null,
    });
  } catch {
    return authJson({ error: "Voice tool temporarily unavailable. Use the catalog directly." }, 503);
  }
}
