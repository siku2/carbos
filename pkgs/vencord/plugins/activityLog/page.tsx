import ErrorBoundary from "@components/ErrorBoundary";
import { classNameFactory } from "@utils/css";
import {
  ContextMenuApi,
  FluxDispatcher,
  Menu,
  React,
  useEffect,
  useState,
} from "@webpack/common";
import { person, usePerson, useSubjectIcon } from "./discordUi.ts";
import { entries, subscribe } from "./feed.ts";
import {
  byDay,
  everything,
  type Filter,
  type Kind,
  matches,
  people,
} from "./filter.ts";
import { ChevronIcon, ControllerIcon, SpeakerIcon } from "./icons.tsx";
import type { Entry } from "./log.ts";
import { path } from "./nav.tsx";
import { ProfileTrigger } from "./profile.tsx";
import { describe } from "./text.ts";

const cl = classNameFactory("vc-activity-log-");

const clock = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});
const date = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  day: "numeric",
  month: "long",
});

const kinds: { value: Kind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "voice", label: "Voice" },
  { value: "game", label: "Games" },
];

const dayOf = (at: number) => new Date(at).toDateString();

function dayLabel(at: number, now: number): string {
  const day = dayOf(at);
  if (day === dayOf(now)) return "Today";
  if (day === dayOf(now - 86_400_000)) return "Yesterday";
  return date.format(at);
}

/** Re-renders every `interval` so running durations move. */
function useNow(interval: number): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(timer);
  }, [interval]);
  return now;
}

function Avatar({ userId }: { userId: string }) {
  const { avatar } = usePerson(userId);
  return <img className={cl("people-avatar")} src={avatar} alt="" />;
}

function PeopleMenu({
  userIds,
  initial,
  onChange,
}: {
  userIds: readonly string[];
  initial: ReadonlySet<string>;
  onChange(users: ReadonlySet<string>): void;
}) {
  const [selected, setSelected] = useState(initial);
  const update = (users: ReadonlySet<string>) => {
    setSelected(users);
    onChange(users);
  };
  return (
    <Menu.Menu
      navId="vc-activity-log-people"
      className={cl("people-menu")}
      onClose={ContextMenuApi.closeContextMenu}
    >
      <Menu.MenuCheckboxItem
        id="everyone"
        label="Everyone"
        checked={selected.size === 0}
        action={() => update(new Set())}
      />
      <Menu.MenuSeparator />
      {userIds.map((userId) => {
        const { name, avatar } = person(userId);
        const checked = selected.has(userId);
        return (
          <Menu.MenuCheckboxItem
            key={userId}
            id={userId}
            label={name}
            checked={checked}
            {...(avatar === undefined
              ? {}
              : {
                  leadingAccessory: { type: "image", src: avatar },
                  leftIcon: (
                    <img
                      className={cl("people-menu-avatar")}
                      src={avatar}
                      alt=""
                    />
                  ),
                })}
            action={() => {
              const users = new Set(selected);
              if (checked) users.delete(userId);
              else users.add(userId);
              update(users);
            }}
          />
        );
      })}
    </Menu.Menu>
  );
}

function Header({
  filter,
  userIds,
  onChange,
}: {
  filter: Filter;
  userIds: readonly string[];
  onChange(filter: Filter): void;
}) {
  const openPeople = (event: React.MouseEvent) => {
    ContextMenuApi.openContextMenu(event, () => (
      <PeopleMenu
        userIds={userIds}
        initial={filter.users}
        onChange={(users) => onChange({ ...filter, users })}
      />
    ));
  };
  const shown = [...filter.users].slice(0, 3);
  return (
    <div className={cl("header")}>
      <div className={cl("kinds")}>
        {kinds.map(({ value, label }) => (
          <button
            type="button"
            key={value}
            className={cl("kind", { selected: filter.kind === value })}
            onClick={() => onChange({ ...filter, kind: value })}
          >
            {label}
          </button>
        ))}
      </div>
      <button type="button" className={cl("people")} onClick={openPeople}>
        {shown.length === 0 ? (
          "Everyone"
        ) : (
          <>
            <span className={cl("people-avatars")}>
              {shown.map((userId) => (
                <Avatar key={userId} userId={userId} />
              ))}
            </span>
            {filter.users.size === 1
              ? person(shown[0] ?? "").name
              : `${filter.users.size} people`}
          </>
        )}
        <ChevronIcon size="xs" />
      </button>
    </div>
  );
}

function Row({ entry, now }: { entry: Entry; now: number }) {
  const { name, avatar } = usePerson(entry.userId);
  const icon = useSubjectIcon(entry.subject);
  const line = describe(entry, now, (at) => clock.format(at));
  const live = entry.end === null;
  const Badge = entry.subject.kind === "voice" ? SpeakerIcon : ControllerIcon;
  return (
    <div className={cl("row", { live })}>
      <ProfileTrigger userId={entry.userId} className={cl("avatar")}>
        <img src={avatar} alt="" />
        <span className={cl("badge")}>
          <Badge size="xs" />
        </span>
      </ProfileTrigger>
      <div className={cl("main")}>
        <div className={cl("line")}>
          <ProfileTrigger userId={entry.userId} className={cl("name")}>
            {name}
          </ProfileTrigger>{" "}
          {line.verb}{" "}
          {icon !== null && (
            <img className={cl("subject-icon")} src={icon} alt="" />
          )}
          <span className={cl("what")}>{line.what}</span>
          {line.where !== null && (
            <span className={cl("where")}> in {line.where}</span>
          )}
        </div>
        <div className={cl("range")}>{line.range}</div>
      </div>
      <div className={cl("duration")}>
        {live && <span className={cl("dot")} />}
        {line.duration}
      </div>
    </div>
  );
}

function Page() {
  const all = React.useSyncExternalStore(subscribe, entries);
  const now = useNow(30_000);
  const [filter, setFilter] = useState<Filter>(everything);

  useEffect(() => {
    FluxDispatcher.dispatch({ type: "APP_VIEW_SET_HOME_LINK", link: path });
  }, []);

  const days = byDay(
    all.filter((entry) => matches(entry, filter)),
    dayOf,
  );

  return (
    <div className={cl("page")}>
      <div className={cl("content")}>
        <Header filter={filter} userIds={people(all)} onChange={setFilter} />
        {days.length === 0 && (
          <div className={cl("empty")}>
            {all.length === 0
              ? "Nothing logged yet."
              : "Nothing matches the filters."}
          </div>
        )}
        {days.map(({ key, entries }) => (
          <section key={key}>
            <h2 className={cl("day")}>
              {dayLabel(entries[0]?.start.at ?? now, now)}
            </h2>
            {entries.map((entry) => (
              <Row key={entry.id} entry={entry} now={now} />
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

const ActivityPage = ErrorBoundary.wrap(Page);

export const renderPage = () => <ActivityPage />;
