import https from "node:https";
import dns from "node:dns";
import { BlockList, isIP } from "node:net";
import { RequestError } from "./requestPolicy";
import { MediaFetchError } from "./downloadDiagnostics";

const HOSTS = ["cdninstagram.com", "fbcdn.net", "iqsaved.com"];
const EXACT_HOSTS = new Set(["d.rapidcdn.app"]);
const blockedIPv6 = new BlockList();
// Do not let IPv6 transition addresses tunnel a private IPv4 destination.
blockedIPv6.addSubnet("2001::", 32, "ipv6"); // Teredo
blockedIPv6.addSubnet("2002::", 16, "ipv6"); // 6to4
blockedIPv6.addSubnet("2001:db8::", 32, "ipv6"); // Documentation
export function validateMediaUrl(raw: string) {
  let url: URL;
  try { url = new URL(raw); } catch { throw new RequestError("Invalid media URL"); }
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443") ||
      !EXACT_HOSTS.has(url.hostname) && !HOSTS.some(host => url.hostname === host || url.hostname.endsWith(`.${host}`))) {
    throw new RequestError("Unsupported media source");
  }
  return url;
}
export function publicAddress(ip: string): boolean {
  if (isIP(ip) === 6) {
    // Native global-unicast IPv6 only. This excludes loopback, private, link-local,
    // multicast, and IPv4-mapped addresses before the transition checks above.
    const first = Number.parseInt(ip.split(":", 1)[0], 16);
    return first >= 0x2000 && first <= 0x3fff && !blockedIPv6.check(ip, "ipv6");
  }
  if (isIP(ip) !== 4) return false;
  const [a, b, c] = ip.split(".").map(Number);
  return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113));
}

export async function fetchMedia(raw: string, signal: AbortSignal, maxBytes = 64 * 1024 * 1024): Promise<Buffer> {
  const validated = (raw: string) => {
    try { return validateMediaUrl(raw); }
    catch (error) { throw new MediaFetchError("Unsupported media source", 400, "validation", "source_blocked", undefined, error); }
  };
  let url = validated(raw);
  for (let hop = 0; hop < 4; hop++) {
    signal.throwIfAborted();
    const result = await new Promise<{ location?: string; bytes?: Buffer }>((resolve, reject) => {
      const options: https.RequestOptions & { autoSelectFamily: boolean } = {
        signal, agent: false, autoSelectFamily: true,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          "Accept-Encoding": "identity",
          Referer: url.hostname === "iqsaved.com" || url.hostname.endsWith(".iqsaved.com")
            ? "https://insta-stories-viewer.com/" : "https://www.instagram.com/",
        },
        // Validate inside the connection's lookup: no second DNS resolution.
        lookup(hostname, options, callback) {
          dns.lookup(hostname, { all: true, family: 0 }, (error, addresses) => {
            if (error) return callback(error, "", 4);
            const allowed = addresses.filter(item => publicAddress(item.address));
            if (!allowed.length) {
              return callback(new Error("Blocked network destination"), "", 4);
            }
            if (options.all) callback(null, allowed);
            else callback(null, allowed[0].address, allowed[0].family);
          });
        },
      };
      const request = https.get(url, options, response => {
        const status = response.statusCode || 502;
        if ([301, 302, 303, 307, 308].includes(status)) {
          const location = response.headers.location;
          response.destroy();
          if (!location) reject(new MediaFetchError("Invalid media redirect", 502, "redirect", "invalid_redirect", status));
          else resolve({ location });
          return;
        }
        if (status !== 200 || Number(response.headers["content-length"] || 0) > maxBytes) {
          const oversized = Number(response.headers["content-length"] || 0) > maxBytes;
          response.destroy();
          // A rejected or expired source URL is a bad media link, not a gateway
          // failure. A 422 lets the client show the JSON error through Hostinger.
          const denied = status === 403 || status === 404;
          reject(new MediaFetchError(denied ? "Media link unavailable. Extract it again." : "Media unavailable or too large",
            denied ? 422 : oversized ? 413 : 502, "http", oversized ? "response_too_large" : "http_status", status));
          return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        response.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > maxBytes) response.destroy(new MediaFetchError("Media exceeds size limit", 413, "body", "response_too_large", status));
          else chunks.push(chunk);
        });
        response.once("error", error => {
          reject(error instanceof MediaFetchError ? error : new MediaFetchError("Media response failed", 502, "body", "body_read_failed", status, error));
        });
        // Some prematurely closed streams emit close without end or error.
        response.once("close", () => { if (!response.complete && !response.readableEnded) reject(new MediaFetchError("Media response interrupted", 502, "body", "body_read_failed", status)); });
        response.once("end", () => size ? resolve({ bytes: Buffer.concat(chunks) }) : reject(new MediaFetchError("Empty media", 502, "body", "empty_body", status)));
      });
      request.once("error", error => {
        reject(new MediaFetchError("Media connection failed", 502, "transport", "network_failure", undefined, error));
      });
    });
    if (result.bytes) return result.bytes;
    let redirected: string;
    try { redirected = new URL(result.location!, url).href; }
    catch (error) { throw new MediaFetchError("Invalid media redirect", 502, "redirect", "invalid_redirect", undefined, error); }
    url = validated(redirected);
  }
  throw new MediaFetchError("Too many media redirects", 502, "redirect", "too_many_redirects");
}

