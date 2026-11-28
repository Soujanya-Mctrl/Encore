"use client";

import { useEffect, useRef, useState } from "react";
import type { Conversation } from "@elevenlabs/client";

interface SupportProposal {
  trackId: string;
  title: string;
  expectedVersion: number;
  expectedManifestHash: string;
  amountSmallestUnits: string;
}

async function post(path: string, body: unknown) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? "Request failed.");
  return result;
}

export function VoiceDiscovery() {
  const conversation = useRef<Conversation | null>(null);
  const mounted = useRef(true);
  const [state, setState] = useState<"idle" | "connecting" | "connected">("idle");
  const [message, setMessage] = useState("");
  const [proposal, setProposal] = useState<SupportProposal | null>(null);
  const [preparing, setPreparing] = useState(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      void conversation.current?.endSession();
    };
  }, []);

  async function toggle() {
    if (conversation.current) {
      await conversation.current.endSession();
      conversation.current = null;
      setState("idle");
      return;
    }
    setState("connecting");
    setMessage("");
    try {
      const [{ signedUrl }, { Conversation }] = await Promise.all([
        post("/api/v1/voice/session", {}),
        import("@elevenlabs/client"),
      ]);
      if (!mounted.current) return;
      const run = async (tool: string, input: unknown) => {
        try {
          return JSON.stringify(await post("/api/v1/voice/tools", { tool, input }));
        } catch (error) {
          return JSON.stringify({ error: (error as Error).message });
        }
      };
      const session = await Conversation.startSession({
        signedUrl,
        connectionType: "websocket",
        clientTools: {
          search_tracks: (input) => run("search_tracks", input),
          get_passport: (input) => run("get_passport", input),
          propose_support_intent: async (input) => {
            try {
              const draft = await post("/api/v1/voice/tools", { tool: "propose_support_intent", input });
              if (mounted.current) {
                setMessage("");
                setProposal(draft);
              }
              return "Proposal shown. The listener must review and prepare it. No transaction was submitted.";
            } catch (error) {
              return JSON.stringify({ error: (error as Error).message });
            }
          },
        },
        onDisconnect: () => {
          conversation.current = null;
          if (mounted.current) setState("idle");
        },
        onError: () => {
          if (mounted.current) setMessage("Voice connection interrupted.");
        },
      });
      if (!mounted.current) {
        await session.endSession();
        return;
      }
      conversation.current = session;
      setState("connected");
    } catch (error) {
      if (mounted.current) {
        setState("idle");
        setMessage((error as Error).message);
      }
    }
  }

  async function prepare() {
    if (!proposal || preparing) return;
    const { title: _title, ...body } = proposal;
    setPreparing(true);
    setMessage("");
    try {
      await post("/api/v1/support/intents", body);
      setMessage("Test-USDC intent prepared. A separate wallet action is required to sign it.");
      setProposal(null);
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setPreparing(false);
    }
  }

  return (
    <section className="my-6 space-y-3 rounded-xl border border-slate-700 p-4">
      <button type="button" className="rounded bg-violet-700 px-4 py-2" disabled={state === "connecting"} onClick={toggle}>
        {state === "connected" ? "End voice discovery" : state === "connecting" ? "Connecting…" : "Start voice discovery"}
      </button>
      {proposal && (
        <div className="space-y-2">
          <p>{proposal.title} · Passport v{proposal.expectedVersion} · {proposal.amountSmallestUnits} test-USDC atomic units</p>
          <button type="button" className="underline" disabled={preparing} onClick={prepare}>Prepare unsigned support intent</button>
          {" "}
          <button type="button" className="underline" disabled={preparing} onClick={() => setProposal(null)}>Dismiss</button>
        </div>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
