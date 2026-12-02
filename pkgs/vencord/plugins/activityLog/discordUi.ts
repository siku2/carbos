import {
  ApplicationStore,
  GuildStore,
  IconUtils,
  RelationshipStore,
  RestAPI,
  UserStore,
  useEffect,
  useState,
  useStateFromStores,
} from "@webpack/common";
import type { Subject } from "./log.ts";

export interface Person {
  readonly name: string;
  readonly avatar: string | undefined;
}

export function usePerson(userId: string): Person {
  const user = useStateFromStores([UserStore], () => UserStore.getUser(userId));
  const nick = useStateFromStores([RelationshipStore], () =>
    RelationshipStore.getNickname(userId),
  );
  return {
    name: nick ?? user?.globalName ?? user?.username ?? userId,
    avatar: user?.getAvatarURL(undefined, 80, false),
  };
}

/** Without hooks, for the people menu. */
export function person(userId: string): Person {
  const user = UserStore.getUser(userId);
  return {
    name:
      RelationshipStore.getNickname(userId) ??
      user?.globalName ??
      user?.username ??
      userId,
    avatar: user?.getAvatarURL(undefined, 32, false),
  };
}

const applicationIcons = new Map<string, Promise<string | null>>();

async function fetchApplicationIcon(id: string): Promise<string | null> {
  let icon = ApplicationStore.getApplication(id)?.icon ?? null;
  if (icon === null) {
    try {
      const { body } = await RestAPI.get({ url: `/applications/${id}/rpc` });
      icon = (body as { icon?: string | null }).icon ?? null;
    } catch {
      return null;
    }
  }
  return (
    icon && `https://cdn.discordapp.com/app-icons/${id}/${icon}.webp?size=64`
  );
}

function useApplicationIcon(id: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (id === null) return;
    let icon = applicationIcons.get(id);
    if (icon === undefined) {
      icon = fetchApplicationIcon(id);
      applicationIcons.set(id, icon);
    }
    let current = true;
    void icon.then((value) => {
      if (current) setUrl(value);
    });
    return () => {
      current = false;
    };
  }, [id]);
  return url;
}

/** The game's icon or the voice channel's server icon. */
export function useSubjectIcon(subject: Subject): string | null {
  const guildIcon = useStateFromStores([GuildStore], () => {
    if (subject.kind !== "voice" || subject.guildId === null) return null;
    const guild = GuildStore.getGuild(subject.guildId);
    if (!guild?.icon) return null;
    return (
      IconUtils.getGuildIconURL({ id: guild.id, icon: guild.icon, size: 64 }) ??
      null
    );
  });
  const appIcon = useApplicationIcon(
    subject.kind === "game" ? subject.applicationId : null,
  );
  return subject.kind === "voice" ? guildIcon : appIcon;
}
