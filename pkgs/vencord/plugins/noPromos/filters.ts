/** Notice bar types that only advertise. Discord's values equal the names. */
export const promoNotices: ReadonlySet<string> = new Set([
  "CHECKOUT_RECOVERY_NAGBAR",
  "COD_RELINK",
  "COLLECTIBLES_SHOP_NAGBAR",
  "CONNECT_SPOTIFY",
  "DETECTED_OFF_PLATFORM_PREMIUM_PERK_UPSELL",
  "DOWNLOAD_NAG",
  "GIFTING_PROMOTION_REMINDER",
  "OUTBOUND_PROMOTION",
  "PREMIUM_MARKETING_NAGBAR",
  "PREMIUM_REACTIVATE",
  "PREMIUM_TIER_0_TRIAL_ENDING",
  "PREMIUM_TIER_2_DISCOUNT_ENDING",
  "PREMIUM_TIER_2_TRIAL_ENDING",
  "PREMIUM_UNCANCEL",
  "QUEST_APP_UPSELL",
  "SURVEY",
  "YOUTUBE_3P_NAGBAR",
]);

/** Inbox item types that only advertise. */
export const promoInboxItems: ReadonlySet<string> = new Set([
  "lifecycle_item",
  "referral_program_entrypoint_reminder",
  "system_demo",
  "trending_content",
]);

// Dismissible content that carries account and safety notices.
const keptContent =
  /BOUNCED_EMAIL|DEPRECATION|PARENTAL|PASSKEY|PAST_DUE|SAFETY|UNSAFE/;

/** Whether to treat a dismissible content name as dismissed for good. */
export function hidesContent(name: string | undefined): boolean {
  return name === undefined || !keptContent.test(name);
}
