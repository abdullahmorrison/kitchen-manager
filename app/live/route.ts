import { latest, since, version } from "@/lib/activity";
import { getDb } from "@/lib/db";

const OFTEN = 300; // milliseconds
const STILL_HERE = 20_000;

/** Tells an open app about changes as they happen, and what an assistant did. Assistants run on their own, so the database is watched. */
export function GET(request: Request) {
  const db = getDb();
  const asked = request.headers.get("last-event-id") ?? new URL(request.url).searchParams.get("after");
  const from = asked === null ? NaN : Number(asked);
  let seen = Number.isInteger(from) ? from : latest(db);
  let at = version(db);
  let said = Date.now();
  let watch: NodeJS.Timeout;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const say = (text: string) => {
        controller.enqueue(new TextEncoder().encode(text));
        said = Date.now();
      };
      const tellNews = () => {
        for (const news of since(db, seen)) {
          seen = news.id;
          say(`id: ${news.id}\nevent: news\ndata: ${JSON.stringify(news)}\n\n`);
        }
      };
      say(`id: ${seen}\nevent: hello\ndata: ${seen}\n\n`);
      tellNews();
      watch = setInterval(() => {
        const now = version(db);
        if (now !== at) {
          at = now;
          say(`event: change\ndata: \n\n`);
          tellNews();
        } else if (Date.now() - said > STILL_HERE) say(": still here\n\n");
      }, OFTEN);
      request.signal.addEventListener("abort", () => clearInterval(watch));
    },
    cancel: () => clearInterval(watch),
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform" } });
}
