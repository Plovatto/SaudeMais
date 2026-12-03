const CRAWLER_PATTERN =
  /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|whatsapp|google-inspectiontool|embedly|ia_archiver/i;

export function isCrawler(userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent): boolean {
  return CRAWLER_PATTERN.test(userAgent);
}
