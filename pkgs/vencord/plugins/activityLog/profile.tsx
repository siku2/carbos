import { filters, LazyComponentWebpack, mapMangledModuleLazy } from "@webpack";
import { useRef } from "@webpack/common";

// What Discord wraps around avatars and names to open the profile popout.
const popouts = mapMangledModuleLazy('type:"popout",withMutualGuilds:', {
  UserPopout: filters.componentByCode("getCurrentUser()"),
});

// A memo object, which a lazy proxy can't stand in for.
const UserPopout = LazyComponentWebpack(() => popouts.UserPopout);

/** Opens the user's profile popout on click, like a name in chat. */
export function ProfileTrigger({
  userId,
  className,
  children,
}: {
  userId: string;
  className: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <UserPopout userId={userId} targetElementRef={ref} position="right">
      {(props: Record<string, unknown>) => (
        <button type="button" ref={ref} className={className} {...props}>
          {children}
        </button>
      )}
    </UserPopout>
  );
}