export type MediaKindInfo =
  | { readonly mime: "image/jpeg"; readonly ext: "jpg"; readonly type: "image" }
  | { readonly mime: "image/png"; readonly ext: "png"; readonly type: "image" }
  | { readonly mime: "image/gif"; readonly ext: "gif"; readonly type: "image" }
  | { readonly mime: "image/webp"; readonly ext: "webp"; readonly type: "image" }
  | { readonly mime: "video/mp4"; readonly ext: "mp4"; readonly type: "video" };

export interface MediaStreamHandle {
  kind: MediaKindInfo;
  contentLength?: number;
  stream: ReadableStream<Uint8Array>;
}

/**
 * Opens a validated HTTPS connection to an allow-listed media CDN, buffers only
 * the leading bytes required to verify magic-byte signatures, then streams the
 * remaining payload directly to the caller without holding the full file in RAM.
 */
export async function fetchMediaStream(
  raw: string,
  signal: AbortSignal,
  maxBytes = 64 * 1024 * 1024,
  onFinished?: () => void
): Promise<MediaStreamHandle> {
  const validated = (target: string) => {
    try { return validateMediaUrl(target); }
    catch (error) { throw new MediaFetchError("Unsupported media source", 400, "validation", "source_blocked", undefined, error); }
  };
  let url = validated(raw);

  for (let hop = 0; hop < 4; hop++) {
    signal.throwIfAborted();
    const outcome = await new Promise<{ location?: string; handle?: MediaStreamHandle }>((resolve, reject) => {
      let settled = false;
      const fail = (err: unknown) => {
        if (!settled) {
          settled = true;
          reject(err);
        }
      };
      const options: https.RequestOptions & { autoSelectFamily: boolean } = {
        signal, agent: false, autoSelectFamily: true,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          "Accept-Encoding": "identity",
          Referer: url.hostname === "iqsaved.com" || url.hostname.endsWith(".iqsaved.com")
            ? "https://insta-stories-viewer.com/" : "https://www.instagram.com/",
        },
        lookup(hostname, opts, callback) {
          dns.lookup(hostname, { all: true, family: 0 }, (error, addresses) => {
            if (error) return callback(error, "", 4);
            const allowed = addresses.filter(item => publicAddress(item.address));
            if (!allowed.length) {
              return callback(new Error("Blocked network destination"), "", 4);
            }
            if (opts.all) callback(null, allowed);
            else callback(null, allowed[0].address, allowed[0].family);
          });
        },
      };

      const request = https.get(url, options, response => {
        const status = response.statusCode || 502;
        if ([301, 302, 303, 307, 308].includes(status)) {
          const location = response.headers.location;
          response.destroy();
          if (!location) fail(new MediaFetchError("Invalid media redirect", 502, "redirect", "invalid_redirect", status));
          else if (!settled) { settled = true; resolve({ location }); }
          return;
        }
        const rawLength = Number(response.headers["content-length"] || 0);
        const oversized = Number.isFinite(rawLength) && rawLength > maxBytes;
        if (status !== 200 || oversized) {
          response.destroy();
          const denied = status === 403 || status === 404;
          fail(new MediaFetchError(
            denied ? "Media link unavailable. Extract it again." : "Media unavailable or too large",
            denied ? 422 : oversized ? 413 : 502,
            "http",
            oversized ? "response_too_large" : "http_status",
            status
          ));
          return;
        }

        const contentLength = Number.isFinite(rawLength) && rawLength > 0 ? rawLength : undefined;
        const headChunks: Buffer[] = [];
        let headSize = 0;
        let totalSize = 0;
        let streamController: ReadableStreamDefaultController<Uint8Array> | null = null;
        let finishedCalled = false;
        const finishOnce = () => {
          if (!finishedCalled) {
            finishedCalled = true;
            onFinished?.();
          }
        };

        const startStreaming = (kind: MediaKindInfo, initialBuffer: Buffer, endedAlready: boolean) => {
          const stream = new ReadableStream<Uint8Array>({
            start(controller) {
              streamController = controller;
              if (initialBuffer.length > 0) {
                controller.enqueue(new Uint8Array(initialBuffer));
              }
              if (endedAlready) {
                controller.close();
                streamController = null;
                finishOnce();
              } else {
                response.resume();
              }
            },
            cancel() {
              streamController = null;
              response.destroy();
              request.destroy();
              finishOnce();
            },
          });
          settled = true;
          resolve({ handle: { kind, contentLength, stream } });
        };

        response.on("data", (chunk: Buffer) => {
          totalSize += chunk.length;
          if (totalSize > maxBytes) {
            const err = new MediaFetchError("Media exceeds size limit", 413, "body", "response_too_large", status);
            response.destroy(err);
            if (streamController) {
              try { streamController.error(err); } catch {}
              streamController = null;
              finishOnce();
            } else {
              fail(err);
            }
            return;
          }

          if (!settled) {
            headChunks.push(chunk);
            headSize += chunk.length;
            if (headSize >= 12) {
              response.pause();
              const head = Buffer.concat(headChunks);
              try {
                const kind = mediaKind(head);
                startStreaming(kind, head, false);
              } catch (err) {
                response.destroy();
                fail(err);
              }
            }
            return;
          }

          if (streamController) {
            try {
              streamController.enqueue(new Uint8Array(chunk));
            } catch {
              response.destroy();
              finishOnce();
            }
          }
        });

        response.once("error", error => {
          const wrapped = error instanceof MediaFetchError
            ? error
            : new MediaFetchError("Media response failed", 502, "body", "body_read_failed", status, error);
          if (streamController) {
            try { streamController.error(wrapped); } catch {}
            streamController = null;
            finishOnce();
          } else {
            fail(wrapped);
          }
        });

        response.once("close", () => {
          if (!response.complete && !response.readableEnded) {
            const err = new MediaFetchError("Media response interrupted", 502, "body", "body_read_failed", status);
            if (streamController) {
              try { streamController.error(err); } catch {}
              streamController = null;
              finishOnce();
            } else {
              fail(err);
            }
          }
        });

        response.once("end", () => {
          if (!settled) {
            if (!headSize) {
              fail(new MediaFetchError("Empty media", 502, "body", "empty_body", status));
              return;
            }
            const head = Buffer.concat(headChunks);
            try {
              const kind = mediaKind(head);
              startStreaming(kind, head, true);
            } catch (err) {
              fail(err);
            }
            return;
          }
          if (streamController) {
            try { streamController.close(); } catch {}
            streamController = null;
          }
          finishOnce();
        });
      });

      request.once("error", error => {
        fail(new MediaFetchError("Media connection failed", 502, "transport", "network_failure", undefined, error));
      });
    });

    if (outcome.handle) return outcome.handle;
    let redirected: string;
    try { redirected = new URL(outcome.location!, url).href; }
    catch (error) { throw new MediaFetchError("Invalid media redirect", 502, "redirect", "invalid_redirect", undefined, error); }
    url = validated(redirected);
  }
  throw new MediaFetchError("Too many media redirects", 502, "redirect", "too_many_redirects");
}

export function mediaKind(bytes: Buffer): MediaKindInfo {
  if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return { mime: "image/jpeg", ext: "jpg", type: "image" } as const;
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return { mime: "image/png", ext: "png", type: "image" } as const;
  if (["GIF87a", "GIF89a"].includes(bytes.toString("ascii", 0, 6))) return { mime: "image/gif", ext: "gif", type: "image" } as const;
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return { mime: "image/webp", ext: "webp", type: "image" } as const;
  if (bytes.length >= 12 && bytes.toString("ascii", 4, 8) === "ftyp" &&
      ["isom", "iso2", "mp41", "mp42", "avc1", "M4V ", "dash"].includes(bytes.toString("ascii", 8, 12))) {
    return { mime: "video/mp4", ext: "mp4", type: "video" } as const;
  }
  throw new RequestError("Unsupported media content", 415);
}
