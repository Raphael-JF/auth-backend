{
  description = "Auth Gateway";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { self, nixpkgs, ... }:
    let
      system = "x86_64-linux";
      pkgs = import nixpkgs { inherit system; };
    in {
      packages.${system} = {
        auth-backend = pkgs.callPackage ./package.nix {};
        default = self.packages.${system}.auth-backend;
      };
      devShells.${system}.default = pkgs.mkShell {
        packages = with pkgs; [
          nodejs_24
          curl
        ];
      };
      nixosModules.default = { pkgs, lib, ... }: {
        imports = [ ./module.nix ];

        services.auth-backend.package = lib.mkDefault (
          pkgs.callPackage ./package.nix {}
        );
      };
    };
}
