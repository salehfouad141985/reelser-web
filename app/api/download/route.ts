import { NextRequest } from "next/server";
import { classifyActivityFailure, recordDownloadStat } from "@/lib/adminStore";
import { acquireLease, DOWNLOAD_CONCURRENCY, errorResponse, RequestError, servicePolicy } from "@/lib/requestPolicy";
import { readTicket } from "@/lib/mediaTickets";
import { fetchMedia, fetchMediaStream, mediaKind } from "@/lib/safeMedia";
import { convertAudio } from "@/lib/convertAudio";
import { downloadAttempt, type DownloadStage } from "@/lib/downloadDiagnostics";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  let release: (() => Promise<void>) | undefined;
  let leaseOwnedByStream = false;
  let openedStream: ReadableStream<Uint8Array> | undefined;
  const attempt = downloadAttempt();
  const attemptTime = new Date().toISOString();
  let stage: DownloadStage = "policy";
  let signal: AbortSignal = req.signal;
  let type: "audio" | "video" | "image" = "video";
  let targetUrl: string | undefined;
  let shouldRecordStat = false;
  try {
    await servicePolicy(req, "download");
    stage = "ticket";
    const ticket = await readTicket(req.nextUrl.searchParams.get("ticket"), "download");
    targetUrl = ticket.sourceUrl;
    if (ticket.audio) type = "audio";
    stage = "lease";
    release = await acquireLease("download", DOWNLOAD_CONCURRENCY);
    shouldRecordStat = true;
    const operationSignal = AbortSignal.any([req.signal, AbortSignal.timeout(60_000)]);

    if (ticket.audio) {
      // Audio extraction requires a complete validated MP4 on disk for FFmpeg.
      signal = AbortSignal.any([operationSignal, AbortSignal.timeout(20_000)]);
      stage = "fetch";
      let bytes = await fetchMedia(ticket.url, signal);
      signal = operationSignal;
      stage = "content";
      const kind = mediaKind(bytes);
      if (kind.type !== "video") throw new RequestError("Audio source is not a video", 415);
      stage = "convert";
      bytes = await convertAudio(bytes, signal);
      signal.throwIfAborted();
      stage = "statistics";
      await recordDownloadStat("audio", true, attemptTime, targetUrl);
      stage = "response";
      return new Response(new Uint8Array(bytes), {
        headers: {
          "X-Request-Id": attempt.operationId,
          "Content-Type": "audio/mpeg",
          "Content-Length": String(bytes.length),
          "Content-Disposition": 'attachment; filename="reelser-media.mp3"',
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'none'; sandbox",
          "Cache-Control": "private, no-store",
        },
      });
    }

    // Video and image downloads stream directly after validating the leading magic bytes,
    // avoiding holding up to 64 MiB per concurrent transfer in Node.js memory.
    signal = operationSignal;
    stage = "fetch";
    const releaseLease = release;
    const handle = await fetchMediaStream(ticket.url, signal, 64 * 1024 * 1024, () => {
      void releaseLease?.();
    });
    openedStream = handle.stream;
    leaseOwnedByStream = true;
    stage = "content";
    type = handle.kind.type;
    signal.throwIfAborted();
    stage = "statistics";
    await recordDownloadStat(type, true, attemptTime, targetUrl);
    stage = "response";
    const headers: Record<string, string> = {
      "X-Request-Id": attempt.operationId,
      "Content-Type": handle.kind.mime,
      "Content-Disposition": `attachment; filename="reelser-media.${handle.kind.ext}"`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "private, no-store",
    };
    if (handle.contentLength) {
      headers["Content-Length"] = String(handle.contentLength);
    }
    return new Response(handle.stream, { headers });
  } catch (error) {
    if (openedStream) {
      await openedStream.cancel().catch(() => {});
    }
    const failure = signal.aborted
      ? new RequestError(
          signal.reason instanceof Error && signal.reason.name === "TimeoutError"
            ? "Download timed out. Try again."
            : "Download cancelled.",
          signal.reason instanceof Error && signal.reason.name === "TimeoutError" ? 504 : 499
        )
      : error;
    if (shouldRecordStat) {
      await recordDownloadStat(type, false, attemptTime, targetUrl, classifyActivityFailure(failure));
    }
    const response = errorResponse(failure);
    attempt.failure(stage, error, signal, response.status);
    response.headers.set("X-Request-Id", attempt.operationId);
    return response;
  } finally {
    if (!leaseOwnedByStream) {
      await release?.();
    }
  }
}
