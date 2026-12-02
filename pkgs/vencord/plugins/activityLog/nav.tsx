import ErrorBoundary from "@components/ErrorBoundary";
import { findComponentByCodeLazy } from "@webpack";
import { HistoryIcon, type IconProps } from "./icons.tsx";

export const path = "/activity-log";
export const title = "Activity";

// The row Discord uses for Friends, Nitro, Shop and Quests.
const LinkButton = findComponentByCodeLazy<{
  route: string;
  selected: boolean;
  icon: React.ComponentType<IconProps>;
  text: string;
}>("nitroHoverGradient:", "linkClassName:");

const NavItem = ErrorBoundary.wrap(
  ({ selected }: { selected: boolean }) => (
    <LinkButton
      route={path}
      selected={selected}
      icon={HistoryIcon}
      text={title}
    />
  ),
  { noop: true },
);

export const renderNavItem = (selectedPath: string) => (
  <NavItem key="activity-log" selected={selectedPath.startsWith(path)} />
);

export const renderTitleIcon = () => <HistoryIcon size="sm" />;
