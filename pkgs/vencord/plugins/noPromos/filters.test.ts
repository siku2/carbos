import assert from "node:assert/strict";
import { test } from "node:test";
import { hidesContent } from "./filters.ts";

test("hides promo content", () => {
  assert.equal(hidesContent("COLLECTIBLES_SHOP_ENTRY_MARKETING"), true);
  assert.equal(hidesContent("WHATS_NEW_REFERRAL_PROGRAM_NITRO_BADGE"), true);
  assert.equal(hidesContent(undefined), true);
});

test("keeps account and safety notices", () => {
  assert.equal(hidesContent("NAGBAR_BOUNCED_EMAIL_NOTICE"), false);
  assert.equal(hidesContent("NAGBAR_NOTICE_PASSKEY_BACKUP"), false);
  assert.equal(hidesContent("RIOT_CONNECTION_DEPRECATION"), false);
  assert.equal(hidesContent("GUILD_MEMBER_SAFETY_BANNER_NOTICE"), false);
});
