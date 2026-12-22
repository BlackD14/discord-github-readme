import { BADGE_IDS as FRONTEND_BADGE_IDS } from "../frontend/src/lib/badges";
import { buildPreviewUrl, PreviewState } from "../frontend/src/lib/buildPreviewUrl";
import { BADGE_IDS } from "../src/helpers/badges";

const previewState: PreviewState = {
  userId: "12345678901234567",
  enableAboutMe: false,
  aboutMe: "",
  enableDecoration: true,
  enableSpotify: true,
  enableAnimation: true,
  theme: "dark",
  nitroColors: { primary: "#8180ff", accent: "#fe80c0" },
  customColors: {
    b1: "#111214",
    b2: "#313338",
    b3: "#505059",
    t1: "#ffffff",
    t2: "#d2d6d8",
  },
  pronouns: "",
  width: "512",
  overrideBanner: false,
  bannerUrl: "",
  bannerColor: "#000000",
  font: "ggsans",
  effect: "solid",
  nameColor1: "",
  nameColor2: "",
  badges: ["nitro_gold", "gifting_patron"],
};

describe("badge picker URL generation", () => {
  test("keeps the frontend catalog synchronized with backend validation", () => {
    expect(FRONTEND_BADGE_IDS).toEqual(BADGE_IDS);
  });

  test("adds selected badges to the standard card URL", () => {
    const url = new URL(buildPreviewUrl(previewState), "https://example.com");
    expect(url.searchParams.get("badges")).toBe("nitro_gold,gifting_patron");
  });

  test("does not add profile badges to layouts that cannot display them", () => {
    const compactUrl = new URL(buildPreviewUrl(previewState, "compact"), "https://example.com");
    const badgeUrl = new URL(buildPreviewUrl(previewState, "badge"), "https://example.com");

    expect(compactUrl.searchParams.has("badges")).toBe(false);
    expect(badgeUrl.searchParams.has("badges")).toBe(false);
  });
});
