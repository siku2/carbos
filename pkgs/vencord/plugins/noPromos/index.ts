import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { findByPropsLazy } from "@webpack";
import { UserStore } from "@webpack/common";
import { hidesContent, promoInboxItems, promoNotices } from "./filters.ts";
import { patches } from "./patches.ts";

type Area = keyof typeof patches;

const area = (description: string) => ({
  description,
  type: OptionType.BOOLEAN as const,
  default: true,
  restartNeeded: true,
});

const settings = definePluginSettings({
  shop: area("Remove the Shop and its entry points"),
  quests: area("Remove Quests, the quest bar and Orbs"),
  nitro: area("Remove Nitro upsells and gift buttons"),
  boosts: area("Remove Server Boost upsells"),
  promotions: area(
    "Remove promo banners, pop-ups, tips and the changelog DM bubble",
  ),
});

// Discord's DismissibleContent enum, which maps ids to names and back.
const dismissibleContent: Record<number, string | undefined> = findByPropsLazy(
  "SEEN_LAUNCH_WELCOME_OR_REDESIGN",
  "NAGBAR_BOUNCED_EMAIL_NOTICE",
);

export default definePlugin({
  name: "NoPromos",
  description:
    "Removes the Shop, Quests, Nitro and Server Boost upsells and promotional pop-ups.",
  authors: [{ name: "siku2", id: 0n }],
  settings,

  patches: (
    Object.entries(patches) as [Area, (typeof patches)[Area]][]
  ).flatMap(([name, rules]) =>
    rules.map((rule) => ({ ...rule, predicate: () => settings.store[name] })),
  ),

  hidesContent(id: number): boolean {
    return hidesContent(dismissibleContent[id]);
  },

  hasNitro(): boolean {
    return (UserStore.getCurrentUser()?.premiumType ?? 0) > 0;
  },

  isPromoNotice(type: string): boolean {
    return promoNotices.has(type);
  },

  filterInboxItems<T extends { type: string }>(items: T[]): T[] {
    return items.filter((item) => !promoInboxItems.has(item.type));
  },
});
