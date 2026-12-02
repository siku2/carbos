import {
  ChannelStore,
  GuildStore,
  PresenceStore,
  RelationshipStore,
  UserStore,
  VoiceStateStore,
} from "@webpack/common";
import type { Session } from "./log.ts";

interface ChangeSource {
  addChangeListener(listener: () => void): void;
  removeChangeListener(listener: () => void): void;
}

// Discord's ActivityType.PLAYING.
const playing = 0;

/** Every store the sessions are read from. */
export const sources = (): ChangeSource[] => [
  RelationshipStore,
  VoiceStateStore,
  PresenceStore,
  ChannelStore,
  GuildStore,
  UserStore,
];

/** What the user and their friends are doing right now. */
export function sessions(): Session[] {
  const userIds = [...RelationshipStore.getFriendIDs()];
  const selfId = UserStore.getCurrentUser()?.id;
  if (selfId) userIds.push(selfId);

  const sessions: Session[] = [];
  for (const userId of userIds) {
    const channelId = VoiceStateStore.getVoiceStateForUser(userId)?.channelId;
    if (channelId) {
      const channel = ChannelStore.getChannel(channelId);
      const guildId = channel?.guild_id || null;
      sessions.push({
        userId,
        subject: {
          kind: "voice",
          channelId,
          channelName: channel?.name || null,
          guildId,
          guildName: (guildId && GuildStore.getGuild(guildId)?.name) || null,
        },
      });
    }

    for (const activity of PresenceStore.getActivities(userId)) {
      if ((activity.type as number) !== playing) continue;
      const startedAt = activity.timestamps?.start;
      sessions.push({
        userId,
        subject: {
          kind: "game",
          applicationId: activity.application_id ?? null,
          name: activity.name,
        },
        ...(startedAt === undefined ? {} : { startedAt: Number(startedAt) }),
      });
    }
  }
  return sessions;
}
