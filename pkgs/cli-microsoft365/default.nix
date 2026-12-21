{
  lib,
  buildNpmPackage,
  curl,
  fetchurl,
  gnused,
  gnutar,
  gzip,
  jq,
  nodejs,
  prefetch-npm-deps,
  writeShellApplication,
}:

buildNpmPackage (finalAttrs: {
  pname = "cli-microsoft365";
  version = "12.1.0";

  src = fetchurl {
    url = "https://registry.npmjs.org/@pnp/cli-microsoft365/-/cli-microsoft365-${finalAttrs.version}.tgz";
    hash = "sha256-6JybKJ14mwCVL+8kLCUxWhe8i5vh0qLSodoXoMOGHhw=";
  };

  # The shipped shrinkwrap lacks resolved URLs for most packages. keytar
  # pins a node-addon-api that current clang rejects.
  postPatch = ''
    rm npm-shrinkwrap.json
    cp ${./package-lock.json} package-lock.json
    ${lib.getExe' nodejs "npm"} pkg delete scripts devDependencies
    ${lib.getExe' nodejs "npm"} pkg set overrides.node-addon-api=^8.0.0
  '';

  npmDepsHash = "sha256-iDLe8UDNKKc0lSS4MC+XG1MmOZDT0EcMKbobngE9EIw=";
  dontNpmBuild = true;

  passthru.updateScript = writeShellApplication {
    name = "cli-microsoft365-update";
    runtimeInputs = [
      curl
      gnused
      gnutar
      gzip
      jq
      nodejs
      prefetch-npm-deps
    ];
    text = builtins.readFile ./update.sh;
  };

  meta = {
    description = "CLI for managing Microsoft 365 tenants";
    homepage = "https://pnp.github.io/cli-microsoft365/";
    license = lib.licenses.mit;
    mainProgram = "m365";
  };
})
