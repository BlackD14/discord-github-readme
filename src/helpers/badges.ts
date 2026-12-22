import { UserFlags, UserFlagsBitField } from "discord.js";

const BADGE_SOURCE_COMMIT = "b97b49091bb08175ae56a11bf4f4a42d52d12380";
const JSDELIVR_BADGE_ROOT =
  `https://cdn.jsdelivr.net/gh/schmandi/discord-badges@${BADGE_SOURCE_COMMIT}`;
const BADGE_FETCH_TIMEOUT_MS = 5_000;
const MAX_BADGE_ASSET_BYTES = 128 * 1024;

export const MAX_MANUAL_BADGES = 12;

export const BADGE_IDS = [
  "account_age_blossom",
  "account_age_bristlecone",
  "account_age_bud",
  "account_age_primordial",
  "account_age_redwood",
  "account_age_sapling",
  "account_age_seed",
  "account_age_sequoia",
  "account_age_sprout",
  "account_age_stromatolite",
  "active_developer",
  "application_premium",
  "boost_12_months",
  "boost_15_months",
  "boost_18_months",
  "boost_1_months",
  "boost_24_months",
  "boost_2_months",
  "boost_3_months",
  "boost_6_months",
  "boost_9_months",
  "bug_hunter",
  "complete_a_quest",
  "discord_staff",
  "early_supporter",
  "early_verified_bot_developer",
  "game_time_casual",
  "game_time_committed",
  "game_time_dedicated",
  "game_time_devoted",
  "game_time_eternal",
  "game_time_ironclad",
  "game_time_recreational",
  "game_time_seasoned",
  "game_time_serious",
  "game_time_unshakeable",
  "game_variety_adventurer",
  "game_variety_dabbler",
  "game_variety_enthusiast",
  "game_variety_explorer",
  "game_variety_maverick",
  "game_variety_polymath",
  "game_variety_ranger",
  "game_variety_sampler",
  "game_variety_universalist",
  "game_variety_voyager",
  "gifting_champion",
  "gifting_hero",
  "gifting_icon",
  "gifting_legend",
  "gifting_luminary",
  "gifting_patron",
  "golden_bug_hunter",
  "hypesquad_balance",
  "hypesquad_bravery",
  "hypesquad_brilliance",
  "hypesquad_events",
  "last_meadow",
  "lootboxes",
  "moderator_programs_aluminum",
  "nitro",
  "nitro_bronze",
  "nitro_diamond",
  "nitro_emerald",
  "nitro_gold",
  "nitro_opal",
  "nitro_platinum",
  "nitro_ruby",
  "nitro_silver",
  "orbs_apprentice",
  "originally_known_as",
  "partner_server_owner",
  "streaming_breakout",
  "streaming_fledgling",
  "streaming_headliner",
  "streaming_newcomer",
  "streaming_phenomenon",
  "streaming_sensation",
  "streaming_standout",
  "streaming_star",
  "streaming_trendsetter",
  "streaming_visionary",
  "supports_application_commands",
  "uses_automod",
] as const;

export type BadgeName = (typeof BADGE_IDS)[number];
export const MAX_DISPLAYED_BADGES = MAX_MANUAL_BADGES + 12;
const PNG_BADGES = new Set<BadgeName>(["application_premium", "gifting_patron"]);

export interface BadgeAsset {
  id: BadgeName;
  dataUri: string;
}

const badgeIdSet = new Set<string>(BADGE_IDS);

const BADGE_DISPLAY_ORDER: {
  flag: keyof typeof UserFlags;
  badge: BadgeName;
}[] = [
  { flag: "Staff", badge: "discord_staff" },
  { flag: "CertifiedModerator", badge: "moderator_programs_aluminum" },
  { flag: "Partner", badge: "partner_server_owner" },
  { flag: "Hypesquad", badge: "hypesquad_events" },
  { flag: "HypeSquadOnlineHouse1", badge: "hypesquad_bravery" },
  { flag: "HypeSquadOnlineHouse2", badge: "hypesquad_brilliance" },
  { flag: "HypeSquadOnlineHouse3", badge: "hypesquad_balance" },
  { flag: "BugHunterLevel1", badge: "bug_hunter" },
  { flag: "BugHunterLevel2", badge: "golden_bug_hunter" },
  { flag: "ActiveDeveloper", badge: "active_developer" },
  { flag: "VerifiedDeveloper", badge: "early_verified_bot_developer" },
  { flag: "PremiumEarlySupporter", badge: "early_supporter" },
];

const badgeAssetCache = new Map<BadgeName, Promise<BadgeAsset>>();

export function isBadgeName(input: string): input is BadgeName {
  return badgeIdSet.has(input);
}

export function parseManualBadges(input: string): BadgeName[] {
  if (!input.trim()) {
    throw new Error("Badges must contain at least one badge ID.");
  }

  const values = input.split(",").map((value) => value.trim());
  if (values.length > MAX_MANUAL_BADGES) {
    throw new Error(`A maximum of ${MAX_MANUAL_BADGES} badges can be requested.`);
  }
  if (values.some((value) => !value)) {
    throw new Error("Badge IDs cannot be empty.");
  }

  const unsupported = values.filter((value) => !isBadgeName(value));
  if (unsupported.length) {
    throw new Error(
      "Unsupported badge ID. Use a comma-separated list of allowlisted filename stems.",
    );
  }

  return [...new Set(values as BadgeName[])];
}

export function getDisplayableBadges(
  flags: UserFlagsBitField | null,
  manualBadges: readonly BadgeName[] = [],
): BadgeName[] {
  const badges: BadgeName[] = [];

  if (flags) {
    for (const { flag, badge } of BADGE_DISPLAY_ORDER) {
      if (flags.has(UserFlags[flag])) {
        badges.push(badge);
      }
    }
  }

  for (const badge of manualBadges) {
    if (!badges.includes(badge)) {
      badges.push(badge);
    }
  }

  return badges.slice(0, MAX_DISPLAYED_BADGES);
}

