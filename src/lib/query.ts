/**
 * Splits a plain-language request into the thing wanted and an "open now" filter.
 * Location words are removed because the location is chosen separately.
 */
export function parseQuery(raw: string): { text: string; openNow: boolean } {
  const openNowPattern = /\b(?:(?:that|which)(?:'s| is| are) )?(?:currently open|open (?:right )?now)\b/gi;
  const nearMePattern =
    /\b(?:near(?:est|by)?(?: to)? (?:me|here)|close to (?:me|here)|around (?:me|here)|nearby|nearest|closest)\b/gi;

  const withoutOpenNow = raw.replace(openNowPattern, " ");
  const text = withoutOpenNow
    .replace(nearMePattern, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s,.?!]+|[\s,.?!]+$/g, "");
  return { text, openNow: withoutOpenNow !== raw };
}
