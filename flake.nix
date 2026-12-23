{
  description = "dead-agent-skills: dev shell and pre-commit checks";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    git-hooks = {
      url = "github:cachix/git-hooks.nix";
      inputs.nixpkgs.follows = "nixpkgs";
    };
  };

  outputs = {
    self,
    nixpkgs,
    git-hooks,
  }: let
    forAllSystems = nixpkgs.lib.genAttrs ["x86_64-linux"];

    # treefmt.toml's excludes as regexes, for the hooks that don't read treefmt.toml themselves.
    vendored = map (g: "^" + builtins.replaceStrings ["." "**" "*"] ["\\." ".*" "[^/]*"] g + "$") (nixpkgs.lib.importTOML ./treefmt.toml).excludes;

    # treefmt with the formatters treefmt.toml names: `nix fmt` and the pre-commit hook.
    treefmt = system: let
      pkgs = nixpkgs.legacyPackages.${system};
    in
      pkgs.writeShellApplication {
        name = "treefmt";
        runtimeInputs = [pkgs.treefmt pkgs.alejandra pkgs.prettier pkgs.rustfmt pkgs.taplo];
        text = ''exec treefmt "$@"'';
      };

    preCommit = system: let
      pkgs = nixpkgs.legacyPackages.${system};
      inherit (pkgs) lib;
      node = pkgs.nodejs_26;

      # What package-lock.json pins (the compiler's smol-toml among it), for the sandboxed check, which has no `npm ci`:
      # check-repo and the compiler tests import it. Built from the manifests alone, so only they rebuild it.
      workspaces = (lib.importJSON ./package.json).workspaces;
      npmRoot = lib.fileset.toSource {
        root = ./.;
        fileset = lib.fileset.unions ([./package.json ./package-lock.json] ++ map (ws: ./. + "/${ws}/package.json") workspaces);
      };
      nodeModules = pkgs.importNpmLock.buildNodeModules {
        inherit npmRoot;
        nodejs = node;
        derivationArgs = {
          # npm ci installs a workspace's dependencies only when its package.json is there.
          postPatch = lib.concatMapStrings (ws: "mkdir -p ${ws} && cp ${npmRoot}/${ws}/package.json ${ws}/\n") workspaces;
          # The links to the workspaces would dangle here; the checked tree has the workspaces themselves.
          postInstall = "rm -r $out/node_modules/@dead-claude-skills";
        };
      };

      repo-node = pkgs.writeShellApplication {
        name = "repo-node";
        runtimeInputs = [node pkgs.git];
        text = ''exec node scripts/test.mjs repo node'';
      };
    in
      git-hooks.lib.${system}.run {
        src = ./.;
        # The checked tree, with node_modules beside package.json as `npm ci` would leave it (git ignores the link).
        rootSrc = lib.mkForce (pkgs.runCommand "source-with-node-modules" {} ''
          cp -r ${./.} $out
          chmod u+w $out
          ln -s ${nodeModules}/node_modules $out/node_modules
        '');
        hooks = {
          treefmt = {
            enable = true;
            package = treefmt system;
          };
          check-merge-conflicts.enable = true;
          check-json.enable = true;
          end-of-file-fixer = {
            enable = true;
            excludes = vendored;
          };
          # One hook, so check-repo runs once a commit: it holds claude plugin validate and the marketplace checks.
          repo-node = {
            enable = true;
            name = "repo checks and Node tests";
            entry = "${repo-node}/bin/repo-node";
            files = "^(plugins/|tools/|scripts/|\\.github/workflows/|package(-lock)?\\.json$|Cargo\\.(toml|lock)$|treefmt\\.toml$)";
            pass_filenames = false;
          };
        };
      };
  in {
    checks = forAllSystems (system: {pre-commit = preCommit system;});

    devShells = forAllSystems (system: let
      pkgs = nixpkgs.legacyPackages.${system};
      pre-commit = self.checks.${system}.pre-commit;
    in {
      default = pkgs.mkShell {
        inherit (pre-commit) shellHook;
        buildInputs = pre-commit.enabledPackages;
        # What tools/upstream-sync/src/adapters/*.ts and the workflows use besides stdenv, and the Rust toolchain for the crates.
        packages = with pkgs; [git gh nodejs_26 cargo cargo-deny cargo-mutants cargo-nextest rustc clippy rustfmt rust-analyzer];
        RUST_SRC_PATH = "${pkgs.rustPlatform.rustLibSrc}";
      };
    });

    formatter = forAllSystems treefmt;
  };
}
