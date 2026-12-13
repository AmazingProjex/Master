# Activity Sentinel — SinusBot Plugin for TeamSpeak 3

**Activity Sentinel** (`activity-sentinel.js`) is a standalone, zero-dependency SinusBot 1.0+ plugin for TeamSpeak 3 that:

1. **Tracks Active Time and Total Connected Time separately** for every user (all-time, daily, and current session), excluding AFK channels, away status, muted/deafened state, and idle time from Active Time while still recording Total Connected Time.
2. **Detects and warns about suspicious users** joining the server or changing nicknames, including watchlisted UIDs, blacklisted keywords/regexes (with leetspeak & Cyrillic/Greek homoglyph normalization), new/guest accounts, nickname impersonation, rapid reconnect spam, and server-wide join floods (raids).
3. **Provides TeamSpeak 3 chat commands** for querying stats, leaderboards, online status, user dossiers, alert history, and managing watchlists and trusted whitelists.

---

## Installation

1. Copy `activity-sentinel.js` into your SinusBot `scripts/` directory (typically `/opt/sinusbot/scripts/`).
2. Restart SinusBot so it discovers the new script:
   ```bash
   sudo systemctl restart sinusbot
   ```
3. Open the SinusBot Web Interface → **Settings** → **Scripts**.
4. Enable **Activity Sentinel**, configure your **Admin / Staff Server Group IDs** and **Trusted Server Group IDs**, and click **Save changes**.

### Optional TeamSpeak 3 Permissions

The plugin works out of the box with standard bot permissions. If you want **idle-time exclusion** (`maxIdleMinutes`) and **TS3 connection-count / identity-age checks** (`newUserMaxConnections`, `newUserMaxAgeHours`) to report server-side values, ensure your bot's TS3 group has:

- `b_client_remoteaddress_view` / `b_client_info_view` (or equivalent connection info view permissions on your TS3 server)

If these permissions are not granted, the plugin degrades gracefully and still tracks active time (via channel, away, mute, and deaf status) and detects first-time joins, guest groups, patterns, impersonation, watchlists, and reconnect spam.

---

## Features & Detection Heuristics

### Dual Time Tracking

Every tracked user (keyed by permanent TeamSpeak UID) has both metrics tracked independently:

| Metric | What Counts |
| --- | --- |
| **Total Connected Time** | All time the user is connected to the server |
| **Active Time** | Time connected while **not** in an AFK/ignored channel, **not** away, **not** mic-muted, **not** deafened, and **not** past the idle-time threshold |

- Tracks **All-Time**, **Today** (resets daily), and **Current Session** totals.
- Automatically flushes elapsed spans on channel moves, mute/deaf/away transitions, disconnects, and periodic ticks.
- Persists automatically in SinusBot's instance-scoped `store` (survives SinusBot restarts).

### Suspicious Join & Nickname Detection

Checks run when a user joins the server, when TS3 connection info updates shortly after join, and whenever a user changes their nickname:

- **Watchlist (`HIGH`)**: Always alerts when a UID on the dynamic (`!watch add`) or static watchlist joins, even if they belong to a trusted group.
- **Blacklisted Keywords & Regexes (`HIGH` / `MEDIUM`)**: Checks nicknames (and optionally client descriptions) against configurable keywords and regex patterns. Normalizes leetspeak (`@dm1n`, `0wn3r`), diacritics, zero-width characters, and Cyrillic/Greek homoglyphs.
- **New / Guest Accounts (`MEDIUM` / `LOW`)**: Flags untrusted users seen for the first time, users holding only configured Guest server groups, low TS3 total connections, or newly created TS3 identities.
- **Nickname Impersonation (`CRITICAL` / `HIGH`)**: Compares normalized nicknames against online staff, configured protected nicknames, online users, and established historical users using exact lookalike matching, prefix/suffix spoofing detection, and Levenshtein similarity.
- **Rapid Reconnect Spam (`HIGH`)**: Detects a single UID reconnecting repeatedly within a sliding time window.
- **Server Raid / Join Flood (`CRITICAL`)**: Detects multiple distinct untrusted users joining within a short window.

Alerts support configurable delivery modes (**Poke + Private Message**, **Private Message only**, **Poke only**, or **Log only**), optional dedicated **Alert Channel** or **Server Chat** posting, per-user cooldowns with severity escalation, and a persistent history viewable via `!alerts`.

---

## Chat Commands

Default prefix is `!` (configurable in SinusBot Web UI). Commands work in Private Message, Channel Chat, or Server Chat.

### General Commands

| Command | Description |
| --- | --- |
| `!activity [nick\|uid]` | Show active time, total connected time, active %, daily totals, and current status (aliases: `!time`, `!me`) |
| `!top [active\|total\|today] [count]` | Show top users leaderboard (default: `active`, top `10`; aliases: `!leaderboard`, `!rank`) |
| `!online` | List online users with live `[Active]` / `[Muted]` / `[AFK Channel]` / `[Deafened]` / `[Idle]` status |
| `!ashelp` | Display available commands |

### Staff / Admin Commands

Requires membership in one of the configured **Admin / Staff Server Group IDs** (or a SinusBot admin account bound to the caller's TS3 UID):

| Command | Description |
| --- | --- |
| `!watch add <uid\|nick> [reason]` | Add a user to the suspicious watchlist |
| `!watch remove <uid\|nick>` | Remove a user from the watchlist |
| `!watch list` | Show all watchlisted UIDs and reasons |
| `!trust add <uid\|nick>` | Add a UID to the trusted whitelist (exempts from non-watchlist alerts) |
| `!trust remove <uid\|nick>` | Remove a UID from the trusted whitelist |
| `!trust list` | Show all whitelisted UIDs |
| `!alerts [count\|clear]` | Show recent suspicious alerts or clear alert history (alias: `!suspects`) |
| `!userinfo <uid\|nick>` | Full admin dossier (UID, groups, known nicknames, time stats, alert count, watchlist/trust status) |
| `!asreset <uid\|nick>` | Reset tracked time statistics for a user |

---

## Local Development & Testing

The repository includes a zero-dependency Node.js test suite (`test/activity-sentinel.test.js`) with an in-memory SinusBot 1.0 runtime simulator that executes `activity-sentinel.js` directly:

```bash
npm run check
npm test
```

## License

See [LICENSE](LICENSE).