export function getBadgeAssetUrl(badge: BadgeName): string {
  const extension = PNG_BADGES.has(badge) ? "png" : "svg";
  return `${JSDELIVR_BADGE_ROOT}/${extension}/${badge}.${extension}`;
}

async function readResponseWithLimit(response: Response): Promise<Buffer> {
  const declaredLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BADGE_ASSET_BYTES) {
    throw new Error("Badge asset exceeds the size limit.");
  }

  if (!response.body) {
    throw new Error("Badge asset returned an empty body.");
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_BADGE_ASSET_BYTES) {
      await reader.cancel();
      throw new Error("Badge asset exceeds the size limit.");
    }
    chunks.push(value);
  }

  return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)), totalBytes);
}

function svgToDataUri(badge: BadgeName, bytes: Buffer): string {
  let content = bytes
    .toString("utf8")
    .replace(/^\uFEFF?\s*<\?xml[\s\S]*?\?>\s*/i, "")
    .replace(/^<!DOCTYPE\s+svg\b(?:[^>"']|"[^"]*"|'[^']*')*>\s*/i, "");
  const svgRoot = /^\s*(?:<!--[\s\S]*?-->\s*)*<svg(?:\s|>)/i;
  const unsafeContent =
    /<(?:script|foreignObject)\b|\son\w+\s*=|@import|(?:href|xlink:href)\s*=\s*["'](?!#|data:)|url\(\s*["']?(?!#|data:)/i;

  if (!svgRoot.test(content) || unsafeContent.test(content)) {
    throw new Error(`Badge ${badge} did not return a self-contained SVG.`);
  }

  content = removeOpaqueCanvasBackground(content);

  return `data:image/svg+xml;base64,${Buffer.from(content).toString("base64")}`;
}

function removeOpaqueCanvasBackground(content: string): string {
  const svgTag = content.match(/^\s*(?:<!--[\s\S]*?-->\s*)*(<svg\b[^>]*>)/i)?.[1];
  const viewBox = svgTag?.match(/\bviewBox\s*=\s*["']\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*["']/i);
  if (!svgTag || !viewBox) return content;

  const [, width, height] = viewBox;
  const firstPathPattern = new RegExp(
    `^([\\s\\S]*?${escapeRegExp(svgTag)}\\s*)(<path\\b[^>]*?(?:\\/\\s*>|>\\s*</path>))`,
    "i",
  );
  const firstPathMatch = content.match(firstPathPattern);
  if (!firstPathMatch) return content;

  const path = firstPathMatch[2];
  const pathData = path.match(/\bd\s*=\s*["']([^"']+)["']/i)?.[1]?.replace(/\s+/g, " ").trim();
  const style = path.match(/\bstyle\s*=\s*["']([^"']+)["']/i)?.[1] ?? "";
  const fill = path.match(/\bfill\s*=\s*["']([^"']+)["']/i)?.[1] ?? "";
  const styleFill = style.match(/(?:^|;)\s*fill\s*:\s*([^;]+)/i)?.[1]?.trim();
  const effectiveFill = styleFill ?? fill.trim();
  const isOpaqueFill = Boolean(effectiveFill) &&
    !/^(?:none|transparent)$/i.test(effectiveFill) &&
    !/(?:^|;)\s*(?:fill-opacity|opacity)\s*:\s*0(?:\.0+)?\s*(?:;|$)/i.test(style);

  if (!pathData || !isOpaqueFill || !isFullCanvasPath(pathData, width, height)) {
    return content;
  }

  return content.replace(firstPathPattern, "$1");
}

function isFullCanvasPath(pathData: string, width: string, height: string): boolean {
  const number = "[-+]?(?:\\d*\\.)?\\d+";
  const space = "\\s+";
  const w = escapeRegExp(width);
  const h = escapeRegExp(height);
  const perimeter = new RegExp(
    `^M\\s*0${space}0${space}C\\s*${number}${space}0${space}${number}${space}0${space}${w}${space}0` +
      `${space}C\\s*${w}${space}${number}${space}${w}${space}${number}${space}${w}${space}${h}` +
      `${space}C\\s*${number}${space}${h}${space}${number}${space}${h}${space}0${space}${h}` +
      `${space}C\\s*0${space}${number}${space}0${space}${number}${space}0${space}0${space}Z`,
    "i",
  );
  return perimeter.test(pathData);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function pngToDataUri(badge: BadgeName, bytes: Buffer): string {
  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (bytes.length < pngSignature.length || !bytes.subarray(0, 8).equals(pngSignature)) {
    throw new Error(`Badge ${badge} did not return PNG content.`);
  }
  return `data:image/png;base64,${bytes.toString("base64")}`;
}

export async function fetchBadgeAsset(badge: BadgeName): Promise<BadgeAsset> {
  const cached = badgeAssetCache.get(badge);
  if (cached) return cached;

  const request = (async (): Promise<BadgeAsset> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), BADGE_FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(getBadgeAssetUrl(badge), {
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`Unable to fetch badge ${badge}: HTTP ${response.status}`);
      }

      const bytes = await readResponseWithLimit(response);
      const dataUri =
        PNG_BADGES.has(badge)
          ? pngToDataUri(badge, bytes)
          : svgToDataUri(badge, bytes);
      return { id: badge, dataUri };
    } finally {
      clearTimeout(timeout);
    }
  })();

  badgeAssetCache.set(badge, request);
  request.catch(() => badgeAssetCache.delete(badge));
  return request;
}
