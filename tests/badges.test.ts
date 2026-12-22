import { UserFlags, UserFlagsBitField } from "discord.js";
import {
  MAX_MANUAL_BADGES,
  fetchBadgeAsset,
  getBadgeAssetUrl,
  getDisplayableBadges,
  parseManualBadges,
} from "../src/helpers/badges";

describe("Discord badge selection", () => {
  test("maps public flags to the upstream badge IDs", () => {
    const flags = new UserFlagsBitField([
      UserFlags.Staff,
      UserFlags.HypeSquadOnlineHouse1,
      UserFlags.BugHunterLevel2,
    ]);

    expect(getDisplayableBadges(flags)).toEqual([
      "discord_staff",
      "hypesquad_bravery",
      "golden_bug_hunter",
    ]);
  });

  test("preserves manual order and removes automatic and manual duplicates", () => {
    const flags = new UserFlagsBitField(UserFlags.Staff);
    const manual = parseManualBadges("nitro_gold,discord_staff,nitro_gold,gifting_patron");

    expect(getDisplayableBadges(flags, manual)).toEqual([
      "discord_staff",
      "nitro_gold",
      "gifting_patron",
    ]);
  });

  test.each(["", "nitro_gold,,gifting_patron", "../../badge", "unknown_badge"])(
    "rejects invalid manual badge input %p",
    (input) => {
      expect(() => parseManualBadges(input)).toThrow();
    },
  );

  test("rejects more than the maximum number of manual badges", () => {
    const badges = Array.from({ length: MAX_MANUAL_BADGES + 1 }, () => "nitro_gold").join(",");
    expect(() => parseManualBadges(badges)).toThrow(`maximum of ${MAX_MANUAL_BADGES}`);
  });

  test("uses PNG only for approved transparent-source exceptions", () => {
    expect(getBadgeAssetUrl("nitro_gold")).toContain(
      "@b97b49091bb08175ae56a11bf4f4a42d52d12380/",
    );
    expect(getBadgeAssetUrl("gifting_patron")).toContain("/png/gifting_patron.png");
    expect(getBadgeAssetUrl("application_premium")).toContain(
      "/png/application_premium.png",
    );
    expect(getBadgeAssetUrl("nitro_gold")).toContain("/svg/nitro_gold.svg");
  });

  test("embeds SVG responses as inert data images", async () => {
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue(
      new Response('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>'),
    ) as typeof fetch;

    try {
      const asset = await fetchBadgeAsset("nitro_ruby");
      expect(asset.dataUri).toMatch(/^data:image\/svg\+xml;base64,/);
      expect(Buffer.from(asset.dataUri.split(",")[1], "base64").toString()).toContain("<svg");
    } finally {
      global.fetch = originalFetch;
    }
  });

  test("accepts upstream SVG documents with a doctype", async () => {
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue(
      new Response(
        '<?xml version="1.0"?><!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd"><svg xmlns="http://www.w3.org/2000/svg"><image href="data:image/png;base64,iVBORw0KGgo="/></svg>',
      ),
    ) as typeof fetch;

    try {
      const asset = await fetchBadgeAsset("gifting_legend");
      expect(asset.dataUri).toMatch(/^data:image\/svg\+xml;base64,/);
      expect(Buffer.from(asset.dataUri.split(",")[1], "base64").toString()).not.toContain(
        "<!DOCTYPE",
      );
    } finally {
      global.fetch = originalFetch;
    }
  });

  test("removes an exported opaque canvas without removing black badge details", async () => {
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue(
      new Response(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72"><path d="M0 0 C23.76 0 47.52 0 72 0 C72 23.76 72 47.52 72 72 C48.24 72 24.48 72 0 72 C0 48.24 0 24.48 0 0 Z" style="fill: rgb(70, 196, 108);"></path><path d="M10 10 L20 20 Z" style="fill: rgb(0, 0, 0);"></path></svg>',
      ),
    ) as typeof fetch;

    try {
      const asset = await fetchBadgeAsset("hypesquad_balance");
      const embeddedSvg = Buffer.from(asset.dataUri.split(",")[1], "base64").toString();
      expect(embeddedSvg).not.toContain("M0 0 C23.76");
      expect(embeddedSvg).toContain("M10 10 L20 20 Z");
    } finally {
      global.fetch = originalFetch;
    }
  });

  test("rejects SVG responses with active or external content", async () => {
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue(
      new Response('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
    ) as typeof fetch;

    try {
      await expect(fetchBadgeAsset("nitro_silver")).rejects.toThrow("self-contained SVG");
    } finally {
      global.fetch = originalFetch;
    }
  });

  test("validates the PNG signature for approved exceptions", async () => {
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue(new Response("not a png")) as typeof fetch;

    try {
      await expect(fetchBadgeAsset("gifting_patron")).rejects.toThrow("PNG content");
    } finally {
      global.fetch = originalFetch;
    }
  });

  test("rejects oversized responses before reading their body", async () => {
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue(
      new Response("<svg/>", { headers: { "content-length": "999999" } }),
    ) as typeof fetch;

    try {
      await expect(fetchBadgeAsset("nitro_bronze")).rejects.toThrow("size limit");
    } finally {
      global.fetch = originalFetch;
    }
  });

  test("rejects failed CDN responses without caching the failure", async () => {
    const originalFetch = global.fetch;
    const fetchMock = jest.fn().mockResolvedValue({ ok: false, status: 503 });
    global.fetch = fetchMock as typeof fetch;

    try {
      await expect(fetchBadgeAsset("nitro_opal")).rejects.toThrow("HTTP 503");
      await expect(fetchBadgeAsset("nitro_opal")).rejects.toThrow("HTTP 503");
      expect(fetchMock).toHaveBeenCalledTimes(2);
    } finally {
      global.fetch = originalFetch;
    }
  });
});
