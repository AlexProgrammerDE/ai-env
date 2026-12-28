# ai-env
🧠 Configuration for my AI tools

## Start with one project

Use the clone URL from the project's current host. Check `git remote get-url origin`
against that URL before you fetch. Older mirrors can still have a branch with the
same name. Confirm your checkout with `git status --short --branch`.

1. Read the project's `AGENTS.md`, runtime version files and build workflow.
   Install the versions that the project uses. Check `packageManager` before
   using a global Bun installation.
2. Install from the lockfile in the checkout where you will work. For a Bun
   project, run `bun install --frozen-lockfile` from its package root. A linked
   worktree shares Git metadata, but it needs its own dependencies.
3. If the project uses Lefthook, run `bunx --no-install lefthook install`,
   `bunx --no-install lefthook validate` and
   `bunx --no-install lefthook check-install`. Check the executable hooks in
   the directory reported by `git rev-parse --git-path hooks`.
4. Run the focused test for the change, then the project's required checks.
   For a stalled CI job, compare its requested runner labels with available
   runners. Record queue time separately from the duration of a failing step.

The [Effect lint setup](tools/effect/v1/README.md) includes a Renovate preset
for compatible compiler updates and a fixture for local lint rules.

## Optional workstation setup

Choose the tools you use. The examples below include personal Git settings,
desktop packages and OS-specific commands. Review each command before you run it.

### Linux and macOS

The `dnf` commands are for Fedora. Skip them on macOS.

```bash
curl -fsSL https://claude.ai/install.sh | bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
curl -fsSL https://chatgpt.com/codex/install.sh | sh
curl -fsSL https://bun.sh/install | bash
bun add --global agent-browser
agent-browser install
curl -fsSL https://get.pnpm.io/install.sh | sh -
curl -fsSL https://opencode.ai/install | bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
curl -L --proto '=https' --tlsv1.2 -sSf https://raw.githubusercontent.com/cargo-bins/cargo-binstall/main/install-from-binstall-release.sh | bash
curl -sL https://git.io/go-installer | bash
curl -fsSL https://cli.stripe.com/install.sh | sh
sudo dnf install protobuf-compiler gcc cmake autoconf make git curl wget python ruby perl sqlite3 prometheus lm_sensors putty wireguard-tools postgresql android-tools wireshark-cli sigrok-cli binwalk python3-pwntools nodejs24

sudo dnf install sway grim wf-recorder libxkbcommon-devel
sudo dnf install pipx
pipx install mitmproxy

# Update Rust
rustup update stable

# Configure Git identity and SSH commit signing
git config --global user.name "AlexProgrammerDE"
git config --global user.email "40795980+AlexProgrammerDE@users.noreply.github.com"
git config --global gpg.format ssh
git config --global user.signingkey "$HOME/.ssh/id_rsa.pub"
git config --global commit.gpgsign true
git config --global tag.gpgSign true

# Prevent high ram usage from freezing the whole system
sudo dnf install earlyoom
sudo systemctl enable --now earlyoom

# Add good file archive browser
sudo dnf install file-roller unzip p7zip p7zip-plugins unrar

# C dev dependencies
sudo dnf install valgrind libasan libubsan

# Raise ulimits
sudo tee /etc/security/limits.d/99-local-workstation.conf >/dev/null <<'EOF'
# General desktop/development/gaming defaults.
# Applies to PAM login sessions after logging out and back in.

* soft nofile 65535
* hard nofile 1048576

* soft nproc 65535
* hard nproc 262144

* soft stack 8192
* hard stack unlimited
EOF

# RDP clients
sudo dnf install gnome-connections remmina

# Proton tools
curl -fsSL https://proton.me/download/pass-cli/install.sh | bash
URL="https://proton.me/download/drive/$(curl -fsSL https://proton.me/download/drive/cli/index.html | grep -oE 'cli/[0-9]+\.[0-9]+\.[0-9]+/linux-x64/proton-drive' | sort -uV | tail -1)"
curl -fL -o /tmp/proton-drive "$URL" && sudo install -m 0755 /tmp/proton-drive /usr/local/bin/proton-drive && proton-drive version
sudo dnf install "https://repo.protonvpn.com/fedora-$(rpm -E %fedora)-stable/protonvpn-stable-release/protonvpn-stable-release-1.0.5-1.noarch.rpm"
sudo dnf check-update --refresh; sudo dnf install proton-vpn-gnome-desktop
sudo dnf install "$(curl -fsSL https://proton.me/download/current_version_linux.json | python3 -c 'import json,sys; print(json.load(sys.stdin)["RpmFile"])')"

# Go CLIs
go install github.com/evilmartians/lefthook/v2@v2.2.2
go install github.com/hetznercloud/cli/cmd/hcloud@latest

# Rust CLIs
cargo +stable install openrouter-cli --locked
cargo binstall forgejo-cli
```

