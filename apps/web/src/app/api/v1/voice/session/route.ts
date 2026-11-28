import { authJson, guardBrowserAuthWrite } from "@/server/browser-auth-request";
import { requireAuthenticatedUser } from "@/server/request-context";

const issuance = new Map<string, number>();

export async function POST(request: Request) {
  const rejected = guardBrowserAuthWrite(request);
  if (rejected) return rejected;
  const auth = await requireAuthenticatedUser();
  if (auth.errorResponse) return auth.errorResponse;

  const key = process.env.ELEVENLABS_API_KEY;
  const agent = process.env.ELEVENLABS_AGENT_ID;
  if (!key || !agent) return authJson({ error: "Voice discovery is unavailable." }, 503);

  const now = Date.now();
  for (const [userId, expires] of issuance) {
    if (expires <= now) issuance.delete(userId);
  }
  if (issuance.has(auth.user.id) || issuance.size >= 1000) {
    return authJson({ error: "Wait before starting another voice session." }, 429);
  }
  issuance.set(auth.user.id, now + 30_000);

  try {
    const url = new URL("https://api.elevenlabs.io/v1/convai/conversation/get-signed-url");
    url.searchParams.set("agent_id", agent);
    const response = await fetch(url, {
      headers: { "xi-api-key": key },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) {
      const { signed_url: signedUrl } = await response.json();
      const connection = new URL(signedUrl);
      if (connection.protocol === "wss:" && connection.hostname === "api.elevenlabs.io") {
        return authJson({ signedUrl });
      }
    }
  } catch {
    // Keep provider responses and signed connection URLs out of error output.
  }
  issuance.delete(auth.user.id);
  return authJson({ error: "Could not start the voice session." }, 502);
}
