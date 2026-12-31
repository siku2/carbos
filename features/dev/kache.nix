{ config, ... }:
{
  carbos.kache = {
    enable = true;

    store = {
      path = "${config.carbos.user.projectsDirectory}/.kache";
      maxSize = "100GiB";
    };
    clean.idleTargetDays = 14;
    cacheExecutables = false;
    explainMiss = true;
  };
}