#### Linux: Log into proton tools

We got proton tools now, lets log in:

```bash
pass-cli login
proton-drive auth login
protonvpn signin <your-username>
protonmail-bridge --cli   # then type: login
```

#### Linux: increase the inotify instance limit

Desktop tools and game clients can exhaust the default limit. Set the limit to 512 and apply it now:

```bash
sudo tee /etc/sysctl.d/99-local-inotify.conf >/dev/null <<'EOF'
fs.inotify.max_user_instances = 512
EOF
sudo sysctl -w fs.inotify.max_user_instances=512
```

#### Add disk swap as a fallback for zram

Zram stores compressed swap in RAM. Use a 16 GiB zram device with zstd
compression and add a 32 GiB swapfile on disk. Linux uses zram first because it
has priority 100. The disk swapfile has priority 10.

Run `findmnt -no FSTYPE /` to make sure that the root filesystem is Btrfs.
Make sure that it has at least 32 GiB free with `df -h /`. Use a separate Btrfs
subvolume for the swapfile so it does not block snapshots of the root subvolume.
[Btrfs swapfile documentation](https://btrfs.readthedocs.io/en/latest/Swapfile.html)

If `/swap` does not exist, create the subvolume.

```bash
sudo btrfs subvolume create /swap
```

If `/swap` already exists, use `sudo btrfs subvolume show /swap` to make sure
that it is a subvolume. If `/swap/swapfile` does not exist, create it.

```bash
sudo btrfs filesystem mkswapfile --size 32g /swap/swapfile
```

If the file is absent from `swapon --show`, activate it. Make sure that
`swapon --show` lists the file at priority 10 before continuing.

```bash
sudo swapon --priority 10 /swap/swapfile
```

Open `/etc/fstab` with `sudoedit /etc/fstab`. Add this entry once to activate
the swapfile at boot.

```fstab
/swap/swapfile none swap defaults,pri=10 0 0
```

Run `sudo findmnt --verify` to make sure that the entry is valid. Then run
`sudo systemctl daemon-reload`.

Set the zram size to 16 GiB and use zstd compression. Fedora's default is up
to 8 GiB with lzo-rle. zstd compresses better for a small CPU cost. This file
replaces the old 32 GiB override if you applied it.

```bash
sudo mkdir -p /etc/systemd/zram-generator.conf.d
sudo tee /etc/systemd/zram-generator.conf.d/99-size.conf >/dev/null <<'EOF'
[zram0]
zram-size = 16384
compression-algorithm = zstd
EOF
```

Tune the kernel for fast swap in RAM. A swappiness of 180 lets the kernel move
idle pages to zram sooner, so more RAM stays free for the file cache.
A page-cluster of 0 stops swap readahead, which only helps on disks. Apply the
values now:

```bash
sudo tee /etc/sysctl.d/99-local-zram.conf >/dev/null <<'EOF'
vm.swappiness = 180
vm.page-cluster = 0
EOF
sudo sysctl -p /etc/sysctl.d/99-local-zram.conf
```

If `swapon --show` often shows the disk swapfile in use, lower
`vm.swappiness` to 100.

Leave zram active until you reboot. After reboot, run `swapon --show` and make
sure that it lists `/dev/zram0` at 16 GiB with priority 100 and
`/swap/swapfile` at 32 GiB with priority 10. Run
`cat /sys/block/zram0/comp_algorithm` and make sure that `[zstd]` is selected.

#### Keep temporary files off the `/tmp` ramdisk

On Fedora, `/tmp` is a RAM-backed tmpfs with a per-user quota. AI tools and the dev tools they run can fill it, and then every write to `/tmp` fails with `EDQUOT`.
Set `TMPDIR` to a disk-backed directory for the whole login session, and delete old files there automatically:

```bash
mkdir -p ~/.config/environment.d ~/.config/user-tmpfiles.d

tee ~/.config/environment.d/50-tmpdir.conf >/dev/null <<'EOF'
TMPDIR=${HOME}/.cache/tmp
CLAUDE_CODE_TMPDIR=${HOME}/.cache/claude-tmp
EOF

# Delete files older than the given age. The systemd-tmpfiles-clean user timer runs this daily.
tee ~/.config/user-tmpfiles.d/agent-tmp.conf >/dev/null <<'EOF'
d %h/.cache/tmp 0700 - - 3d
d %h/.cache/claude-tmp 0700 - - 7d
EOF

systemd-tmpfiles --user --create
```

Log out and back in to apply `TMPDIR`. `environment.d` applies to GUI apps and terminals, so it also covers agents started from desktop apps.

#### Fedora QoL

```bash
gsettings set org.gnome.desktop.wm.preferences focus-new-windows 'strict'
gsettings set org.gnome.desktop.wm.preferences resize-with-right-button true
gsettings set org.gnome.settings-daemon.plugins.power sleep-inactive-ac-type 'nothing'
gsettings set org.gnome.desktop.screensaver restart-enabled true

flatpak install flathub \
  it.mijorus.gearlever \
  com.github.tchx84.Flatseal \
  io.github.flattool.Warehouse \
  io.missioncenter.MissionCenter \
  org.localsend.localsend_app
```

### Windows

```powershell
powershell -c "irm bun.sh/install.ps1 | iex"
bun add --global agent-browser
agent-browser install
Invoke-WebRequest https://get.pnpm.io/install.ps1 -UseBasicParsing | Invoke-Expression
Add-MpPreference -ExclusionPath $(pnpm store path)
```

## Aliases

```bash
cat << EOF >> ~/.bashrc
# AI aliases
alias claudeo="claude --dangerously-skip-permissions"
alias codexo="codex --dangerously-bypass-approvals-and-sandbox --search"
alias opencodeo="OPENCODE_CONFIG_CONTENT='{\"permission\":\"allow\"}' opencode"
alias t3="pnpm dlx t3"

# quick open ptyxis
alias console="setsid -f ptyxis --tab -d $PWD >/dev/null 2>&1"
EOF
```

## AGENTS.md global config

```bash
wget -O ~/.codex/AGENTS.md https://raw.githubusercontent.com/AlexProgrammerDE/ai-env/refs/heads/main/GLOBAL_AGENTS.md
wget -O ~/.claude/CLAUDE.md https://raw.githubusercontent.com/AlexProgrammerDE/ai-env/refs/heads/main/GLOBAL_AGENTS.md
wget -O ~/.config/opencode/AGENTS.md https://raw.githubusercontent.com/AlexProgrammerDE/ai-env/refs/heads/main/GLOBAL_AGENTS.md
```

Keep `GLOBAL_AGENTS.md` limited to personal working agreements: Git, implementation,
verification, writing, and temporary files. Put project commands, architecture, and framework rules
in each repository's `AGENTS.md`. Put detailed procedures in skills and load them
only for relevant tasks.

## Setup Codex/ChatGPT

You really should not use the default writing style. ChatGPT/Codex is a massive yapper and we want an efficient tool, not a buddy.
So set this writing style:

<img width="394" height="343" alt="ChatGPT efficient writing style" src="https://github.com/user-attachments/assets/f7338d30-a564-42c4-bdb0-0329ec8f4c60" />

## `AGENTS.md`/`CLAUDE.md`

You should always write a repo-level `AGENTS.md` and then write a `CLAUDE.md` with the content:
```text
@AGENTS.md
```

Claudes preprocessor will import the AGENTS.md contents automatically.

## Skills

The PR skills use an authenticated GitHub CLI (`gh`).
`babysit-pr` also needs Python 3.
`before-and-after` needs `agent-browser` and GitHub CLI 2.99 or later.

```bash
bunx skills add https://github.com/vercel-labs/skills --skill find-skills --global --yes --agent claude-code opencode codex
bunx skills add https://github.com/vercel-labs/agent-skills --skill vercel-react-best-practices --global --yes --agent claude-code opencode codex
bunx skills add https://github.com/anthropics/skills --skill frontend-design --global --yes --agent claude-code opencode codex
bunx skills add https://github.com/vercel-labs/agent-skills --skill web-design-guidelines --global --yes --agent claude-code opencode codex
bunx skills add https://github.com/remotion-dev/skills --skill remotion-best-practices --global --yes --agent claude-code opencode codex
bunx skills add https://github.com/vercel-labs/agent-skills --skill vercel-composition-patterns --global --yes --agent claude-code opencode codex
bunx skills add https://github.com/shadcn/ui --skill shadcn --global --yes --agent claude-code opencode codex
bunx skills add https://github.com/github/awesome-copilot --skill documentation-writer --global --yes --agent claude-code opencode codex
bunx skills add aminblg/simpleenglish@simple-english --global --yes --agent claude-code opencode codex
bunx skills add blader/humanizer --skill humanizer --global --yes --agent claude-code opencode codex
bunx skills add https://github.com/vercel-labs/before-and-after --skill before-and-after --global --yes --agent claude-code opencode codex
bunx skills add https://github.com/t3dotgg/tstack --skill file-pr babysit-pr leaving-pr-comments --global --yes --agent claude-code opencode codex

# Run locally, very invasive:
# bunx skills add https://github.com/effect-ts/skills --skill effect-ts --yes --agent claude-code opencode codex
```

### Resync skills

Run this on each machine to reinstall the skills listed above from the latest README.
It preserves other installed skills.
Bun must be installed.

```bash
(
  set -euo pipefail

  skills_tmp=$(mktemp -d)
  trap 'rm -rf "$skills_tmp"' EXIT

  curl -fsSL \
    https://raw.githubusercontent.com/AlexProgrammerDE/ai-env/main/README.md \
    -o "$skills_tmp/README.md"

  awk '/^## Skills$/{skills=1; next}
       skills && /^## /{exit}
       skills && /^bunx skills add /{print}' \
    "$skills_tmp/README.md" > "$skills_tmp/install.sh"

  test -s "$skills_tmp/install.sh"

  bash -e "$skills_tmp/install.sh" </dev/null
)
```

The commands run from a file with stdin disconnected.
This prevents an installer from consuming later commands as input.

## MCP

```bash
codex mcp add playwright bunx "@playwright/mcp@latest"
claude mcp add playwright bunx @playwright/mcp@latest

codex mcp add shadcn bunx "shadcn@latest" "mcp"
claude mcp add shadcn bunx shadcn@latest mcp

npx -y @posthog/wizard@latest mcp add

npx -y rea-agents setup --yes --all-detected

stripe agent setup
```

### Proton Mail in T3 Code on Fedora

This setup gives **every project** access to your mailbox. Agents can send,
move, and delete mail. The server has no recipient allowlist, recipient limit,
or hourly sending limit. Each session starts an inbox watcher.

#### Install the server and launcher

Run these commands from the repository root with Python 3.12 or later.
The [launcher](tools/protonmail-mcp/launch.py) adapts
[protonmail-mcp v0.4.0](https://github.com/mattias242/protonmail-mcp-server/tree/v0.4.0)
to use STARTTLS on Bridge's SMTP port. Test the launcher again after any upgrade.

```bash
sudo dnf install pipx libsecret openssl
pipx install "git+https://github.com/mattias242/protonmail-mcp-server@v0.4.0"
install -d -m 700 "$HOME/.local/share/protonmail-mcp"
install -m 600 tools/protonmail-mcp/launch.py "$HOME/.local/share/protonmail-mcp/launch.py"
pipx environment --value PIPX_LOCAL_VENVS
```

#### Save the Bridge credentials and certificate

[Sign in to Bridge](#linux-log-into-proton-tools) on the T3 Code machine.
Run `info` at the Bridge prompt after the account connects.
Keep Bridge open. The launcher expects plain IMAP on `127.0.0.1:1143`
and SMTP with STARTTLS on `127.0.0.1:1025`.

In a second terminal, run each command separately. At each hidden prompt,
enter the corresponding value from `info`. Use the password that Bridge
generated. Never enter your Proton account password here.

```bash
secret-tool store --label="Proton Mail Bridge for T3 Code (username)" application t3-protonmail-mcp field username
secret-tool store --label="Proton Mail Bridge for T3 Code (password)" application t3-protonmail-mcp field password
```

Run `ss -ltnp 'sport = :1025'` and confirm that `bridge` owns the local
listener. Save its public certificate for SMTP verification. Repeat this step
if Bridge replaces its certificate.

```bash
openssl s_client -connect 127.0.0.1:1025 -starttls smtp </dev/null |
  openssl x509 -out "$HOME/.local/share/protonmail-mcp/bridge.pem"
```

#### Register the server and test it

In T3 Code, open **Settings → Tools** for the local environment.
Add a command server named `protonmail` at the environment level.
Copy the command, both arguments, and all environment variables from
[the T3 configuration](tools/protonmail-mcp/t3.json). Keep the recipient
allowlist empty. Adjust `/home/alex` and the pipx path for your machine.
Enable **Start with every session**.

The launcher reads both credentials from the unlocked desktop keyring.
It starts Bridge through systemd if the IMAP port is closed.
If you started Bridge in the terminal for setup, exit its CLI before the test.

Start a new thread and ask the agent to call `get_mailbox_status` and
`check_new_emails` for `INBOX`. Confirm that the second result reports
`watcher` as its source. Neither call changes mail or tests delivery.

### REA on Fedora

The main install command includes the Fedora packages for REA.
Follow [REA setup on Fedora](docs/rea-fedora.md) to configure tool paths, Python dependencies, and longer Ghidra timeouts.
The guide covers Codex, Claude Code, and OpenCode.
