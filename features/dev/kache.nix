{ config, ... }:
{
  carbos.kache = {
    enable = true;

    store = {
      path = "${config.carbos.user.projectsDirectory}/.kache";
      maxSize = "50GiB";
    };
    clean.idleTargetDays = 14;
  };
}
