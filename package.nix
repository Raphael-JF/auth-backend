{
  lib,
  buildNpmPackage,
  importNpmLock,
  nodejs_24,
  makeWrapper,
}:

buildNpmPackage {
  pname = "auth-backend";
  version = (lib.importJSON ./package.json).version;

  src = lib.cleanSource ./.;

  nodejs = nodejs_24;

  npmDeps = importNpmLock {
    npmRoot = ./.;
  };

  npmConfigHook = importNpmLock.npmConfigHook;

  dontNpmBuild = true;

  nativeBuildInputs = [ makeWrapper ];

  installPhase = ''
    runHook preInstall

    mkdir -p $out/lib/auth-backend
    mkdir -p $out/bin

    cp -r src node_modules package.json \
      $out/lib/auth-backend/

    makeWrapper ${nodejs_24}/bin/node \
      $out/bin/auth-backend \
      --add-flags "$out/lib/auth-backend/src/server.js"

    runHook postInstall
  '';

  meta.mainProgram = "auth-backend";
}
