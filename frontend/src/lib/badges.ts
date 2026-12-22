const BADGE_SOURCE_COMMIT = "b97b49091bb08175ae56a11bf4f4a42d52d12380";

export const MAX_MANUAL_BADGES = 12;

export const BADGE_IDS = [
  "account_age_blossom", "account_age_bristlecone", "account_age_bud",
  "account_age_primordial", "account_age_redwood", "account_age_sapling",
  "account_age_seed", "account_age_sequoia", "account_age_sprout",
  "account_age_stromatolite", "active_developer", "application_premium",
  "boost_12_months", "boost_15_months", "boost_18_months", "boost_1_months",
  "boost_24_months", "boost_2_months", "boost_3_months", "boost_6_months",
  "boost_9_months", "bug_hunter", "complete_a_quest", "discord_staff",
  "early_supporter", "early_verified_bot_developer", "game_time_casual",
  "game_time_committed", "game_time_dedicated", "game_time_devoted",
  "game_time_eternal", "game_time_ironclad", "game_time_recreational",
  "game_time_seasoned", "game_time_serious", "game_time_unshakeable",
  "game_variety_adventurer", "game_variety_dabbler", "game_variety_enthusiast",
  "game_variety_explorer", "game_variety_maverick", "game_variety_polymath",
  "game_variety_ranger", "game_variety_sampler", "game_variety_universalist",
  "game_variety_voyager", "gifting_champion", "gifting_hero", "gifting_icon",
  "gifting_legend", "gifting_luminary", "gifting_patron", "golden_bug_hunter",
  "hypesquad_balance", "hypesquad_bravery", "hypesquad_brilliance",
  "hypesquad_events", "last_meadow", "lootboxes", "moderator_programs_aluminum",
  "nitro", "nitro_bronze", "nitro_diamond", "nitro_emerald", "nitro_gold",
  "nitro_opal", "nitro_platinum", "nitro_ruby", "nitro_silver", "orbs_apprentice",
  "originally_known_as", "partner_server_owner", "streaming_breakout",
  "streaming_fledgling", "streaming_headliner", "streaming_newcomer",
  "streaming_phenomenon", "streaming_sensation", "streaming_standout",
  "streaming_star", "streaming_trendsetter", "streaming_visionary",
  "supports_application_commands", "uses_automod",
] as const;

export type BadgeId = (typeof BADGE_IDS)[number];

const ACRONYMS: Record<string, string> = {
  nitro: "Nitro",
  hypesquad: "HypeSquad",
  automod: "AutoMod",
};

export function badgeLabel(id: BadgeId): string {
  const label = id
    .split("_")
    .map((part) => ACRONYMS[part] ?? part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  return label.replace(/^Boost (\d+) Months$/, (_, months: string) =>
    `Boost (${months} ${months === "1" ? "month" : "months"})`,
  );
}

export function badgePreviewUrl(id: BadgeId): string {
  return `https://cdn.jsdelivr.net/gh/schmandi/discord-badges@${BADGE_SOURCE_COMMIT}/png/${id}.png`;
}
