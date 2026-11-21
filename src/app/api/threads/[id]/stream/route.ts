import { getViewer } from "@/lib/auth/session";
import { bus } from "@/lib/data/store";
import { visibleThreads, type ChatEvent } from "@/lib/chat/service";

export const dynamic = "force-dynamic";

/**
 * Server-Sent Events stream for one thread (demo-mode realtime). Delivers new
 * messages, typing indicators, read receipts and freeze events. With Supabase
 * configured, the client subscribes to Supabase Realtime instead.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getViewer();
  if (!viewer || !visibleThreads(viewer).some((t) => t.id === id)) return new Response("Not found", { status: 404 });

  const enc = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (e: ChatEvent) => {
        if (e.threadId !== id) return;
        if (e.type === "typing" && e.companyId === viewer.company?.id) return;
        try {
          controller.enqueue(enc.encode(`data: ${JSON.stringify(e)}\n\n`));
        } catch {
          cleanup();
        }
      };
      bus().on("chat", send);
      const ping = setInterval(() => {
        try { controller.enqueue(enc.encode(`: ping\n\n`)); } catch { cleanup(); }
      }, 20_000);
      cleanup = () => {
        bus().off("chat", send);
        clearInterval(ping);
      };
      req.signal.addEventListener("abort", () => {
        cleanup();
        try { controller.close(); } catch { /* closed */ }
      });
      controller.enqueue(enc.encode(`retry: 3000\n\n`));
    },
    cancel() {
      cleanup();
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive" },
  });
}
