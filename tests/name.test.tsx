import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { name } from "../src/displayables/Name";
import { UserProperties } from "../src/helpers/discord";
import { ParamsSchema } from "../src/schema";

const user: UserProperties = {
  username: "maximum_length_discord_username_example",
  displayName: "Badge Test",
  id: "12345678901234567",
  avatarURL: Promise.resolve(null),
  avatarDecorationURL: null,
  isDecorationAnimated: false,
  isAvatarAnimated: false,
  bannerURL: null,
  accentColor: null,
  presence: null,
  flags: null,
};

const colors = {
  colorB1: "#000000",
  colorB2: "#000000",
  colorB3: "#000000",
  colorT1: "#ffffff",
  colorT2: "#ffffff",
};

describe("profile name badges", () => {
  test("keeps rendering available badges when one CDN request fails", async () => {
    const options = ParamsSchema.parse({
      badges: "supports_application_commands,uses_automod",
    });
    const originalFetch = global.fetch;
    global.fetch = jest.fn((url: string | URL | Request) => {
      if (url.toString().includes("uses_automod")) {
        return Promise.resolve(new Response("Unavailable", { status: 503 }));
      }
      return Promise.resolve(
        new Response('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>'),
      );
    }) as typeof fetch;
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    const error = jest.spyOn(console, "error").mockImplementation(() => undefined);

    try {
      const serverProp = await name.fetchServerProp!({ user, options });
      const svg = renderToStaticMarkup(
        React.createElement(name.render, {
          user,
          options,
          colors,
          y: 0,
          bannerHeight: 180,
          serverProp,
        }),
      );

      expect(serverProp.badges).toHaveLength(1);
      expect(svg).toContain("data:image/svg+xml;base64,");
      expect(svg).not.toContain("cdn.jsdelivr.net");
      expect(warn).toHaveBeenCalledWith(
        "Unable to load Discord badge uses_automod.",
        expect.anything(),
      );
    } finally {
      error.mockRestore();
      warn.mockRestore();
      global.fetch = originalFetch;
    }
  });
});
