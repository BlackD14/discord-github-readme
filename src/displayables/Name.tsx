import React from "react";
import { DisplayableComponent } from "../types";
import { fontFamily } from "../helpers/fonts";
import { URItoBase64 } from "../helpers/utils";
import { BadgeAsset, fetchBadgeAsset, getDisplayableBadges } from "../helpers/badges";
import { StyledName } from "../components/StyledName";

interface NameServerProps {
  clanBadge: string | null;
  badges: BadgeAsset[];
}

export const name: DisplayableComponent<NameServerProps> = {
  fetchServerProp: async ({ user, options }) => {
    // Server tags
    let clanBadge: string | null = null;
    if (user.serverTag && user.serverTag.identity_guild_id && user.serverTag.badge) {
      clanBadge = await URItoBase64(
        `https://cdn.discordapp.com/clan-badges/${user.serverTag.identity_guild_id}/${user.serverTag.badge}.png?size=32`
      );
    }

    // Profile badges
    const userBadges = getDisplayableBadges(user.flags, options.badges);
    const badgeResults = await Promise.allSettled(userBadges.map(fetchBadgeAsset));
    const badges = badgeResults.flatMap((result, index) => {
      if (result.status === "fulfilled") return [result.value];
      console.warn(`Unable to load Discord badge ${userBadges[index]}.`, result.reason);
      return [];
    });

    return { clanBadge, badges };
  },
  render: ({ user, options, colors, y, bannerHeight, serverProp }) => {
    const { clanBadge, badges } = serverProp || { clanBadge: null, badges: [] };

    const badgeSize = badges.length > 12 ? 16 : badges.length > 10 ? 20 : badges.length > 6 ? 24 : 28;

    return (
      <g>
        <StyledName
          text={user.displayName}
          options={options}
          colors={colors}
          x={40}
          y={y + bannerHeight + 93 + 40}
          fontSize={44}
          fontWeight={800}
          idKey="standard"
        />
        <foreignObject x={40} y={y + bannerHeight + 93 + 50} height={40} width={620}>
          <div
            // @ts-expect-error React's HTML typings do not expose the XHTML namespace attribute.
            xmlns="http://www.w3.org/1999/xhtml"
            style={{
              color: colors.colorT2,
              fontFamily: fontFamily,
              fontSize: "22px",
              display: "flex",
              gap: "0.75rem",
              alignItems: "center",
            }}
          >
            <span
              style={{
                minWidth: 0,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {user.username}
              {options.pronouns && ` \u2022 ${options.pronouns}`}
            </span>
            {clanBadge && (
              <span
                style={{
                  display: "inline-flex",
                  flexShrink: 0,
                  alignItems: "center",
                  borderRadius: "0.75rem",
                  padding: "0 0.5rem",
                  border: "2px solid rgba(108, 111, 121, 0.65)",
                  fontSize: "20px",
                }}
              >
                <img
                  src={clanBadge}
                  alt=""
                  height="20"
                  width="20"
                  style={{ clipPath: "inset(0% round 5px)" }}
                />
                <span style={{ fontWeight: "600" }}>{user.serverTag?.tag}</span>
              </span>
            )}
            <div
              style={{
                display: "flex",
                flexShrink: 0,
                gap: "3px",
                marginLeft: "auto",
              }}
            >
              {badges.map((badge) => (
                <img
                  key={badge.id}
                  src={badge.dataUri}
                  alt=""
                  width={badgeSize}
                  height={badgeSize}
                />
              ))}
            </div>
          </div>
        </foreignObject>
      </g>
    );
  },
};
