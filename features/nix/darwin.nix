{
  nix = {
    gc = {
      automatic = true;
      interval = [
        {
          Weekday = 1;
          Hour = 12;
          Minute = 30;
        }
      ];
      options = "--delete-older-than 14d";
    };

    optimise = {
      automatic = true;
      # After the GC run above, so it scans fewer paths.
      interval = [
        {
          Weekday = 1;
          Hour = 13;
          Minute = 30;
        }
      ];
    };
  };

  # Interrupted builds leave their build directories behind.
  launchd.daemons.nix-builds-cleanup = {
    command = "/usr/bin/find /nix/var/nix/builds -mindepth 1 -maxdepth 1 -mtime +1 -exec /bin/rm -rf {} +";
    serviceConfig = {
      StartCalendarInterval = [
        {
          Hour = 12;
          Minute = 0;
        }
      ];
      LowPriorityIO = true;
      Nice = 10;
    };
  };
}
