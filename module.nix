{ config, lib, pkgs, ... }:

let
  cfg = config.services.auth-backend;

  configFile = pkgs.writeText "auth-backend.json"
    (builtins.toJSON {
      inherit (cfg) port services authelia;

      ldap = cfg.ldap // {
        passwordFile =
          "/run/credentials/auth-backend.service/ldap-password";
      };
    });
in
{
  options.services.auth-backend = {
    enable = lib.mkEnableOption "Auth Gateway";

    package = lib.mkPackageOption pkgs "auth-backend" {
      default = null;
    };

    port = lib.mkOption {
      type = lib.types.port;
      default = 8090;
    };

    services = lib.mkOption {
      default = {};

      type = lib.types.attrsOf (lib.types.submodule {
        options = {
          domain = lib.mkOption {
            type = lib.types.str;
          };

          upstream = lib.mkOption {
            type = lib.types.str;
          };

          allowedGroups = lib.mkOption {
            type = lib.types.listOf lib.types.str;
          };

          authMode = lib.mkOption {
            type = lib.types.enum [
              "required"
              "optional"
            ];
            default = "required";
          };
        };
      });
    };

    authelia = {
      url = lib.mkOption {
        type = lib.types.str;
        default = "http://127.0.0.1:9091";
      };

      portalUrl = lib.mkOption {
        type = lib.types.str;
      };

      cookieName = lib.mkOption {
        type = lib.types.str;
        default = "authelia_session";
      };
    };
    ldap = {
      url = lib.mkOption {
        type = lib.types.str;
      };

      bindDN = lib.mkOption {
        type = lib.types.str;
      };

      baseDN = lib.mkOption {
        type = lib.types.str;
      };

      passwordFile = lib.mkOption {
        type = lib.types.str;
        description = "Path to the LDAP bind password file";
      };

      usernameAttribute = lib.mkOption {
        type = lib.types.str;
        default = "uid";
      };

      uuidAttribute = lib.mkOption {
        type = lib.types.str;
        default = "entryUUID";
      };
    };
  };

  config = lib.mkIf cfg.enable {
    systemd.services.auth-backend = {
      description = "Centralized Authentication Gateway";

      wantedBy = [ "multi-user.target" ];
      after = [ "network.target" ];

      environment.CONFIG_PATH = configFile;

      serviceConfig = {
        LoadCredential = [
          "ldap-password:${cfg.ldap.passwordFile}"
        ];
        ExecStart = "${cfg.package}/bin/auth-backend";

        DynamicUser = true;
        Restart = "on-failure";
        RestartSec = 5;

        NoNewPrivileges = true;
        PrivateTmp = true;
        PrivateDevices = true;
        ProtectSystem = "strict";
        ProtectHome = true;
      };
    };
  };
}
