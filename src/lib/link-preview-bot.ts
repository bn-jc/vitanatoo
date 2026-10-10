/**
 * Whether a request comes from a bot rather than a guest: the apps that fetch a
 * link to draw its preview when it's sent (WhatsApp, Facebook, Telegram…),
 * search crawlers and scripts. Used so opening a guest's link only counts a
 * view (Guest.openedCount) when a person opened it; a link sent on WhatsApp
 * would otherwise show as opened before the guest tapped it.
 * In-app browsers (Facebook's FBAN/FBAV, Instagram, Telegram's) are people and
 * don't match. A missing user agent counts as a bot: every browser sends one.
 */
const BOT_PATTERN = new RegExp(
  [
    // Link previews
    "whatsapp", "facebookexternalhit", "facebot", "meta-externalagent", "twitterbot",
    "telegrambot", "slackbot", "linkedinbot", "discordbot", "skypeuripreview",
    "pinterest", "redditbot", "viber", "snapchat", "vkshare", "embedly", "iframely",
    "microsoftpreview",
    // Crawlers
    "applebot", "googlebot", "google-inspectiontool", "googleother", "bingbot",
    "duckduckbot", "yandex", "baiduspider", "petalbot", "ahrefsbot", "semrushbot",
    // Scripts and headless browsers
    "curl/", "wget/", "python-requests", "python-urllib", "go-http-client", "node-fetch",
    "axios/", "okhttp", "headlesschrome",
    // Anything else that calls itself a bot, crawler or spider ("SomethingBot/1.0")
    "[a-z]bot/", "\\bbot\\b", "crawler", "spider",
  ].join("|"),
  "i"
);

export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent || !userAgent.trim()) return true;
  return BOT_PATTERN.test(userAgent);
}
