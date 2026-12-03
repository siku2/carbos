import type { Patch } from "@utils/types";

type Rule = Omit<Patch, "plugin" | "predicate">;

// Checked against Discord build 684718.
export const patches = {
  shop: [
    // Shop item in the DM sidebar
    {
      find: '"discord-shop"',
      replacement: {
        match:
          /\(0,\i\.jsx\)\(\i,\{selected:\i\.startsWith\(\i\.\i\.COLLECTIBLES_SHOP\),/,
        replace: "null&&$&",
      },
    },
    // Shop marketing banner at the top of Settings > Profiles
    {
      find: ".COLLECTIBLES_PROFILE_SETTINGS_UPSELL,location_stack:",
      replacement: {
        match:
          /function\(\)\{(?=let \i,\i,\i,\i,\{analyticsLocations:\i\}=\(0,\i\.\i\)\(\i\.\i\.COLLECTIBLES_PROFILE_SETTINGS_UPSELL\))/,
        replace: "$&return null;",
      },
    },
    // Shop icon button on your own profile
    {
      find: 'action:"VISIT_SHOP",icon:',
      replacement: {
        match: /return(?=\(0,\i\.jsx\)\(\i\.\i,\{action:"VISIT_SHOP",icon:)/,
        replace: "return null;return",
      },
    },
    // Shop and Orbs results in the quick switcher
    {
      find: "},queryInAppNavigations(",
      replacement: {
        match: /(\[\i\.\i\.(?:SHOP|SHOP_ORBS_TAB)\]:)(?=\[)/g,
        replace: "$1null&&",
      },
    },
    // Shop stop in Alt+Up/Down DM navigation
    {
      find: '"navigateToChannel"',
      replacement: {
        match: /\i\.\i\.COLLECTIBLES_SHOP,(?=\i\.\i\.getSetting\(\)\?)/,
        replace: "null,",
      },
    },
    // Game server hosting shop button on the activity panel game card
    {
      find: 'buttonVariant:"shop"',
      replacement: {
        match: /(\i=)\i(\?\(0,\i\.jsx\)\(\i,\{gameName:\i,runningGameId:)/,
        replace: "$1!1$2",
      },
    },
  ],
  quests: [
    // Quests item in the DM sidebar
    {
      find: '"discord-shop"',
      replacement: {
        match:
          /\(0,\i\.jsx\)\(\i,\{selected:\i\.startsWith\(\i\.\i\.QUEST_HOME\)\},"quests"\)/,
        replace: "null",
      },
    },
    // Quest bar / sponsored dock above the user panel
    {
      find: '"useNoFillAd"',
      replacement: {
        match:
          /function\(\)\{(?=let \i=\(0,\i\.\i\)\(\),\i=\(0,\i\.\i\)\(\i\.\i\.DESKTOP_ACCOUNT_PANEL_AREA,"useNoFillAd"\))/,
        replace: "$&return null;",
      },
    },
    // Fetching quests and sponsored quest decisions, which feed every quest placement
    {
      find: '"QuestActionCreators.fetchQuestToDeliver"',
      replacement: [
        {
          match:
            /async function \i\(\)\{(?=if\(\i\.\i\.isFetchingCurrentQuests\)return;)/,
          replace: "$&return;",
        },
        {
          match:
            /async function \i\(\i,\i\)\{(?=let \i=arguments\.length>2&&void 0!==arguments\[2\]&&arguments\[2\],\i=Date\.now\(\),\i=\i\.recordQuestRequestAttempt\("\/quests\/decision")/,
          replace: "$&return;",
        },
      ],
    },
    // Orbs balance row and Orb wallet in the account popout
    {
      find: '"UserProfileAccountPopout"',
      replacement: {
        match: /\i(?=&&\(0,\i\.jsx\)\(\i,\{popoutContainerRef:\i,scrollerRef:)/,
        replace: "!1",
      },
    },
    // Quests and quest Orbs results in the quick switcher
    {
      find: "},queryInAppNavigations(",
      replacement: {
        match: /(\[\i\.\i\.(?:QUEST_ORBS|QUEST_HOME)\]:)(?=\[)/g,
        replace: "$1null&&",
      },
    },
    // Quests stop in Alt+Up/Down DM navigation
    {
      find: '"navigateToChannel"',
      replacement: { match: /,\i\.\i\.QUEST_HOME\](?=\.filter)/, replace: "]" },
    },
  ],
  nitro: [
    // Nitro item in the DM sidebar and the referral popovers anchored to it
    {
      find: '"nitro-tab-group"',
      replacement: {
        match:
          /shouldShowNitroTab:\i,showReferralProgramPopover:\i,canShowReferralIncentivePopover:\i(?=,shouldShowMessageRequestsRow:\i,shouldShowFamilyCenterRow:\i,selectedChannelId:\i\}\))/,
        replace:
          "shouldShowNitroTab:!1,showReferralProgramPopover:!1,canShowReferralIncentivePopover:!1",
      },
    },
    // Nitro section in user settings
    {
      find: ".NITRO_SIDEBAR_ITEM,{",
      replacement: {
        match: /\.NITRO_SIDEBAR_ITEM,\{/,
        replace: "$&usePredicate:()=>!1,",
      },
    },
    // Gifting badge tiers and 'Gift Nitro' button in Gift Inventory settings
    {
      find: ".GIFTING_BADGE_CATEGORY,{",
      replacement: {
        match:
          /(\.GIFTING_BADGE_CATEGORY,\{useTitle:[^}]*?usePredicate:)\(\)=>/,
        replace: "$1()=>!1&&",
      },
    },
    // Gift card marketing banner in Gift Inventory settings
    {
      find: '"GiftInventoryMarketingBanner"',
      replacement: {
        match: /usePredicate:\(\)=>\i\("GiftInventoryMarketingBanner"\)/,
        replace: "usePredicate:()=>!1",
      },
    },
    // Gift button in the chat input bar
    {
      find: '"ChannelTextAreaButtons"',
      replacement: { match: /\i\.gifts\?\.button!=null(?=&&)/, replace: "!1" },
    },
    // Chat bar gift button component itself, with its promo animations and coachmarks
    {
      find: '"ChannelPremiumGiftButton"',
      replacement: {
        match:
          /\i=\i\.memo\(function\(\i\)\{(?=let\{disabled:\i,channel:\i\}=\i,\{analyticsLocations:\i\}=\(0,\i\.\i\)\(\i\.\i\.GIFT_BUTTON\))/,
        replace: "$&return null;",
      },
    },
    // Client-injected 'Gifting Prompt' ephemeral messages in friend DMs
    {
      find: 'username:"Gifting Prompt"',
      replacement: {
        match: /sendGiftingPromptSystemMessage\(\i,\i\)\{/,
        replace: "$&return;",
      },
    },
    // Friend anniversary 'Gift' row variant in the Friends list
    {
      find: '"gift-intent-friend-row"',
      replacement: {
        match:
          /\i===\i\.\i\.FRIEND_ANNIVERSARY&&0===\i\?(?=\(0,\i\.jsx\)\(\i,\{ref:this\.peopleListItemRef)/,
        replace: "!1?",
      },
    },
    // Gift overlay button on wishlist item cards
    {
      find: "showOverlayButton:!",
      replacement: {
        match:
          /(\i)=(\i)&&(\i);return\{onBodyClick:\1\?\i:(\i),onOverlayClick:\3\?\i:\i,showOverlayButton:!\3\|\|!\2,routesToGift:\1/,
        replace:
          "$1=!1;return{onBodyClick:$4,onOverlayClick:$4,showOverlayButton:!1,routesToGift:!1",
      },
    },
    // Wishlist gifting breadcrumb and Nitro gift recommendation in the DM profile sidebar
    {
      find: 'location:"UserProfileSidebarWishlistBreadcrumb"',
      replacement: {
        match:
          /function \i\(\i\)\{(?=let\{isLoading:\i,unownedWishlistItems:\i,canSeeWishlist:)/,
        replace: "$&return null;",
      },
    },
    // Gift button on voice call tiles for game shop items
    {
      find: '"SocialLayerCommerceGameDetailsButton"',
      replacement: {
        match:
          /M:function\(\i\)\{(?=let\{userId:\i,applicationId:\i,channel:\i,hideWhenInactive:)/,
        replace: "$&return null;",
      },
    },
    // Gifting panel button in the stream header for game shop items
    {
      find: 'positionKey:"feature-card-version"',
      replacement: {
        match: /if\(null==\i\|\|null==\i\)return\{isAppIcon:!1\};/,
        replace: "return{isAppIcon:!1};",
      },
    },
    // Nitro upsell button next to the chat bar character counter
    {
      find: ".CHARACTER_COUNT)",
      replacement: {
        match: /(\i)=null!=\i\.upsellLongMessages&&!\i,/,
        replace: "$1=!1,",
      },
    },
    // Emoji picker: floating 'Unlock with Nitro' bar
    {
      find: '"emoji_picker_list"',
      all: true,
      replacement: {
        match:
          /showUpsell:\i,(?=text:\(\i=\(0,\i\.\i\)\(\i\.PremiumTypes\.TIER_2\))/,
        replace: "showUpsell:!1,",
      },
    },
    // Emoji picker: other servers' locked emoji sections and locked emojis inside sections
    {
      find: "sectionCollapsedToThreeRows:",
      replacement: [
        {
          match:
            /((\i)=\(0,\i\.\i\)\(\i\),\i=\(0,\i\.\i\)\(\i,\i\.PremiumTypes\.TIER_2\)[\s\S]*?)(0!==\i\.locked\.length&&)([\s\S]*?\(0,\i\.\i\)\(\i\))(?=\)for\(let \i of \i\))/,
          replace: "$1$2&&$3$4&&$2",
        },
        {
          match: /(\i)=(\i)\.concat\(\i\),(\i)=(\i)\.guild,/,
          replace: "$1=$2,$3=$4.guild,",
        },
      ],
    },
    // Emoji picker: super reaction toggle for non-Nitro users
    {
      find: ".SUPER_REACTION_TOGGLE_EDUCATION_DESKTOP]",
      all: true,
      replacement: {
        match:
          /(function \i\((\i)\)\{)(?=let\{checked:\i,(?:hasNitro:\i,)?onClick:\i,buttonRef:\i\}=\2)/,
        replace: "$1if(!$self.hasNitro())return null;",
      },
    },
    // Emoji picker category sidebar: drop other servers for non-Nitro users so it stays aligned with the emoji list
    {
      find: "getEmojiUnavailableReasons({",
      replacement: {
        match:
          /((\i)=\(0,\i\.\i\)\(\i\),\i=\i\.useMemo\(\(\)=>\{let \i=\i\.getGroupedCustomEmoji\(\)[\s\S]*?)(\i)(\|\|\(\i=\i\.filter\(\i=>\i\.type===\i\.\i\.GUILD\?)/,
        replace: "$1$3&&$2$4",
      },
    },
    // Super reactions by others: Nitro upsell in the hover tooltip and the upsell modal on click for non-Nitro users
    {
      find: '"super reaction tooltip upsell"',
      replacement: [
        {
          match:
            /\i\?null:(?=\(0,\i\.jsx\)\("div",\{className:\i\(\)\(\i\.\i,\i\.\i\),children:\(0,\i\.jsxs\)\("div",\{children:\[\(0,\i\.jsx\)\(\i\.E,\{variant:"body-sm\/normal","aria-label":"super reaction tooltip upsell")/,
          replace: "!0?null:",
        },
        {
          match:
            /return void\(0,\i\.\i\)\((?=\{analytics:\{type:\i\.\i\.BURST_REACTION_UPSELL)/,
          replace: "return void(",
        },
      ],
    },
    // Sticker picker: Nitro-locked server sections, locked search results, floating upsell bar, empty-state Nitro upsell
    {
      find: '"sticker-search-nitro"',
      replacement: [
        {
          match: /return\{\.\.\.\i,stickers:\i,isNitroLocked:!0\}/,
          replace: "return null",
        },
        {
          match:
            /(\i===\i\.\i\.SENDABLE\?\i\.push\(\i\):)\i===\i\.\i\.SENDABLE_WITH_PREMIUM&&/,
          replace: "$1!1&&",
        },
        {
          match: /\i\|\|\i\.Fr(?=\)return\{onScroll:\i,upsell:null\})/,
          replace: "!0",
        },
        {
          match:
            /(function \i\(\i\)\{)(let\{className:\i\}=\i;\(0,\i\.\i\)\(\);let\{analyticsLocations:\i\}=\(0,\i\.\i\)\(\i\.\i\.EMPTY_STATE\))/,
          replace: "$1return null;$2",
        },
      ],
    },
    // Soundboard picker: other servers' Nitro-locked sound sections and the floating Nitro upsell bar
    {
      find: "SOUND_PICKER_FLOATING_UPSELL}",
      replacement: [
        {
          match:
            /\i\.length>0&&\i\.push\(\{categoryInfo:\{type:\i\.\i\.GUILD,guild:\i,isNitroLocked:!(\i)\}/,
          replace: "$1&&$&",
        },
        {
          match: /\(\)=>\i\?(?=\(0,\i\.jsx\)\(\i\.d,\{showUpsell:)/,
          replace: "()=>!1?",
        },
      ],
    },
    // Soundboard quick access popout: Nitro upsell row under the sounds
    {
      find: '"suggested_sounds_upsell"',
      replacement: {
        match:
          /\i&&\(0,\i\.jsx\)\(\i,\{analyticsLocations:\i,voiceGuildId:\i\}\)/,
        replace: "null",
      },
    },
    // Go Live modal: SD/HD pill toggle and the locked 'Get Nitro' bar for users who cannot stream in high quality
    {
      find: 'group:"frame-rate"',
      replacement: [
        {
          match:
            /let (\i)=!\i\.\i\.canStreamQuality\(\i\.\i\.StreamQuality\.HIGH,\i\)/,
          replace: "let $1=!1",
        },
        {
          match:
            /(function \i\(\i\)\{let\{label:(\i)\}=\i;return)\(0,\i\.jsxs\)\("div",\{className:\i\.\i,children:\[\i,\(0,\i\.jsx\)\(\i\.NitroWheelIcon,\{size:"xs",color:\i\.\i\.unsafe_rawColors\.GUILD_BOOSTING_PINK\}\)\]\}\)\}/,
          replace: "$1 $2}",
        },
        {
          match:
            /(let\{value:(\i)\}=\i;return)(?=\(0,\i\.jsx\)\(\i\.\i,\{group:"resolution",.{0,400}?if\(!\(0,(\i\.\i)\)\((\i),\i,(\i),(\i\.default\.getCurrentUser\(\)),(\i)\)\))/,
          replace: "$1!(0,$3)($4,$2,$5,$6,$7)?null:",
        },
        {
          match:
            /\.map\((\i)=>(?=\(0,\i\.jsx\)\(\i\.\i,\{group:"frame-rate",.{0,400}?if\(!\(0,(\i\.\i)\)\((\i),(\i),\i,(\i\.default\.getCurrentUser\(\)),(\i)\)\))/,
          replace: ".map($1=>!(0,$2)($3,$4,$1,$5,$6)?null:",
        },
        {
          match:
            /return (\i)\(\),\i\(\{analyticsLocation:\i\.\i\.GO_LIVE_MODAL_SETTINGS_SELECTION\}\)/g,
          replace: "return $1()",
        },
      ],
    },
    // Nitro referral 'share HD streaming' button shown on other users' streams
    {
      find: 'location:"HD_STREAMING_CONTEXTUAL_UPSELL"',
      replacement: {
        match:
          /(location:"HD_STREAMING_CONTEXTUAL_UPSELL"\}\)\.enabled;return )/,
        replace: "$1null;",
      },
    },
    // 'Nitro' upload badge on large attachments
    {
      find: '"nitro-upload-badge"',
      replacement: {
        match: /return \i\.useConfig\(\{location:\i\}\)/,
        replace: "return{showNitroUploadBadge:!1}",
      },
    },
    // File too large: show the plain error dialog
    {
      find: '"UPLOAD_ERROR_MODAL_KEY";',
      replacement: {
        match:
          /(?<=return )\i(?=\?\(0,\i\.jsx\)\(\i\.\i,\{transitionState:\i,onClose:\i,handleLearnMore:)/,
        replace: "!1",
      },
    },
    // 'Get Nitro to use animated avatars/banners' header in the avatar/banner upload dialog
    {
      find: ".PREMIUM_PREVIEW_UPSELL_HEADER)",
      replacement: {
        match: /return\[\i\.\i\.BANNER,\i\.\i\.AVATAR\]\.includes\(\i\)&&\i\?/,
        replace: "return null;$&",
      },
    },
    // Profile settings: shop/collectibles banner, 'Try It Out' Nitro section and the floating 'Get Nitro' bar
    {
      find: ".USER_SETTINGS_TRY_OUT_PREMIUM)",
      replacement: [
        {
          match:
            /\(0,\i\.jsx\)\(\i,\{\}\),(?=\(0,\i\.jsx\)\(\i,\{profilePreview:)/,
          replace: "",
        },
        {
          match: /shouldShow:\i,isVisible:/,
          replace: "shouldShow:!1,isVisible:",
        },
        {
          match:
            /(\i&&!\i&&\(0,\i\.jsx\)\(\i\.\i,\{className:\i\.\i,showUpsell:)/,
          replace: "!1&&$1",
        },
      ],
    },
    // Per-server profile settings: Nitro-locked fields
    {
      find: '"GuildIdentitySettingsPage: user cannot be undefined"',
      replacement: {
        match:
          /(PREMIUM_GUILD_MEMBER_PROFILE_UPSELL_INLINE\)\)\)\},\[\i,\i\]\),\i\))\?/,
        replace: "$1?null:!1?",
      },
    },
    // Appearance: Nitro app icon picker
    {
      find: '"HexagonCampaignAppIconSetting"',
      replacement: [
        {
          match: /APPEARANCE_IN_APP_ICON,\{/,
          replace: "$&usePredicate:()=>!1,",
        },
        {
          match:
            /usePredicate:(\(\)=>\(0,\i\.\i\)\(\i\.\i\.APP_ICON,"HexagonCampaignAppIconSetting"\)!==\i\.\i\.HIDDEN)(.{0,3000}?APPEARANCE_IN_APP_ICON_CATEGORY,\{)/,
          replace: "usePredicate:$1$2usePredicate:$1,",
        },
        {
          match:
            /(APPEARANCE_IN_APP_ICON_CATEGORY,\{.{0,300}?useHeaderDecoration:function\(\)\{)/,
          replace: "$1return null;",
        },
      ],
    },
    // Appearance: 'preview client themes' header button that leads into the Nitro theme preview
    {
      find: '"open-client-themes-button"',
      replacement: {
        match:
          /\i\|\|\i\?null:(?=\{type:\i\.\i\.BUTTON_GROUP,buttons:\[\{id:"open-client-themes-button")/,
        replace: "!0?null:",
      },
    },
    // Appearance: Nitro client theme
    {
      find: "APPEARANCE_CUSTOM_THEMES_UPSELL,{",
      replacement: [
        {
          match: /(APPEARANCE_CLIENT_THEMES,\{.{0,120}?)usePredicate:/,
          replace: "$1usePredicate:()=>!1,_usePredicate:",
        },
        {
          match: /(APPEARANCE_CUSTOM_THEMES_UPSELL,\{.{0,200}?)usePredicate:/,
          replace: "$1usePredicate:()=>!1,_usePredicate:",
        },
      ],
    },
    // Camera settings: Nitro 'custom video background' upsell tile
    {
      find: "onAddBackgroundImage:",
      replacement: {
        match:
          /(\i\?\(0,\i\.jsx\)\(\i,\{onAddBackgroundImage:\i,disabled:\i\}\)):\(0,\i\.jsx\)\(\i,\{onClick:\i\}\)/,
        replace: "$1:null",
      },
    },
    // Orb wallet: 'Get Nitro for an orb multiplier' card
    {
      find: ".ORB_WALLET_PRIMARY_CARD_NITRO_UPSELL_CTA}",
      replacement: {
        match:
          /return null==\i\|\|\i\?null:(?=\(0,\i\.jsx\)\(\i,\{title:[^}]{0,300}buttonVariant:"expressive")/,
        replace: "return null;",
      },
    },
    // Nitro upsells in the profile editor
    {
      find: '"UserProfileModalV2EditingPanel"',
      replacement: [
        {
          match: /hasGradientBackground:\i(?=,children)/,
          replace: "hasGradientBackground:!1",
        },
        {
          match:
            /(\i)&&\((\i)\?(\(0,\i\.jsx\)\(\i,\{\}\)):\(0,\i\.jsx\)\(\i,\{\}\)\)(?=,\i&&\(0,\i\.jsx\)\(\i,\{\}\),\(0,\i\.jsx\)\(\i,\{user:\i,guildId:)/,
          replace: "$1&&$2&&$3",
        },
        {
          match:
            /,\i&&\(0,\i\.jsxs\)\(\i\.Fragment,\{children:\[\(0,\i\.jsx\)\(\i,\{user:\i\}\),\(0,\i\.jsx\)\(\i,\{\}\)\]\}\)(?=\]\}\)\}\))/,
          replace: "",
        },
      ],
    },
  ],
  boosts: [
    // Server Boost section in user settings
    {
      find: ".NITRO_SIDEBAR_ITEM,{",
      replacement: {
        match: /\.PREMIUM_GUILD_SUBSCRIPTIONS_SIDEBAR_ITEM,\{/,
        replace: "$&usePredicate:()=>!1,",
      },
    },
    // Boost goal progress bar and the Server Boosts row at the top of the channel list
    {
      find: '"GuildPowerupsProgressBarUI"',
      replacement: [
        {
          match:
            /\i\.premiumProgressBarEnabled&&\i>0&&(?=\i\.push\(\i\.\i\.GUILD_PREMIUM_PROGRESS_BAR\))/,
          replace: "!1&&",
        },
        {
          match: /,\i&&(?=\i\.push\(\i\.\i\.GUILD_BOOSTS\))/,
          replace: ",!1&&",
        },
      ],
    },
    // Server Boost item in the guild header dropdown menu
    {
      find: 'navId:"guild-header-popout"',
      replacement: {
        match: /\(0,\i\.jsx\)\(\i\.Dr,\{id:"premium-subscribe",/,
        replace: "!1&&$&",
      },
    },
    // Boost step in the new server welcome checklist
    {
      find: 'key:"boost"',
      replacement: { match: /\i(?=\?\{key:"boost",)/, replace: "!1" },
    },
    // Shared Boost purchase button
    {
      find: /applicationId:\i,handleSubscribeModalClose:\i,withHighlight:/,
      replacement: {
        match:
          /A:function\(\i\)\{(?=let\{analyticsLocation:\i,analyticsSourceLocation:\i,guild:\i,buttonText:)/,
        replace: "$&return null;",
      },
    },
    // Boost upsell banner in guild settings emoji, sticker and soundboard pages
    {
      find: ".GUILD_BOOSTING_UPSELL_BANNER)",
      replacement: {
        match:
          /function \i\(\i\)\{(?=let\{header:\i,text:\i,analyticsLocation:\i,guild:\i,className:)/,
        replace: "$&return null;",
      },
    },
    // Boost button and learn-more link in new-style boost system messages
    {
      find: 'location:"UserPremiumGuildSubscription"',
      replacement: {
        match: /(showCta:)\i(?=\}\):\(0,\i\.jsx\)\(\i,\{\.\.\.\i\}\))/,
        replace: "$1!1",
      },
    },
    // Full-screen boost perks marketing modal
    {
      find: '"BoostedGuildPerksModalConnected"',
      replacement: {
        match:
          /function \i\(\i\)\{(?=let\{guildId:\i,location:\i,scrollToPowerupCards:)/,
        replace: "$&return;",
      },
    },
    // Boost upsell modal opened by locked server perks
    {
      find: "PREMIUM_GUILD_UPSELL_MODAL}`",
      replacement: { match: /A:function\(\i,\i\)\{/, replace: "$&return;" },
    },
  ],
  promotions: [
    // Promo content marked as dismissed in every dismissed check
    {
      find: "useDcfNewUserCooldown",
      replacement: {
        match:
          /function \i\((\i)\)\{(?=return!\i\.\i\.newUserMinAgeRequiredOverridden)/,
        replace: "$&if($self.hidesContent($1))return!0;",
      },
    },
    // Promo content never picked to show
    {
      find: 'case"time_recurring_snowflake_bound":return!',
      replacement: {
        match: /z:function\((\i),\i,\i\)\{/,
        replace: "$&if($self.hidesContent($1.content))return!1;",
      },
    },
    // Collaboration campaign perks
    {
      find: ".SOURCE_HEXAGON_CAMPAIGN)",
      replacement: {
        match: /U5:function\(\i\)\{/,
        replace: '$&return"hidden";',
      },
    },
    // Collaboration campaign switched off
    {
      find: '"2026-09-hexagon-campaign-client"',
      replacement: [
        { match: /dc:function\(\i\)\{/, replace: "$&return!1;" },
        { match: /dp:function\(\i\)\{return /, replace: "$&!1&&" },
      ],
    },
    // NoticeStore: skip promo nagbar types while picking the notice, so a promo can neither show nor mask a real notice
    {
      find: 'static displayName="NoticeStore"',
      replacement: {
        match: /if\(null==(\i)\[(\i)\]\)continue;/,
        replace: "if(null==$1[$2]||$self.isPromoNotice($2))continue;",
      },
    },
    // PromotionsStore: no marketing components on any surface, no gift promotion, no marketing moment
    {
      find: 'static displayName="PromotionsStore"',
      replacement: [
        {
          match: /getMarketingComponentsBySurfaceAcrossPromotions\(\i\)\{/,
          replace: "$&return[];",
        },
        {
          match: /getMarketingComponentByKind\(\i\)\{/,
          replace: "$&return null;",
        },
        {
          match: /getActiveMarketingComponentsBySurfaceUnprioritized\(\i\)\{/,
          replace: "$&return[];",
        },
        { match: /getGiftPromotion\(\)\{/, replace: "$&return null;" },
        {
          match: /getMarketingMomentPromotion\(\)\{/,
          replace: "$&return null;",
        },
      ],
    },
    // Marketing moment announcement modal that opens on ACTIVE_PROMOTIONS_FETCH_SUCCESS from the raw action, bypassing PromotionsStore
    {
      find: '"PremiumServerDriveAnnouncementModal"',
      replacement: {
        match: /maybeOpenServerDriveAnnouncementModal=\(\i,\i,\i\)=>\{/,
        replace: "$&return!1;",
      },
    },
    // Inbox / For You: drop server lifecycle
    {
      find: 'static displayName="NotificationCenterItemsStore"',
      replacement: {
        match:
          /get items\(\)\{return (\i\.isDataStale\?\i\.staleNotifCenterItems:\i\.notifCenterItems)\}/,
        replace: "get items(){return $self.filterInboxItems($1)}",
      },
    },
    // Changelog DM
    {
      find: 'static displayName="ReadStateStore"',
      replacement: {
        match: /(if\(\(0,\i\.\i\)\(\i\)&&\i>0\)return )1;/,
        replace: "$1 0;",
      },
    },
    // No desktop notification or sound for changelog
    {
      find: '"reason:restricted_hours"',
      replacement: {
        match: /(\i\.type===\i\.\i\.CHANGELOG&&\()(?=null==\i\.changelog_id)/,
        replace: "$1!0||",
      },
    },
  ],
} satisfies Record<string, Rule[]>;
