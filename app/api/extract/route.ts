import { NextRequest } from "next/server";
import { extractInstagramMedia, extractInstagramUsername, isValidInstagramUrl } from "@/lib/instagramExtractor";
import { classifyActivityFailure, recordExtractionStat } from "@/lib/adminStore";
import { authorizeMedia } from "@/lib/mediaTickets";
import { EXTRACTION_CONCURRENCY, acquireLease, assertSameOrigin, errorResponse, readJson, RequestError, servicePolicy } from "@/lib/requestPolicy";
import { extractSelfHostedProfile, sourceEnabled } from "@/lib/selfHostedSource";
import { getCachedExtraction, normalizeExtractCacheKey, setCachedExtraction } from "@/lib/extractCache";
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
    if (/^https?:\/\/(?:www\.|m\.)?(?:instagram\.com|instagr\.am)\/(?:reels\/)?audio\/\d+/i.test(body.url.trim())) {
      throw new RequestError(
        "Instagram Audio library pages are not directly downloadable. Paste a Reel link using this audio to download MP3. / الصق رابط ريلز يستخدم هذا الصوت لتحميله بصيغة MP3",
        400
      );
    }
    requestedUrl = body.url.trim().slice(0, 500);
    const username = extractInstagramUsername(body.url);
    const input = body.tab === "story" && username ? `https://www.instagram.com/stories/${username}/` : body.url;
    if (username && !/^https?:\/\//i.test(requestedUrl || "")) {
      requestedUrl = input;
    }
    const useSelfHosted = Boolean(username && sourceEnabled());
    const tabKey = typeof body.tab === "string" ? body.tab : "reels";
    const cacheKey = normalizeExtractCacheKey(input, tabKey, useSelfHosted ? "selfHosted" : "legacy");

    const cached = getCachedExtraction(cacheKey);
    if (cached) {
      shouldRecordStat = true;
      const data = await authorizeMedia(cached);
      if (data.formats.length || data.profileData?.source === "selfHosted") {
        await recordExtractionStat(true, attemptTime, requestedUrl);
        return Response.json(
          { success: true, data },
          { headers: { "Cache-Control": "no-store", "X-Reelser-Cache": "HIT" } }
        );
      }
    }

    release = await acquireLease("extract", EXTRACTION_CONCURRENCY);
    shouldRecordStat = true;
    const signal = AbortSignal.any([req.signal, AbortSignal.timeout(25000)]);
    const result = useSelfHosted && username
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
    setCachedExtraction(cacheKey, result);
    await recordExtractionStat(true, attemptTime, requestedUrl);
    return Response.json(
      { success: true, data },
      { headers: { "Cache-Control": "no-store", "X-Reelser-Cache": "MISS" } }
    );
  } catch (error) {
    if (shouldRecordStat) {
      await recordExtractionStat(false, attemptTime, requestedUrl, classifyActivityFailure(error));
    }
    return errorResponse(error);
  } finally {
    await release?.();
  }
}
