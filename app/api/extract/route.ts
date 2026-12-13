import { NextRequest } from "next/server";
import { extractInstagramMedia, extractInstagramUsername, isValidInstagramUrl } from "@/lib/instagramExtractor";
import { recordExtractionStat } from "@/lib/adminStore";
import { authorizeMedia } from "@/lib/mediaTickets";
import { EXTRACTION_CONCURRENCY, acquireLease, assertSameOrigin, errorResponse, readJson, RequestError, servicePolicy } from "@/lib/requestPolicy";
import { extractSelfHostedProfile, sourceEnabled } from "@/lib/selfHostedSource";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  let release: (() => Promise<void>) | undefined;
  const attemptTime = new Date().toISOString();
  let requestedUrl: string | undefined;
  let shouldRecordStat = false;
  try {
    assertSameOrigin(req);
    await servicePolicy(req, "extract");
    const body = await readJson(req, 4096);
    if (typeof body.url !== "string" || body.url.length > 2048 || !isValidInstagramUrl(body.url)) {
      throw new RequestError("Please enter a valid Instagram URL or @username / أدخل رابط إنستغرام أو اسم حساب صالح");
    }
    requestedUrl = body.url.trim().slice(0, 500);
    release = await acquireLease("extract", EXTRACTION_CONCURRENCY);
    shouldRecordStat = true;
    const username = extractInstagramUsername(body.url);
    const input = body.tab === "story" && username ? `https://www.instagram.com/stories/${username}/` : body.url;
    if (username && !/^https?:\/\//i.test(requestedUrl || "")) {
      requestedUrl = input;
    }
    const signal = AbortSignal.any([req.signal, AbortSignal.timeout(25000)]);
    const result =
      username && sourceEnabled()
        ? await extractSelfHostedProfile(
            username,
            body.tab === "story" || body.url.includes("/stories/")
              ? "stories"
              : body.tab === "reels"
              ? "reels"
              : "posts",
            signal
          )
        : await extractInstagramMedia(input, signal);
    signal.throwIfAborted();
    if (!result || (!result.formats.length && result.profileData?.source !== "selfHosted"))
      throw new RequestError("No public media could be retrieved. Try again later. / تعذّر جلب وسائط عامة، حاول لاحقاً", 422);
    const data = await authorizeMedia(result);
    if (!data.formats.length && data.profileData?.source !== "selfHosted")
      throw new RequestError("The media source is not supported", 422);
    await recordExtractionStat(true, attemptTime, requestedUrl);
    return Response.json({ success: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (shouldRecordStat) {
      await recordExtractionStat(false, attemptTime, requestedUrl);
    }
    return errorResponse(error);
  } finally {
    await release?.();
  }
}
