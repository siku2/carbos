{ gnome-keyring, ... }@args:
# Escape secrets in unencrypted keyrings, so multi-line secrets like git OAuth
# refresh tokens survive a reload.
# https://gitlab.gnome.org/GNOME/gnome-keyring/-/merge_requests/116
(gnome-keyring.override (removeAttrs args [ "gnome-keyring" ])).overrideAttrs (old: {
  patches = (old.patches or [ ]) ++ [ ./escape-textual-secrets.patch ];
})
