registerPlugin(
    {
        name: 'Activity Sentinel',
        version: '1.0.0',
        description:
            'Tracks total connected time and active (non-AFK/unmuted) time separately per TeamSpeak 3 user, detects suspicious joins/nicknames, alerts staff, and provides chat commands.',
        author: 'AmazingProjex',
        backends: ['ts3'],
        engine: '>= 1.0.0',
        vars: [
            // --- General & Commands ---
            {
                name: 'commandPrefix',
                title: 'Command Prefix (default: !)',
                type: 'string',
                placeholder: '!',
                default: '!'
            },
            {
                name: 'adminGroupIds',
                title: 'Admin / Staff Server Group IDs (receive alerts & manage watchlist)',
                type: 'strings'
            },
            {
                name: 'trustedGroupIds',
                title: 'Trusted Server Group IDs (exempt from New/Guest & pattern alerts)',
                type: 'strings'
            },
            {
                name: 'guestGroupIds',
                title: 'Guest / Default Server Group IDs (optional; flags users who only have these groups)',
                type: 'strings'
            },
            {
                name: 'allowPublicStatsCommands',
                title: 'Allow all users to use !activity, !top, !online, and !ashelp',
                type: 'checkbox',
                default: true
            },
            {
                name: 'ignoreQueryClients',
                title: 'Ignore TeamSpeak ServerQuery clients',
                type: 'checkbox',
                default: true
            },

            // --- Active vs Total Time Tracking ---
            {
                name: 'tickIntervalSeconds',
                title: 'Tracking tick interval in seconds (default: 10)',
                type: 'number',
                placeholder: '10',
                default: 10
            },
            {
                name: 'saveIntervalSeconds',
                title: 'Auto-save interval to store in seconds (default: 60)',
                type: 'number',
                placeholder: '60',
                default: 60
            },
            {
                name: 'afkChannelIds',
                title: 'AFK / Ignored Channel IDs (excluded from Active Time, still counted in Total Time)',
                type: 'strings'
            },
            {
                name: 'afkChannelKeywords',
                title: 'AFK Channel Name Keywords (case-insensitive, e.g. AFK, Away, Sleep)',
                type: 'strings',
                default: ['afk', 'away', 'sleep', 'muted']
            },
            {
                name: 'excludeAwayFromActive',
                title: 'Exclude clients marked Away from Active Time',
                type: 'checkbox',
                default: true
            },
            {
                name: 'excludeMutedFromActive',
                title: 'Exclude microphone-muted clients from Active Time',
                type: 'checkbox',
                default: true
            },
            {
                name: 'excludeDeafFromActive',
                title: 'Exclude deafened (sound-muted) clients from Active Time',
                type: 'checkbox',
                default: true
            },
            {
                name: 'maxIdleMinutes',
                title: 'Max idle time in minutes before excluded from Active Time (0 = disable idle check)',
                type: 'number',
                placeholder: '15',
                default: 15
            },
            {
                name: 'ignoredTrackingGroupIds',
                title: 'Server Group IDs excluded from time tracking completely (e.g. Music Bots)',
                type: 'strings'
            },

            // --- Suspicious Join Detection ---
            {
                name: 'enableSuspiciousDetection',
                title: 'Enable suspicious user join & nickname detection',
                type: 'checkbox',
                default: true
            },
            {
                name: 'staticWatchlistUids',
                title: 'Static Watchlist UIDs (always flagged on join)',
                type: 'strings'
            },
            {
                name: 'blacklistedKeywords',
                title: 'Blacklisted / Suspicious Nickname Keywords (case-insensitive & leetspeak-normalized)',
                type: 'strings',
                default: ['admin', 'owner', 'serveradmin', 'teamspeak', 'support', 'ddos']
            },
            {
                name: 'blacklistedRegexes',
                title: 'Blacklisted Nickname Regex Patterns (one per entry, e.g. ^guest\\d+$)',
                type: 'strings'
            },
            {
                name: 'checkClientDescription',
                title: 'Also check client description against blacklisted keywords/regexes',
                type: 'checkbox',
                default: true
            },
            {
                name: 'flagNewOrGuestUsers',
                title: 'Flag new or guest users (first time seen, no trusted group, or low connections)',
                type: 'checkbox',
                default: true
            },
            {
                name: 'newUserMaxConnections',
                title: 'Max TS3 total connections to consider a user "new" (requires TS3 view permission, default: 2)',
                type: 'number',
                placeholder: '2',
                default: 2
            },
            {
                name: 'newUserMaxAgeHours',
                title: 'Max TS3 identity age in hours to consider a user "new" (0 = disable, default: 24)',
                type: 'number',
                placeholder: '24',
                default: 24
            },
            {
                name: 'flagImpersonation',
                title: 'Flag nickname impersonation (similar to staff, protected names, or known users)',
                type: 'checkbox',
                default: true
            },
            {
                name: 'protectedNicknames',
                title: 'Protected Nicknames (always checked for impersonation even when offline)',
                type: 'strings'
            },
            {
                name: 'impersonationSimilarity',
                title: 'Impersonation similarity threshold in % (50 - 99, default: 80)',
                type: 'number',
                placeholder: '80',
                default: 80
            },
            {
                name: 'flagRapidReconnects',
                title: 'Flag rapid reconnect / join-leave spam',
                type: 'checkbox',
                default: true
            },
            {
                name: 'rapidReconnectCount',
                title: 'Rapid reconnect threshold: joins within window (default: 4)',
                type: 'number',
                placeholder: '4',
                default: 4
            },
            {
                name: 'rapidReconnectWindowSeconds',
                title: 'Rapid reconnect window in seconds (default: 120)',
                type: 'number',
                placeholder: '120',
                default: 120
            },
            {
                name: 'flagJoinFlood',
                title: 'Flag potential server raid (multiple untrusted/new users joining rapidly)',
                type: 'checkbox',
                default: true
            },
            {
                name: 'joinFloodCount',
                title: 'Raid alert threshold: distinct untrusted users joining within window (default: 5)',
                type: 'number',
                placeholder: '5',
                default: 5
            },
            {
                name: 'joinFloodWindowSeconds',
                title: 'Raid alert window in seconds (default: 60)',
                type: 'number',
                placeholder: '60',
                default: 60
            },

            // --- Alert Delivery ---
            {
                name: 'alertDeliveryMode',
                title: 'How to notify online Staff / Admin groups on suspicious alerts',
                type: 'select',
                options: [
                    'Private Message only',
                    'Poke + Private Message',
                    'Poke only',
                    'Log only (view via !alerts)'
                ],
                default: '1'
            },
            {
                name: 'alertChannelId',
                title: 'Optional Alert Channel (also posts suspicious warnings to this channel)',
                type: 'channel'
            },
            {
                name: 'alertServerChat',
                title: 'Also post suspicious warnings to Server Chat (not recommended for public servers)',
                type: 'checkbox',
                default: false
            },
            {
                name: 'alertCooldownSeconds',
                title: 'Per-user alert cooldown in seconds (default: 60)',
                type: 'number',
                placeholder: '60',
                default: 60
            },
            {
                name: 'maxStoredAlerts',
                title: 'Max recent alerts kept in history for !alerts (default: 100)',
                type: 'number',
                placeholder: '100',
                default: 100
            }
        ]
    },
    function (_, config, meta) {
        const engine = require('engine');
        const backend = require('backend');
        const event = require('event');
        const store = require('store');
        const format = require('format');

        // -------------------------------------------------------------------
        // Configuration Parsing Helpers
        // -------------------------------------------------------------------
        function toBool(value, defaultValue) {
            if (value === undefined || value === null || value === '') {
                return defaultValue;
            }
            if (typeof value === 'boolean') return value;
            if (typeof value === 'number') return value !== 0;
            var str = String(value).trim().toLowerCase();
            if (str === 'true' || str === '1' || str === 'yes') return true;
            if (str === 'false' || str === '0' || str === 'no') return false;
            return defaultValue;
        }

        function toNumber(value, defaultValue, min, max) {
            var num = Number(value);
            if (value === undefined || value === null || value === '' || isNaN(num)) {
                num = defaultValue;
            }
            if (typeof min === 'number' && num < min) num = min;
            if (typeof max === 'number' && num > max) num = max;
            return num;
        }

        function toSimilarityRatio(value, defaultPercent) {
            var num = Number(value);
            if (value === undefined || value === null || value === '' || isNaN(num)) {
                return defaultPercent / 100;
            }
            if (num > 0 && num <= 1) {
                return Math.min(0.99, Math.max(0.5, num));
            }
            return Math.min(99, Math.max(50, num)) / 100;
        }

        function toStringList(value, fallback) {
            var list = [];
            if (Array.isArray(value)) {
                list = value;
            } else if (typeof value === 'string' && value.trim().length > 0) {
                list = value.split(/[\r\n,]+/);
            } else if (Array.isArray(fallback)) {
                list = fallback;
            }
            var out = [];
            for (var i = 0; i < list.length; i++) {
                var item = String(list[i] || '').trim();
                if (item.length > 0) out.push(item);
            }
            return out;
        }

        function compileRegexList(patterns) {
            var compiled = [];
            for (var i = 0; i < patterns.length; i++) {
                var raw = patterns[i];
                try {
                    compiled.push({ raw: raw, regex: new RegExp(raw, 'i') });
                } catch (err) {
                    engine.log('[Activity Sentinel] Invalid regex pattern ignored: "' + raw + '" (' + err + ')');
                }
            }
            return compiled;
        }

        var cfg = {
            commandPrefix: (config.commandPrefix && String(config.commandPrefix).trim()) || '!',
            adminGroupIds: toStringList(config.adminGroupIds, []),
            trustedGroupIds: toStringList(config.trustedGroupIds, []),
            guestGroupIds: toStringList(config.guestGroupIds, []),
            allowPublicStatsCommands: toBool(config.allowPublicStatsCommands, true),
            ignoreQueryClients: toBool(config.ignoreQueryClients, true),

            tickIntervalMs: toNumber(config.tickIntervalSeconds, 10, 1, 300) * 1000,
            saveIntervalMs: toNumber(config.saveIntervalSeconds, 60, 10, 3600) * 1000,
            afkChannelIds: toStringList(config.afkChannelIds, []),
            afkChannelKeywords: toStringList(config.afkChannelKeywords, ['afk', 'away', 'sleep', 'muted']).map(function (s) {
                return s.toLowerCase();
            }),
            excludeAwayFromActive: toBool(config.excludeAwayFromActive, true),
            excludeMutedFromActive: toBool(config.excludeMutedFromActive, true),
            excludeDeafFromActive: toBool(config.excludeDeafFromActive, true),
            maxIdleMs: toNumber(config.maxIdleMinutes, 15, 0, 1440) * 60 * 1000,
            ignoredTrackingGroupIds: toStringList(config.ignoredTrackingGroupIds, []),

            enableSuspiciousDetection: toBool(config.enableSuspiciousDetection, true),
            staticWatchlistUids: toStringList(config.staticWatchlistUids, []),
            blacklistedKeywords: toStringList(config.blacklistedKeywords, [
                'admin',
                'owner',
                'serveradmin',
                'teamspeak',
                'support',
                'ddos'
            ]),
            blacklistedRegexes: compileRegexList(toStringList(config.blacklistedRegexes, [])),
            checkClientDescription: toBool(config.checkClientDescription, true),
            flagNewOrGuestUsers: toBool(config.flagNewOrGuestUsers, true),
            newUserMaxConnections: toNumber(config.newUserMaxConnections, 2, 0, 1000),
            newUserMaxAgeHours: toNumber(config.newUserMaxAgeHours, 24, 0, 8760),
            flagImpersonation: toBool(config.flagImpersonation, true),
            protectedNicknames: toStringList(config.protectedNicknames, []),
            impersonationSimilarity: toSimilarityRatio(config.impersonationSimilarity, 80),
            flagRapidReconnects: toBool(config.flagRapidReconnects, true),
            rapidReconnectCount: toNumber(config.rapidReconnectCount, 4, 2, 100),
            rapidReconnectWindowMs: toNumber(config.rapidReconnectWindowSeconds, 120, 10, 3600) * 1000,
            flagJoinFlood: toBool(config.flagJoinFlood, true),
            joinFloodCount: toNumber(config.joinFloodCount, 5, 2, 100),
            joinFloodWindowMs: toNumber(config.joinFloodWindowSeconds, 60, 10, 3600) * 1000,

            alertDeliveryMode: String(config.alertDeliveryMode !== undefined && config.alertDeliveryMode !== null ? config.alertDeliveryMode : '1'),
            alertChannelId: config.alertChannelId ? String(config.alertChannelId).trim() : '',
            alertServerChat: toBool(config.alertServerChat, false),
            alertCooldownMs: toNumber(config.alertCooldownSeconds, 60, 0, 86400) * 1000,
            maxStoredAlerts: toNumber(config.maxStoredAlerts, 100, 10, 500)
        };

        // -------------------------------------------------------------------
        // Persistence Helpers (instance-scoped store with safe fallback)
        // -------------------------------------------------------------------
        var STORE_KEYS = {
            users: 'as_users_v1',
            watchlist: 'as_watchlist_v1',
            trusted: 'as_trusted_v1',
            alerts: 'as_alerts_v1'
        };

        function storeGet(key, fallback) {
            try {
                var val = typeof store.getInstance === 'function' ? store.getInstance(key) : store.get(key);
                if (val === undefined || val === null) return fallback;
                return val;
            } catch (err) {
                engine.log('[Activity Sentinel] Failed reading store key "' + key + '": ' + err);
                return fallback;
            }
        }

        function storeSet(key, value) {
            try {
                if (typeof store.setInstance === 'function') {
                    store.setInstance(key, value);
                } else {
                    store.set(key, value);
                }
                return true;
            } catch (err) {
                engine.log('[Activity Sentinel] Failed writing store key "' + key + '": ' + err);
                return false;
            }
        }

        // Persistent state
        var state = {
            users: storeGet(STORE_KEYS.users, {}),
            watchlist: storeGet(STORE_KEYS.watchlist, {}),
            trusted: storeGet(STORE_KEYS.trusted, {}),
            alerts: storeGet(STORE_KEYS.alerts, [])
        };

        if (!state.users || typeof state.users !== 'object' || Array.isArray(state.users)) state.users = {};
        if (!state.watchlist || typeof state.watchlist !== 'object' || Array.isArray(state.watchlist)) state.watchlist = {};
        if (!state.trusted || typeof state.trusted !== 'object' || Array.isArray(state.trusted)) state.trusted = {};
        if (!Array.isArray(state.alerts)) state.alerts = [];

        // Ephemeral runtime state (not persisted)
        var runtime = {
            sessions: {}, // uid -> { connectedAt, lastTickAt, totalMs, activeMs, lastStatus, lastReason, connInfoPendingUntil }
            joinHistoryByUid: {}, // uid -> [timestamps]
            recentUntrustedJoins: [], // [{ uid, nick, ts }]
            lastAlertByUid: {}, // uid -> { ts, severityRank }
            lastRaidAlertTs: 0,
            dirtyUsers: false,
            tickTimer: null,
            saveTimer: null
        };

        function saveUsers() {
            storeSet(STORE_KEYS.users, state.users);
            runtime.dirtyUsers = false;
        }

        function saveWatchlist() {
            storeSet(STORE_KEYS.watchlist, state.watchlist);
        }

        function saveTrusted() {
            storeSet(STORE_KEYS.trusted, state.trusted);
        }

        function saveAlerts() {
            storeSet(STORE_KEYS.alerts, state.alerts);
        }

        function saveAll() {
            saveUsers();
            saveWatchlist();
            saveTrusted();
            saveAlerts();
        }

        // -------------------------------------------------------------------
        // String Normalization, Leetspeak/Homoglyph & Similarity Utilities
        // -------------------------------------------------------------------
        var HOMOGLYPH_MAP = {
            '\u0430': 'a', // Cyrillic а
            '\u0435': 'e', // Cyrillic е
            '\u043e': 'o', // Cyrillic о
            '\u0440': 'p', // Cyrillic р
            '\u0441': 'c', // Cyrillic с
            '\u0443': 'y', // Cyrillic у
            '\u0445': 'x', // Cyrillic х
            '\u0456': 'i', // Cyrillic і
            '\u0455': 's', // Cyrillic ѕ
            '\u043a': 'k', // Cyrillic к
            '\u043c': 'm', // Cyrillic м
            '\u0442': 't', // Cyrillic т
            '\u043d': 'h', // Cyrillic н
            '\u03b1': 'a', // Greek α
            '\u03b5': 'e', // Greek ε
            '\u03bf': 'o', // Greek ο
            '\u03c1': 'p', // Greek ρ
            '\u03b9': 'i', // Greek ι
            '@': 'a',
            '4': 'a',
            '3': 'e',
            '1': 'i',
            '!': 'i',
            '|': 'i',
            '0': 'o',
            '$': 's',
            '5': 's',
            '7': 't',
            '+': 't',
            '8': 'b',
            '9': 'g'
        };

        function stripDiacritics(str) {
            if (typeof str.normalize === 'function') {
                return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            }
            return str;
        }

        function normalizeIdentifier(input) {
            if (!input) return '';
            var str = String(input)
                .replace(/[\u200B-\u200D\uFEFF]/g, '') // strip zero-width chars
                .toLowerCase();
            str = stripDiacritics(str);
            var mapped = '';
            for (var i = 0; i < str.length; i++) {
                var ch = str.charAt(i);
                mapped += HOMOGLYPH_MAP[ch] || ch;
            }
            return mapped.replace(/[^a-z0-9]/g, '');
        }

        function levenshteinDistance(a, b) {
            if (a === b) return 0;
            if (!a.length) return b.length;
            if (!b.length) return a.length;

            var prev = [];
            var curr = [];
            for (var j = 0; j <= b.length; j++) {
                prev[j] = j;
            }
            for (var i = 1; i <= a.length; i++) {
                curr[0] = i;
                var ca = a.charAt(i - 1);
                for (var k = 1; k <= b.length; k++) {
                    var cost = ca === b.charAt(k - 1) ? 0 : 1;
                    curr[k] = Math.min(prev[k] + 1, curr[k - 1] + 1, prev[k - 1] + cost);
                }
                var tmp = prev;
                prev = curr;
                curr = tmp;
            }
            return prev[b.length];
        }

        function stringSimilarity(a, b) {
            if (!a || !b) return 0;
            if (a === b) return 1;
            var maxLen = Math.max(a.length, b.length);
            if (maxLen === 0) return 1;
            var dist = levenshteinDistance(a, b);
            return (maxLen - dist) / maxLen;
        }

        function getDayKey(ts) {
            var d = new Date(ts);
            var y = d.getFullYear();
            var m = d.getMonth() + 1;
            var day = d.getDate();
            return y + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
        }

        function formatDuration(ms) {
            var totalSeconds = Math.max(0, Math.floor((ms || 0) / 1000));
            var days = Math.floor(totalSeconds / 86400);
            var hours = Math.floor((totalSeconds % 86400) / 3600);
            var minutes = Math.floor((totalSeconds % 3600) / 60);
            var seconds = totalSeconds % 60;

            var parts = [];
            if (days > 0) parts.push(days + 'd');
            if (hours > 0) parts.push(hours + 'h');
            if (minutes > 0) parts.push(minutes + 'm');
            if (parts.length === 0 || (days === 0 && hours === 0 && seconds > 0)) {
                parts.push(seconds + 's');
            }
            return parts.join(' ');
        }

        function formatTimestamp(ts) {
            if (!ts) return 'never';
            var d = new Date(ts);
            var pad = function (n) {
                return n < 10 ? '0' + n : '' + n;
            };
            return (
                d.getFullYear() +
                '-' +
                pad(d.getMonth() + 1) +
                '-' +
                pad(d.getDate()) +
                ' ' +
                pad(d.getHours()) +
                ':' +
                pad(d.getMinutes()) +
                ':' +
                pad(d.getSeconds())
            );
        }

        function formatPercent(part, total) {
            if (!total || total <= 0) return '0%';
            var pct = Math.round((part / total) * 100);
            if (pct > 100) pct = 100;
            if (pct < 0) pct = 0;
            return pct + '%';
        }

        function truncate(str, maxLen) {
            var s = String(str || '');
            if (s.length <= maxLen) return s;
            return s.slice(0, Math.max(0, maxLen - 3)) + '...';
        }

        // -------------------------------------------------------------------
        // Client Introspection & Group Helpers
        // -------------------------------------------------------------------
        function safeCall(obj, methodName, fallback) {
            try {
                if (obj && typeof obj[methodName] === 'function') {
                    var res = obj[methodName]();
                    return res !== undefined && res !== null ? res : fallback;
                }
            } catch (e) {
                // Ignore TS3 permission/unavailable property errors
            }
            return fallback;
        }

        function isQueryClient(client) {
            if (!client) return false;
            var uid = safeCall(client, 'uid', '');
            if (uid === 'serveradmin') return true;
            var clientType = safeCall(client, 'type', null);
            if (clientType !== null && String(clientType) === '0') {
                return true;
            }
            return false;
        }

        function shouldIgnoreClientCompletely(client) {
            if (!client) return true;
            if (safeCall(client, 'isSelf', false)) return true;
            if (cfg.ignoreQueryClients && isQueryClient(client)) return true;
            var uid = safeCall(client, 'uid', '');
            if (!uid) return true;
            return false;
        }

        function getClientGroupIds(client) {
            var groups = safeCall(client, 'getServerGroups', []);
            var ids = [];
            if (Array.isArray(groups)) {
                for (var i = 0; i < groups.length; i++) {
                    var gid = safeCall(groups[i], 'id', '');
                    if (gid !== '') ids.push(String(gid));
                }
            }
            return ids;
        }

        function hasAnyGroup(client, groupIdList) {
            if (!groupIdList || groupIdList.length === 0) return false;
            var clientGroups = getClientGroupIds(client);
            for (var i = 0; i < clientGroups.length; i++) {
                if (groupIdList.indexOf(clientGroups[i]) !== -1) return true;
            }
            return false;
        }

        function isAdminClient(client) {
            if (!client) return false;
            if (hasAnyGroup(client, cfg.adminGroupIds)) return true;
            // Also allow SinusBot-bound admin users if adminGroupIds is empty or as a fallback
            try {
                var uid = safeCall(client, 'uid', '');
                if (uid && typeof engine.getUsers === 'function') {
                    var botUsers = engine.getUsers() || [];
                    for (var i = 0; i < botUsers.length; i++) {
                        var u = botUsers[i];
                        var boundUid = safeCall(u, 'tsUid', '') || safeCall(u, 'uid', '');
                        if (boundUid === uid && safeCall(u, 'isAdmin', false)) {
                            return true;
                        }
                    }
                }
            } catch (e) {
                // Ignore if engine.getUsers unavailable
            }
            return false;
        }

        function isTrustedClient(client) {
            if (!client) return false;
            var uid = safeCall(client, 'uid', '');
            if (uid && state.trusted[uid]) return true;
            if (hasAnyGroup(client, cfg.adminGroupIds)) return true;
            if (hasAnyGroup(client, cfg.trustedGroupIds)) return true;
            return false;
        }

        function isWatchedUid(uid) {
            if (!uid) return null;
            if (state.watchlist[uid]) {
                return state.watchlist[uid];
            }
            if (cfg.staticWatchlistUids.indexOf(uid) !== -1) {
                return { uid: uid, reason: 'Configured static watchlist', addedBy: 'config', addedAt: 0 };
            }
            return null;
        }

        function getClientChannel(client) {
            var channels = safeCall(client, 'getChannels', []);
            if (Array.isArray(channels) && channels.length > 0) {
                return channels[0];
            }
            return safeCall(client, 'getAudioChannel', null);
        }

        function isChannelAfk(channel) {
            if (!channel) return false;
            var chId = String(safeCall(channel, 'id', ''));
            if (chId && cfg.afkChannelIds.indexOf(chId) !== -1) {
                return true;
            }
            var chName = String(safeCall(channel, 'name', '')).toLowerCase();
            if (chName) {
                for (var i = 0; i < cfg.afkChannelKeywords.length; i++) {
                    if (chName.indexOf(cfg.afkChannelKeywords[i]) !== -1) {
                        return true;
                    }
                }
            }
            return false;
        }

        function evaluateActiveStatus(client) {
            var channel = getClientChannel(client);
            if (isChannelAfk(channel)) {
                return { active: false, status: 'AFK_CHANNEL', label: 'AFK Channel' };
            }
            if (cfg.excludeAwayFromActive && safeCall(client, 'isAway', false)) {
                return { active: false, status: 'AWAY', label: 'Away' };
            }
            if (cfg.excludeDeafFromActive && safeCall(client, 'isDeaf', false)) {
                return { active: false, status: 'DEAF', label: 'Deafened' };
            }
            if (cfg.excludeMutedFromActive && safeCall(client, 'isMuted', false)) {
                return { active: false, status: 'MUTED', label: 'Muted' };
            }
            if (cfg.maxIdleMs > 0) {
                var idleMs = safeCall(client, 'getIdleTime', 0);
                if (typeof idleMs === 'number' && idleMs >= cfg.maxIdleMs) {
                    return { active: false, status: 'IDLE', label: 'Idle (' + formatDuration(idleMs) + ')' };
                }
            }
            return { active: true, status: 'ACTIVE', label: 'Active' };
        }

        function formatClientLink(client, fallbackUid, fallbackNick) {
            var nick = client ? safeCall(client, 'name', fallbackNick || 'Unknown') : fallbackNick || 'Unknown';
            var uid = client ? safeCall(client, 'uid', fallbackUid || '') : fallbackUid || '';
            var url = client ? safeCall(client, 'getURL', '') : '';
            if (url) {
                return '[URL=' + url + ']' + nick + '[/URL]';
            }
            if (uid) {
                return nick + ' (' + uid + ')';
            }
            return nick;
        }

        // -------------------------------------------------------------------
        // Messaging Helpers (Chunking for TS3 1024-byte Chat & 100-char Poke)
        // -------------------------------------------------------------------
        function sendChunked(sendFn, lines) {
            var MAX_CHUNK = 880;
            var buffer = '';
            for (var i = 0; i < lines.length; i++) {
                var line = String(lines[i]);
                if (buffer.length > 0 && buffer.length + 1 + line.length > MAX_CHUNK) {
                    sendFn(buffer);
                    buffer = line;
                } else {
                    buffer = buffer.length > 0 ? buffer + '\n' + line : line;
                }
            }
            if (buffer.length > 0) {
                sendFn(buffer);
            }
        }

        function replyToMessage(ev, lines) {
            var arr = Array.isArray(lines) ? lines : [String(lines)];
            var sendFn;
            if (ev.mode === 1 && ev.client) {
                sendFn = function (msg) {
                    ev.client.chat(msg);
                };
            } else if (ev.mode === 2 && ev.channel) {
                sendFn = function (msg) {
                    ev.channel.chat(msg);
                };
            } else if (ev.mode === 3) {
                sendFn = function (msg) {
                    backend.chat(msg);
                };
            } else if (ev.client) {
                sendFn = function (msg) {
                    ev.client.chat(msg);
                };
            } else {
                return;
            }
            sendChunked(sendFn, arr);
        }

        // -------------------------------------------------------------------
        // User Record Management & Dual Time Tracking
        // -------------------------------------------------------------------
        function ensureUserRecord(uid, nick, now) {
            var dayKey = getDayKey(now);
            var rec = state.users[uid];
            if (!rec) {
                rec = {
                    uid: uid,
                    lastNick: nick || 'Unknown',
                    knownNicks: nick ? [nick] : [],
                    totalMs: 0,
                    activeMs: 0,
                    todayKey: dayKey,
                    todayTotalMs: 0,
                    todayActiveMs: 0,
                    sessions: 0,
                    firstSeen: now,
                    lastSeen: now,
                    flaggedCount: 0
                };
                state.users[uid] = rec;
                runtime.dirtyUsers = true;
            } else {
                if (nick) {
                    rec.lastNick = nick;
                    if (!Array.isArray(rec.knownNicks)) rec.knownNicks = [];
                    if (rec.knownNicks.indexOf(nick) === -1) {
                        rec.knownNicks.push(nick);
                        if (rec.knownNicks.length > 15) {
                            rec.knownNicks.shift();
                        }
                    }
                }
                if (rec.todayKey !== dayKey) {
                    rec.todayKey = dayKey;
                    rec.todayTotalMs = 0;
                    rec.todayActiveMs = 0;
                }
            }
            return rec;
        }

        function startSession(client, now, incrementSessions) {
            if (shouldIgnoreClientCompletely(client)) return null;
            if (hasAnyGroup(client, cfg.ignoredTrackingGroupIds)) return null;

            var uid = safeCall(client, 'uid', '');
            var nick = safeCall(client, 'name', 'Unknown');
            var rec = ensureUserRecord(uid, nick, now);
            if (incrementSessions) {
                rec.sessions = (rec.sessions || 0) + 1;
            }
            rec.lastSeen = now;
            runtime.dirtyUsers = true;

            var status = evaluateActiveStatus(client);
            var existing = runtime.sessions[uid];
            if (!existing) {
                runtime.sessions[uid] = {
                    connectedAt: now,
                    lastTickAt: now,
                    totalMs: 0,
                    activeMs: 0,
                    wasActive: status.active,
                    lastStatus: status.status,
                    lastLabel: status.label,
                    connInfoPendingUntil: now + 10000
                };
            }
            return runtime.sessions[uid];
        }

        function updateClientTime(client, now, usePreviousStatus) {
            if (shouldIgnoreClientCompletely(client)) return;
            if (hasAnyGroup(client, cfg.ignoredTrackingGroupIds)) return;

            var uid = safeCall(client, 'uid', '');
            var nick = safeCall(client, 'name', 'Unknown');
            var rec = ensureUserRecord(uid, nick, now);
            var session = runtime.sessions[uid];
            if (!session) {
                session = startSession(client, now, false);
                return;
            }

            var deltaMs = now - session.lastTickAt;
            // Guard against negative or huge jumps (e.g. host clock shift / suspend)
            var maxAllowedDelta = Math.max(cfg.tickIntervalMs * 3, 60000);
            if (deltaMs < 0) deltaMs = 0;
            if (deltaMs > maxAllowedDelta) deltaMs = cfg.tickIntervalMs;

            var status = evaluateActiveStatus(client);
            var countAsActive = usePreviousStatus ? Boolean(session.wasActive) : status.active;

            session.lastTickAt = now;
            session.wasActive = status.active;
            session.lastStatus = status.status;
            session.lastLabel = status.label;

            if (deltaMs > 0) {
                rec.totalMs += deltaMs;
                rec.todayTotalMs += deltaMs;
                session.totalMs += deltaMs;

                if (countAsActive) {
                    rec.activeMs += deltaMs;
                    rec.todayActiveMs += deltaMs;
                    session.activeMs += deltaMs;
                }
                rec.lastSeen = now;
                runtime.dirtyUsers = true;
            }
        }

        function endSession(client, now) {
            if (!client) return;
            var uid = safeCall(client, 'uid', '');
            if (!uid) return;
            if (runtime.sessions[uid]) {
                updateClientTime(client, now, true);
                delete runtime.sessions[uid];
            }
        }

        function runTrackingTick() {
            if (!backend.isConnected()) return;
            var now = Date.now();
            var clients = backend.getClients() || [];
            var onlineUids = {};

            for (var i = 0; i < clients.length; i++) {
                var client = clients[i];
                if (shouldIgnoreClientCompletely(client)) continue;
                if (hasAnyGroup(client, cfg.ignoredTrackingGroupIds)) continue;
                var uid = safeCall(client, 'uid', '');
                onlineUids[uid] = true;
                updateClientTime(client, now);
            }

            // Clean up any stale sessions whose clients are no longer present
            var sessionUids = Object.keys(runtime.sessions);
            for (var j = 0; j < sessionUids.length; j++) {
                var suid = sessionUids[j];
                if (!onlineUids[suid]) {
                    delete runtime.sessions[suid];
                }
            }
        }

        function seedOnlineSessions() {
            if (!backend.isConnected()) return;
            var now = Date.now();
            var clients = backend.getClients() || [];
            for (var i = 0; i < clients.length; i++) {
                startSession(clients[i], now, false);
            }
        }

        // -------------------------------------------------------------------
        // Suspicious Detection Engine
        // -------------------------------------------------------------------
        var SEVERITY_RANK = {
            LOW: 1,
            MEDIUM: 2,
            HIGH: 3,
            CRITICAL: 4
        };

        var SEVERITY_COLOR = {
            LOW: '#d4a017',
            MEDIUM: '#e67e22',
            HIGH: '#e74c3c',
            CRITICAL: '#c0392b'
        };

        function checkBlacklistedText(text) {
            var reasons = [];
            if (!text) return reasons;
            var lower = String(text).toLowerCase();
            var normalized = normalizeIdentifier(text);

            for (var i = 0; i < cfg.blacklistedKeywords.length; i++) {
                var kw = cfg.blacklistedKeywords[i];
                var kwLower = kw.toLowerCase();
                var kwNorm = normalizeIdentifier(kw);
                if (lower.indexOf(kwLower) !== -1 || (kwNorm.length >= 3 && normalized.indexOf(kwNorm) !== -1)) {
                    reasons.push('Matched blacklisted keyword "' + kw + '"');
                    break;
                }
            }

            for (var j = 0; j < cfg.blacklistedRegexes.length; j++) {
                var entry = cfg.blacklistedRegexes[j];
                if (entry.regex.test(text)) {
                    reasons.push('Matched blacklisted pattern /' + entry.raw + '/i');
                    break;
                }
            }

            return reasons;
        }

        function checkImpersonation(client, nick) {
            var uid = safeCall(client, 'uid', '');
            var normNick = normalizeIdentifier(nick);
            if (normNick.length < 3) return null;

            var candidates = [];

            // 1. Protected nicknames from config
            for (var i = 0; i < cfg.protectedNicknames.length; i++) {
                candidates.push({
                    label: cfg.protectedNicknames[i],
                    norm: normalizeIdentifier(cfg.protectedNicknames[i]),
                    priority: 'protected nickname'
                });
            }

            // 2. Currently online clients (prioritize staff/trusted)
            var onlineClients = backend.getClients() || [];
            for (var j = 0; j < onlineClients.length; j++) {
                var other = onlineClients[j];
                if (!other || safeCall(other, 'isSelf', false)) continue;
                var otherUid = safeCall(other, 'uid', '');
                if (!otherUid || otherUid === uid) continue;
                var otherNick = safeCall(other, 'name', '');
                if (!otherNick) continue;
                var otherIsStaff = hasAnyGroup(other, cfg.adminGroupIds);
                candidates.push({
                    label: otherNick,
                    norm: normalizeIdentifier(otherNick),
                    priority: otherIsStaff ? 'staff member' : 'online user'
                });
            }

            // 3. Historical known users (different UID)
            var knownUids = Object.keys(state.users);
            for (var k = 0; k < knownUids.length; k++) {
                var kUid = knownUids[k];
                if (kUid === uid) continue;
                var rec = state.users[kUid];
                if (!rec || !rec.lastNick) continue;
                // Only compare against established users (at least 10m tracked or trusted) to avoid noisy one-off guests
                if ((rec.totalMs || 0) < 600000 && !state.trusted[kUid]) continue;
                candidates.push({
                    label: rec.lastNick,
                    norm: normalizeIdentifier(rec.lastNick),
                    priority: 'known user'
                });
            }

            var bestMatch = null;
            for (var c = 0; c < candidates.length; c++) {
                var cand = candidates[c];
                if (!cand.norm || cand.norm.length < 3) continue;

                // Exact normalized match (catches homoglyphs, leetspeak, extra spaces/symbols)
                if (normNick === cand.norm) {
                    return {
                        reason: 'Impersonating ' + cand.priority + ' "' + cand.label + '" (exact lookalike)',
                        severity: cand.priority === 'staff member' || cand.priority === 'protected nickname' ? 'CRITICAL' : 'HIGH'
                    };
                }

                // Prefix/suffix spoofing (e.g. "AdminJohn" or "John1" when cand.norm >= 4)
                if (cand.norm.length >= 4 && normNick.indexOf(cand.norm) !== -1 && normNick.length - cand.norm.length <= 4) {
                    var spoofSim = cand.norm.length / normNick.length;
                    if (!bestMatch || spoofSim > bestMatch.score) {
                        bestMatch = {
                            score: Math.max(spoofSim, 0.85),
                            cand: cand,
                            detail: 'name spoofing'
                        };
                    }
                    continue;
                }

                // Levenshtein similarity for names >= 4 chars
                if (Math.min(normNick.length, cand.norm.length) >= 4) {
                    var sim = stringSimilarity(normNick, cand.norm);
                    if (sim >= cfg.impersonationSimilarity) {
                        if (!bestMatch || sim > bestMatch.score) {
                            bestMatch = {
                                score: sim,
                                cand: cand,
                                detail: Math.round(sim * 100) + '% similar'
                            };
                        }
                    }
                }
            }

            if (bestMatch) {
                return {
                    reason:
                        'Possible impersonation of ' +
                        bestMatch.cand.priority +
                        ' "' +
                        bestMatch.cand.label +
                        '" (' +
                        bestMatch.detail +
                        ')',
                    severity:
                        bestMatch.cand.priority === 'staff member' || bestMatch.cand.priority === 'protected nickname'
                            ? 'CRITICAL'
                            : 'HIGH'
                };
            }
            return null;
        }

        function recordAndCheckRapidReconnect(uid, now) {
            if (!runtime.joinHistoryByUid[uid]) {
                runtime.joinHistoryByUid[uid] = [];
            }
            var history = runtime.joinHistoryByUid[uid];
            history.push(now);

            var cutoff = now - cfg.rapidReconnectWindowMs;
            while (history.length > 0 && history[0] < cutoff) {
                history.shift();
            }

            if (cfg.flagRapidReconnects && history.length >= cfg.rapidReconnectCount) {
                return (
                    'Rapid reconnect spam (' +
                    history.length +
                    ' joins in ' +
                    Math.round(cfg.rapidReconnectWindowMs / 1000) +
                    's)'
                );
            }
            return null;
        }

        function recordAndCheckJoinFlood(uid, nick, now) {
            if (!cfg.flagJoinFlood) return null;
            runtime.recentUntrustedJoins.push({ uid: uid, nick: nick, ts: now });
            var cutoff = now - cfg.joinFloodWindowMs;
            while (runtime.recentUntrustedJoins.length > 0 && runtime.recentUntrustedJoins[0].ts < cutoff) {
                runtime.recentUntrustedJoins.shift();
            }

            var uniqueUids = {};
            var count = 0;
            for (var i = 0; i < runtime.recentUntrustedJoins.length; i++) {
                var u = runtime.recentUntrustedJoins[i].uid;
                if (!uniqueUids[u]) {
                    uniqueUids[u] = true;
                    count++;
                }
            }

            if (count >= cfg.joinFloodCount && now - runtime.lastRaidAlertTs >= cfg.joinFloodWindowMs) {
                runtime.lastRaidAlertTs = now;
                return (
                    'Possible server raid: ' +
                    count +
                    ' distinct untrusted users joined within ' +
                    Math.round(cfg.joinFloodWindowMs / 1000) +
                    's'
                );
            }
            return null;
        }

        function checkNewOrGuestUser(client, isFirstSeenByPlugin, now) {
            if (!cfg.flagNewOrGuestUsers) return [];
            var reasons = [];

            var clientGroups = getClientGroupIds(client);
            var onlyGuestGroups = false;
            if (cfg.guestGroupIds.length > 0 && clientGroups.length > 0) {
                onlyGuestGroups = true;
                for (var i = 0; i < clientGroups.length; i++) {
                    if (cfg.guestGroupIds.indexOf(clientGroups[i]) === -1) {
                        onlyGuestGroups = false;
                        break;
                    }
                }
            }

            if (isFirstSeenByPlugin) {
                reasons.push('First time seen on server (untrusted)');
            } else if (onlyGuestGroups) {
                reasons.push('Guest-only server group');
            }

            // Check TS3 server-reported total connections if available
            var totalConns = safeCall(client, 'getTotalConnections', 0);
            if (cfg.newUserMaxConnections > 0 && typeof totalConns === 'number' && totalConns > 0 && totalConns <= cfg.newUserMaxConnections) {
                reasons.push('Low TS3 connection count (' + totalConns + ')');
            }

            // Check TS3 identity creation time if available (could be seconds or ms depending on SinusBot version)
            var created = safeCall(client, 'getCreationTime', 0);
            if (cfg.newUserMaxAgeHours > 0 && typeof created === 'number' && created > 0) {
                var createdMs = created < 100000000000 ? created * 1000 : created;
                var ageMs = now - createdMs;
                if (ageMs >= 0 && ageMs <= cfg.newUserMaxAgeHours * 3600 * 1000) {
                    reasons.push('Newly created TS3 identity (' + formatDuration(ageMs) + ' old)');
                }
            }

            return reasons;
        }

        function promoteSeverity(current, next) {
            if (!current) return next;
            return (SEVERITY_RANK[next] || 0) > (SEVERITY_RANK[current] || 0) ? next : current;
        }

        function deliverAlert(alertObj, client) {
            var color = SEVERITY_COLOR[alertObj.severity] || '#e74c3c';
            var header =
                format.bold(format.color('[' + alertObj.severity + ' ALERT]', color)) +
                ' ' +
                format.bold(alertObj.triggerType) +
                ': ' +
                formatClientLink(client, alertObj.uid, alertObj.nick);
            var detailLine = 'Reasons: ' + alertObj.reasons.join(' | ');
            var metaLine = 'UID: ' + format.code(alertObj.uid) + ' | Time: ' + formatTimestamp(alertObj.ts);
            var fullMsg = header + '\n' + detailLine + '\n' + metaLine;
            var pokeMsg = truncate(
                '[' + alertObj.severity + '] ' + alertObj.nick + ': ' + alertObj.reasons[0],
                95
            );

            // Always log to SinusBot instance log
            engine.log(
                '[Activity Sentinel] [' +
                    alertObj.severity +
                    '] ' +
                    alertObj.triggerType +
                    ' - ' +
                    alertObj.nick +
                    ' (' +
                    alertObj.uid +
                    '): ' +
                    alertObj.reasons.join('; ')
            );

            // Store in persistent alerts history
            state.alerts.unshift(alertObj);
            if (state.alerts.length > cfg.maxStoredAlerts) {
                state.alerts.length = cfg.maxStoredAlerts;
            }
            saveAlerts();

            // Increment user flagged counter if tracked
            if (alertObj.uid && state.users[alertObj.uid]) {
                state.users[alertObj.uid].flaggedCount = (state.users[alertObj.uid].flaggedCount || 0) + 1;
                runtime.dirtyUsers = true;
            }

            // Deliver to online staff/admin clients
            var mode = cfg.alertDeliveryMode; // '0'=PM, '1'=Poke+PM, '2'=Poke, '3'=Log only
            if (mode !== '3') {
                var clients = backend.getClients() || [];
                for (var i = 0; i < clients.length; i++) {
                    var target = clients[i];
                    if (!target || safeCall(target, 'isSelf', false)) continue;
                    if (!isAdminClient(target)) continue;
                    // Don't alert a user about themselves
                    if (alertObj.uid && safeCall(target, 'uid', '') === alertObj.uid) continue;

                    if (mode === '0' || mode === '1') {
                        target.chat(fullMsg);
                    }
                    if (mode === '1' || mode === '2') {
                        target.poke(pokeMsg);
                    }
                }
            }

            // Optional dedicated alert channel
            if (cfg.alertChannelId) {
                var alertCh = backend.getChannelByID(cfg.alertChannelId);
                if (alertCh) {
                    alertCh.chat(fullMsg);
                }
            }

            // Optional server chat
            if (cfg.alertServerChat) {
                backend.chat(fullMsg);
            }
        }

        function evaluateSuspiciousClient(client, context) {
            if (!cfg.enableSuspiciousDetection) return;
            if (shouldIgnoreClientCompletely(client)) return;

            var now = Date.now();
            var uid = safeCall(client, 'uid', '');
            var nick = safeCall(client, 'name', 'Unknown');
            var trusted = isTrustedClient(client);
            var reasons = [];
            var severity = null;

            // 1. Watchlist check (ALWAYS checked, even if user somehow got a trusted group)
            var watched = isWatchedUid(uid);
            if (watched) {
                var wReason = watched.reason ? 'On watchlist: ' + watched.reason : 'On suspicious watchlist';
                reasons.push(wReason);
                severity = promoteSeverity(severity, 'HIGH');
            }

            // 2. Rapid reconnect check (checked on join, even for untrusted; skip admins)
            if (context.eventType === 'join' && !isAdminClient(client)) {
                var rapidReason = recordAndCheckRapidReconnect(uid, now);
                if (rapidReason) {
                    reasons.push(rapidReason);
                    severity = promoteSeverity(severity, 'HIGH');
                }
            }

            // Skip non-watchlist heuristics for trusted / staff users
            if (!trusted) {
                // 3. Blacklisted nickname & description check
                var nickHits = checkBlacklistedText(nick);
                for (var i = 0; i < nickHits.length; i++) {
                    reasons.push('Nickname ' + nickHits[i].toLowerCase());
                    severity = promoteSeverity(severity, 'HIGH');
                }
                if (cfg.checkClientDescription) {
                    var desc = safeCall(client, 'description', '');
                    var descHits = checkBlacklistedText(desc);
                    for (var d = 0; d < descHits.length; d++) {
                        reasons.push('Description ' + descHits[d].toLowerCase());
                        severity = promoteSeverity(severity, 'MEDIUM');
                    }
                }

                // 4. Impersonation check
                if (cfg.flagImpersonation) {
                    var imp = checkImpersonation(client, nick);
                    if (imp) {
                        reasons.push(imp.reason);
                        severity = promoteSeverity(severity, imp.severity);
                    }
                }

                // 5. New / Guest user check (on join or deferred connInfo update)
                if (context.eventType === 'join' || context.eventType === 'conninfo') {
                    var newReasons = checkNewOrGuestUser(client, Boolean(context.isFirstSeen), now);
                    for (var n = 0; n < newReasons.length; n++) {
                        reasons.push(newReasons[n]);
                        severity = promoteSeverity(severity, context.isFirstSeen ? 'MEDIUM' : 'LOW');
                    }
                }

                // 6. Server-wide join flood / raid detection (on join)
                if (context.eventType === 'join') {
                    var raidReason = recordAndCheckJoinFlood(uid, nick, now);
                    if (raidReason) {
                        deliverAlert(
                            {
                                ts: now,
                                uid: uid,
                                nick: nick,
                                severity: 'CRITICAL',
                                triggerType: 'Server Raid Warning',
                                reasons: [raidReason]
                            },
                            client
                        );
                    }
                }
            }

            if (reasons.length === 0) return;

            // Cooldown check (allow escalation if a higher-severity issue triggers)
            var sevRank = SEVERITY_RANK[severity] || 1;
            var prevAlert = runtime.lastAlertByUid[uid];
            if (
                prevAlert &&
                cfg.alertCooldownMs > 0 &&
                now - prevAlert.ts < cfg.alertCooldownMs &&
                sevRank <= prevAlert.severityRank
            ) {
                return;
            }

            runtime.lastAlertByUid[uid] = { ts: now, severityRank: sevRank };

            var triggerLabel = 'Suspicious Join';
            if (context.eventType === 'nick') triggerLabel = 'Suspicious Nickname Change';
            if (context.eventType === 'conninfo') triggerLabel = 'Suspicious Identity Info';

            deliverAlert(
                {
                    ts: now,
                    uid: uid,
                    nick: nick,
                    severity: severity || 'MEDIUM',
                    triggerType: triggerLabel,
                    reasons: reasons
                },
                client
            );
        }

        // -------------------------------------------------------------------
        // Lookup Helpers for Commands
        // -------------------------------------------------------------------
        function resolveUserTarget(query) {
            if (!query) return null;
            var q = String(query).trim();
            if (!q) return null;

            // 1. Exact UID match in online clients or stored users
            var onlineByUid = backend.getClientByUID(q);
            if (onlineByUid) {
                return {
                    uid: safeCall(onlineByUid, 'uid', q),
                    nick: safeCall(onlineByUid, 'name', q),
                    client: onlineByUid,
                    record: state.users[safeCall(onlineByUid, 'uid', q)] || null
                };
            }
            if (state.users[q]) {
                return {
                    uid: q,
                    nick: state.users[q].lastNick || q,
                    client: null,
                    record: state.users[q]
                };
            }

            var qLower = q.toLowerCase();

            // 2. Online client nickname exact or partial match
            var onlineClients = backend.getClients() || [];
            var partialOnline = null;
            for (var i = 0; i < onlineClients.length; i++) {
                var c = onlineClients[i];
                if (shouldIgnoreClientCompletely(c)) continue;
                var cNick = safeCall(c, 'name', '');
                if (cNick.toLowerCase() === qLower) {
                    var cUid = safeCall(c, 'uid', '');
                    return { uid: cUid, nick: cNick, client: c, record: state.users[cUid] || null };
                }
                if (!partialOnline && cNick.toLowerCase().indexOf(qLower) !== -1) {
                    partialOnline = c;
                }
            }
            if (partialOnline) {
                var pUid = safeCall(partialOnline, 'uid', '');
                return {
                    uid: pUid,
                    nick: safeCall(partialOnline, 'name', ''),
                    client: partialOnline,
                    record: state.users[pUid] || null
                };
            }

            // 3. Stored user nickname exact or partial match (also checks knownNicks)
            var uids = Object.keys(state.users);
            var partialRec = null;
            for (var j = 0; j < uids.length; j++) {
                var rec = state.users[uids[j]];
                if (!rec) continue;
                if ((rec.lastNick || '').toLowerCase() === qLower) {
                    return { uid: rec.uid, nick: rec.lastNick, client: null, record: rec };
                }
                if (!partialRec) {
                    if ((rec.lastNick || '').toLowerCase().indexOf(qLower) !== -1) {
                        partialRec = rec;
                    } else if (Array.isArray(rec.knownNicks)) {
                        for (var k = 0; k < rec.knownNicks.length; k++) {
                            if (String(rec.knownNicks[k]).toLowerCase().indexOf(qLower) !== -1) {
                                partialRec = rec;
                                break;
                            }
                        }
                    }
                }
            }
            if (partialRec) {
                return { uid: partialRec.uid, nick: partialRec.lastNick, client: null, record: partialRec };
            }

            // 4. Fallback: treat as raw UID (useful for adding offline/unseen UIDs to watchlist/trust)
            return { uid: q, nick: q, client: null, record: null, isRawUid: true };
        }

        // -------------------------------------------------------------------
        // Chat Commands
        // -------------------------------------------------------------------
        function cmdActivity(ev, args) {
            var now = Date.now();
            var target;
            if (args.length === 0) {
                var selfUid = safeCall(ev.client, 'uid', '');
                updateClientTime(ev.client, now);
                target = {
                    uid: selfUid,
                    nick: safeCall(ev.client, 'name', 'Unknown'),
                    client: ev.client,
                    record: state.users[selfUid] || ensureUserRecord(selfUid, safeCall(ev.client, 'name', 'Unknown'), now)
                };
            } else {
                var query = args.join(' ');
                target = resolveUserTarget(query);
                if (!target || (!target.record && !target.client)) {
                    replyToMessage(ev, 'User "' + query + '" not found.');
                    return;
                }
                if (target.client) {
                    updateClientTime(target.client, now);
                    target.record = state.users[target.uid] || ensureUserRecord(target.uid, target.nick, now);
                }
            }

            var rec = target.record;
            var dayKey = getDayKey(now);
            var todayTotal = rec.todayKey === dayKey ? rec.todayTotalMs : 0;
            var todayActive = rec.todayKey === dayKey ? rec.todayActiveMs : 0;
            var session = runtime.sessions[target.uid];

            var statusText = 'Offline';
            if (target.client) {
                var st = evaluateActiveStatus(target.client);
                statusText = st.active
                    ? format.color('Online (' + st.label + ')', '#27ae60')
                    : format.color('Online (' + st.label + ')', '#e67e22');
            }

            var lines = [
                format.bold('Activity Stats for ' + rec.lastNick),
                'Status: ' + statusText,
                'Active Time (All-Time): ' +
                    format.bold(formatDuration(rec.activeMs)) +
                    ' (' +
                    formatPercent(rec.activeMs, rec.totalMs) +
                    ' of total)',
                'Total Connected (All-Time): ' + format.bold(formatDuration(rec.totalMs)),
                'Today: Active ' +
                    format.bold(formatDuration(todayActive)) +
                    ' | Total ' +
                    format.bold(formatDuration(todayTotal))
            ];

            if (session) {
                lines.push(
                    'Current Session: Active ' +
                        formatDuration(session.activeMs) +
                        ' | Total ' +
                        formatDuration(session.totalMs)
                );
            }

            lines.push(
                'Sessions: ' +
                    (rec.sessions || 0) +
                    ' | First Seen: ' +
                    formatTimestamp(rec.firstSeen) +
                    ' | Last Seen: ' +
                    formatTimestamp(rec.lastSeen)
            );

            replyToMessage(ev, lines);
        }

        function cmdTop(ev, args) {
            runTrackingTick();
            var mode = 'active';
            var limit = 10;

            if (args.length >= 1) {
                var first = args[0].toLowerCase();
                if (first === 'active' || first === 'total' || first === 'today') {
                    mode = first;
                    if (args.length >= 2) {
                        limit = toNumber(args[1], 10, 1, 25);
                    }
                } else if (!isNaN(Number(first))) {
                    limit = toNumber(first, 10, 1, 25);
                }
            }

            var dayKey = getDayKey(Date.now());
            var list = [];
            var uids = Object.keys(state.users);
            for (var i = 0; i < uids.length; i++) {
                var rec = state.users[uids[i]];
                if (!rec) continue;
                var metric =
                    mode === 'total'
                        ? rec.totalMs || 0
                        : mode === 'today'
                        ? rec.todayKey === dayKey
                            ? rec.todayActiveMs || 0
                            : 0
                        : rec.activeMs || 0;
                if (mode === 'today' && metric <= 0) continue;
                list.push({ rec: rec, metric: metric });
            }

            list.sort(function (a, b) {
                return b.metric - a.metric;
            });

            if (list.length === 0) {
                replyToMessage(ev, 'No activity data recorded yet for "' + mode + '".');
                return;
            }

            var title =
                mode === 'total'
                    ? 'Top ' + Math.min(limit, list.length) + ' Users by Total Connected Time'
                    : mode === 'today'
                    ? 'Top ' + Math.min(limit, list.length) + ' Users by Active Time Today'
                    : 'Top ' + Math.min(limit, list.length) + ' Users by Active Time';

            var lines = [format.bold(title)];
            var count = Math.min(limit, list.length);
            for (var r = 0; r < count; r++) {
                var item = list[r].rec;
                if (mode === 'today') {
                    lines.push(
                        '#' +
                            (r + 1) +
                            ' ' +
                            format.bold(item.lastNick) +
                            ' — Active: ' +
                            formatDuration(item.todayActiveMs) +
                            ' | Total: ' +
                            formatDuration(item.todayTotalMs)
                    );
                } else {
                    lines.push(
                        '#' +
                            (r + 1) +
                            ' ' +
                            format.bold(item.lastNick) +
                            ' — Active: ' +
                            formatDuration(item.activeMs) +
                            ' | Total: ' +
                            formatDuration(item.totalMs) +
                            ' (' +
                            formatPercent(item.activeMs, item.totalMs) +
                            ')'
                    );
                }
            }

            replyToMessage(ev, lines);
        }

        function cmdOnline(ev) {
            runTrackingTick();
            var clients = backend.getClients() || [];
            var lines = [];
            var activeCount = 0;
            var totalCount = 0;

            for (var i = 0; i < clients.length; i++) {
                var c = clients[i];
                if (shouldIgnoreClientCompletely(c)) continue;
                if (hasAnyGroup(c, cfg.ignoredTrackingGroupIds)) continue;
                totalCount++;
                var uid = safeCall(c, 'uid', '');
                var nick = safeCall(c, 'name', 'Unknown');
                var st = evaluateActiveStatus(c);
                if (st.active) activeCount++;
                var sess = runtime.sessions[uid];
                var badge = st.active
                    ? format.color('[' + st.label + ']', '#27ae60')
                    : format.color('[' + st.label + ']', '#e67e22');
                var sessInfo = sess
                    ? ' (Session: ' + formatDuration(sess.activeMs) + ' active / ' + formatDuration(sess.totalMs) + ' total)'
                    : '';
                lines.push('- ' + format.bold(nick) + ' ' + badge + sessInfo);
            }

            if (totalCount === 0) {
                replyToMessage(ev, 'No tracked users are currently online.');
                return;
            }

            lines.unshift(format.bold('Online Users (' + activeCount + ' active / ' + totalCount + ' online)'));
            replyToMessage(ev, lines);
        }

        function cmdWatch(ev, args) {
            if (!isAdminClient(ev.client)) {
                replyToMessage(ev, format.color('Permission denied: Admin/Staff group required.', '#e74c3c'));
                return;
            }

            var sub = (args[0] || 'list').toLowerCase();
            if (sub === 'list') {
                var keys = Object.keys(state.watchlist);
                if (keys.length === 0 && cfg.staticWatchlistUids.length === 0) {
                    replyToMessage(ev, 'Watchlist is empty.');
                    return;
                }
                var lines = [format.bold('Suspicious Watchlist (' + (keys.length + cfg.staticWatchlistUids.length) + ')')];
                for (var i = 0; i < keys.length; i++) {
                    var entry = state.watchlist[keys[i]];
                    lines.push(
                        '- ' +
                            format.bold(entry.nick || entry.uid) +
                            ' (' +
                            format.code(entry.uid) +
                            ') — ' +
                            (entry.reason || 'No reason') +
                            ' [by ' +
                            (entry.addedBy || 'admin') +
                            ' on ' +
                            formatTimestamp(entry.addedAt) +
                            ']'
                    );
                }
                for (var s = 0; s < cfg.staticWatchlistUids.length; s++) {
                    var suid = cfg.staticWatchlistUids[s];
                    if (state.watchlist[suid]) continue;
                    lines.push('- ' + format.code(suid) + ' — Configured static watchlist');
                }
                replyToMessage(ev, lines);
                return;
            }

            if (sub === 'add') {
                if (args.length < 2) {
                    replyToMessage(ev, 'Usage: ' + cfg.commandPrefix + 'watch add <uid|nick> [reason]');
                    return;
                }
                var target = resolveUserTarget(args[1]);
                var reason = args.slice(2).join(' ').trim() || 'Manually flagged by staff';
                state.watchlist[target.uid] = {
                    uid: target.uid,
                    nick: target.isRawUid ? '' : target.nick,
                    reason: reason,
                    addedBy: safeCall(ev.client, 'name', 'Admin'),
                    addedAt: Date.now()
                };
                saveWatchlist();
                replyToMessage(
                    ev,
                    format.color('Added to watchlist: ', '#27ae60') +
                        format.bold(target.nick) +
                        ' (' +
                        format.code(target.uid) +
                        ') — ' +
                        reason
                );
                return;
            }

            if (sub === 'remove' || sub === 'del' || sub === 'rm') {
                if (args.length < 2) {
                    replyToMessage(ev, 'Usage: ' + cfg.commandPrefix + 'watch remove <uid|nick>');
                    return;
                }
                var remTarget = resolveUserTarget(args[1]);
                if (state.watchlist[remTarget.uid]) {
                    delete state.watchlist[remTarget.uid];
                    saveWatchlist();
                    replyToMessage(ev, 'Removed ' + format.bold(remTarget.nick) + ' (' + format.code(remTarget.uid) + ') from watchlist.');
                } else {
                    replyToMessage(ev, 'UID "' + remTarget.uid + '" is not on the dynamic watchlist.');
                }
                return;
            }

            replyToMessage(
                ev,
                'Usage: ' +
                    cfg.commandPrefix +
                    'watch <add|remove|list> [uid|nick] [reason]'
            );
        }

        function cmdTrust(ev, args) {
            if (!isAdminClient(ev.client)) {
                replyToMessage(ev, format.color('Permission denied: Admin/Staff group required.', '#e74c3c'));
                return;
            }

            var sub = (args[0] || 'list').toLowerCase();
            if (sub === 'list') {
                var keys = Object.keys(state.trusted);
                if (keys.length === 0) {
                    replyToMessage(ev, 'Trusted UID whitelist is empty.');
                    return;
                }
                var lines = [format.bold('Trusted UIDs (' + keys.length + ')')];
                for (var i = 0; i < keys.length; i++) {
                    var entry = state.trusted[keys[i]];
                    lines.push(
                        '- ' +
                            format.bold(entry.nick || entry.uid) +
                            ' (' +
                            format.code(entry.uid) +
                            ') [by ' +
                            (entry.addedBy || 'admin') +
                            ']'
                    );
                }
                replyToMessage(ev, lines);
                return;
            }

            if (sub === 'add') {
                if (args.length < 2) {
                    replyToMessage(ev, 'Usage: ' + cfg.commandPrefix + 'trust add <uid|nick>');
                    return;
                }
                var target = resolveUserTarget(args.slice(1).join(' '));
                state.trusted[target.uid] = {
                    uid: target.uid,
                    nick: target.isRawUid ? '' : target.nick,
                    addedBy: safeCall(ev.client, 'name', 'Admin'),
                    addedAt: Date.now()
                };
                saveTrusted();
                replyToMessage(
                    ev,
                    format.color('Added to trusted whitelist: ', '#27ae60') +
                        format.bold(target.nick) +
                        ' (' +
                        format.code(target.uid) +
                        ')'
                );
                return;
            }

            if (sub === 'remove' || sub === 'del' || sub === 'rm') {
                if (args.length < 2) {
                    replyToMessage(ev, 'Usage: ' + cfg.commandPrefix + 'trust remove <uid|nick>');
                    return;
                }
                var remTarget = resolveUserTarget(args.slice(1).join(' '));
                if (state.trusted[remTarget.uid]) {
                    delete state.trusted[remTarget.uid];
                    saveTrusted();
                    replyToMessage(ev, 'Removed ' + format.bold(remTarget.nick) + ' (' + format.code(remTarget.uid) + ') from trusted whitelist.');
                } else {
                    replyToMessage(ev, 'UID "' + remTarget.uid + '" is not in the trusted whitelist.');
                }
                return;
            }

            replyToMessage(ev, 'Usage: ' + cfg.commandPrefix + 'trust <add|remove|list> [uid|nick]');
        }

        function cmdAlerts(ev, args) {
            if (!isAdminClient(ev.client)) {
                replyToMessage(ev, format.color('Permission denied: Admin/Staff group required.', '#e74c3c'));
                return;
            }

            if (args[0] && args[0].toLowerCase() === 'clear') {
                state.alerts = [];
                saveAlerts();
                replyToMessage(ev, 'Cleared suspicious alert history.');
                return;
            }

            var limit = toNumber(args[0], 10, 1, 30);
            if (state.alerts.length === 0) {
                replyToMessage(ev, 'No suspicious alerts recorded.');
                return;
            }

            var count = Math.min(limit, state.alerts.length);
            var lines = [format.bold('Recent Suspicious Alerts (' + count + ' of ' + state.alerts.length + ')')];
            for (var i = 0; i < count; i++) {
                var a = state.alerts[i];
                var col = SEVERITY_COLOR[a.severity] || '#e74c3c';
                lines.push(
                    format.color('[' + a.severity + ']', col) +
                        ' ' +
                        formatTimestamp(a.ts) +
                        ' — ' +
                        format.bold(a.nick) +
                        ' (' +
                        format.code(a.uid) +
                        '): ' +
                        a.reasons.join('; ')
                );
            }
            replyToMessage(ev, lines);
        }

        function cmdUserInfo(ev, args) {
            if (!isAdminClient(ev.client)) {
                replyToMessage(ev, format.color('Permission denied: Admin/Staff group required.', '#e74c3c'));
                return;
            }
            if (args.length === 0) {
                replyToMessage(ev, 'Usage: ' + cfg.commandPrefix + 'userinfo <uid|nick>');
                return;
            }

            var query = args.join(' ');
            var target = resolveUserTarget(query);
            if (!target || (!target.record && !target.client && !isWatchedUid(target.uid) && !state.trusted[target.uid])) {
                replyToMessage(ev, 'No record found for "' + query + '".');
                return;
            }

            if (target.client) {
                updateClientTime(target.client, Date.now());
                target.record = state.users[target.uid] || null;
            }

            var rec = target.record;
            var watched = isWatchedUid(target.uid);
            var trusted = Boolean(state.trusted[target.uid] || (target.client && isTrustedClient(target.client)));

            var lines = [
                format.bold('Admin Dossier: ' + target.nick),
                'UID: ' + format.code(target.uid),
                'Online: ' + (target.client ? 'Yes (' + evaluateActiveStatus(target.client).label + ')' : 'No'),
                'Trusted: ' + (trusted ? 'Yes' : 'No') + ' | Watchlisted: ' + (watched ? 'YES (' + watched.reason + ')' : 'No')
            ];

            if (target.client) {
                var groups = safeCall(target.client, 'getServerGroups', []);
                var gNames = [];
                for (var g = 0; g < groups.length; g++) {
                    gNames.push(safeCall(groups[g], 'name', '?') + ' (' + safeCall(groups[g], 'id', '?') + ')');
                }
                lines.push('Server Groups: ' + (gNames.length > 0 ? gNames.join(', ') : 'None'));
                var totalConns = safeCall(target.client, 'getTotalConnections', 0);
                if (totalConns > 0) {
                    lines.push('TS3 Total Connections: ' + totalConns);
                }
            }

            if (rec) {
                lines.push(
                    'Active Time: ' +
                        formatDuration(rec.activeMs) +
                        ' | Total Time: ' +
                        formatDuration(rec.totalMs) +
                        ' (' +
                        formatPercent(rec.activeMs, rec.totalMs) +
                        ')'
                );
                lines.push(
                    'Sessions: ' +
                        (rec.sessions || 0) +
                        ' | Flagged Alerts: ' +
                        (rec.flaggedCount || 0)
                );
                lines.push('Known Nicknames: ' + (Array.isArray(rec.knownNicks) && rec.knownNicks.length > 0 ? rec.knownNicks.join(', ') : rec.lastNick));
                lines.push('First Seen: ' + formatTimestamp(rec.firstSeen) + ' | Last Seen: ' + formatTimestamp(rec.lastSeen));
            }

            replyToMessage(ev, lines);
        }

        function cmdReset(ev, args) {
            if (!isAdminClient(ev.client)) {
                replyToMessage(ev, format.color('Permission denied: Admin/Staff group required.', '#e74c3c'));
                return;
            }
            if (args.length === 0) {
                replyToMessage(ev, 'Usage: ' + cfg.commandPrefix + 'asreset <uid|nick>');
                return;
            }
            var target = resolveUserTarget(args.join(' '));
            if (!target || !state.users[target.uid]) {
                replyToMessage(ev, 'No tracked stats found for "' + args.join(' ') + '".');
                return;
            }
            var nick = state.users[target.uid].lastNick;
            delete state.users[target.uid];
            delete runtime.sessions[target.uid];
            saveUsers();
            replyToMessage(ev, 'Reset all tracked time stats for ' + format.bold(nick) + ' (' + format.code(target.uid) + ').');
        }

        function cmdHelp(ev) {
            var p = cfg.commandPrefix;
            var lines = [
                format.bold('Activity Sentinel v' + meta.version + ' — Commands'),
                p + 'activity [nick|uid] — Show active & total time stats (aliases: ' + p + 'time, ' + p + 'me)',
                p + 'top [active|total|today] [count] — Show activity leaderboard (alias: ' + p + 'leaderboard)',
                p + 'online — Show currently online users and live active/AFK status',
                p + 'ashelp — Show this help message'
            ];

            if (isAdminClient(ev.client)) {
                lines.push(format.bold('Staff / Admin Commands:'));
                lines.push(p + 'watch add <uid|nick> [reason] — Flag a user on the suspicious watchlist');
                lines.push(p + 'watch remove <uid|nick> | ' + p + 'watch list — Manage watchlist');
                lines.push(p + 'trust add|remove|list [uid|nick] — Manage trusted UID whitelist');
                lines.push(p + 'alerts [count|clear] — View or clear recent suspicious alerts (alias: ' + p + 'suspects)');
                lines.push(p + 'userinfo <uid|nick> — Full admin dossier for a user');
                lines.push(p + 'asreset <uid|nick> — Reset tracked time stats for a user');
            }

            replyToMessage(ev, lines);
        }

        function handleChatCommand(ev) {
            if (!ev || !ev.client || shouldIgnoreClientCompletely(ev.client)) return;
            var text = String(ev.text || '').trim();
            if (!text || text.indexOf(cfg.commandPrefix) !== 0) return;

            var body = text.slice(cfg.commandPrefix.length).trim();
            if (!body) return;
            var parts = body.split(/\s+/);
            var cmd = parts[0].toLowerCase();
            var args = parts.slice(1);

            var publicCommands = ['activity', 'time', 'me', 'top', 'leaderboard', 'rank', 'online', 'ashelp'];
            var adminCommands = ['watch', 'watchlist', 'trust', 'alerts', 'suspects', 'userinfo', 'asreset'];

            if (publicCommands.indexOf(cmd) === -1 && adminCommands.indexOf(cmd) === -1) {
                return;
            }

            if (publicCommands.indexOf(cmd) !== -1 && !cfg.allowPublicStatsCommands && !isAdminClient(ev.client)) {
                replyToMessage(ev, format.color('Permission denied: Stats commands are restricted to staff.', '#e74c3c'));
                return;
            }

            switch (cmd) {
                case 'activity':
                case 'time':
                case 'me':
                    cmdActivity(ev, args);
                    break;
                case 'top':
                case 'leaderboard':
                case 'rank':
                    cmdTop(ev, args);
                    break;
                case 'online':
                    cmdOnline(ev);
                    break;
                case 'ashelp':
                    cmdHelp(ev);
                    break;
                case 'watch':
                case 'watchlist':
                    cmdWatch(ev, args);
                    break;
                case 'trust':
                    cmdTrust(ev, args);
                    break;
                case 'alerts':
                case 'suspects':
                    cmdAlerts(ev, args);
                    break;
                case 'userinfo':
                    cmdUserInfo(ev, args);
                    break;
                case 'asreset':
                    cmdReset(ev, args);
                    break;
            }
        }

        // -------------------------------------------------------------------
        // Event Listeners
        // -------------------------------------------------------------------
        event.on('clientMove', function (ev) {
            if (!ev || !ev.client) return;
            var client = ev.client;
            if (shouldIgnoreClientCompletely(client)) return;

            var now = Date.now();
            var uid = safeCall(client, 'uid', '');

            // Client joined the server
            if (!ev.fromChannel && ev.toChannel) {
                var isFirstSeen = !state.users[uid];
                startSession(client, now, true);

                // Request fresh TS3 connection info (connections count, creation time, idle time)
                try {
                    if (typeof client.requestConnectionInfoUpdate === 'function') {
                        client.requestConnectionInfoUpdate();
                    }
                } catch (e) {
                    // Ignore if unsupported
                }

                evaluateSuspiciousClient(client, { eventType: 'join', isFirstSeen: isFirstSeen });
                return;
            }

            // Client disconnected from the server
            if (ev.fromChannel && !ev.toChannel) {
                endSession(client, now);
                return;
            }

            // Client moved between channels: flush elapsed time with previous state before updating
            if (ev.fromChannel && ev.toChannel) {
                updateClientTime(client, now, true);
            }
        });

        event.on('clientConnectionInfoUpdate', function (client) {
            if (!client || shouldIgnoreClientCompletely(client)) return;
            var uid = safeCall(client, 'uid', '');
            var session = runtime.sessions[uid];
            if (!session || !session.connInfoPendingUntil) return;
            var now = Date.now();
            if (now <= session.connInfoPendingUntil) {
                session.connInfoPendingUntil = 0;
                evaluateSuspiciousClient(client, { eventType: 'conninfo', isFirstSeen: false });
            }
        });

        event.on('clientNick', function (client, oldNick) {
            if (!client || shouldIgnoreClientCompletely(client)) return;
            var now = Date.now();
            var uid = safeCall(client, 'uid', '');
            var newNick = safeCall(client, 'name', 'Unknown');
            ensureUserRecord(uid, newNick, now);
            evaluateSuspiciousClient(client, { eventType: 'nick', oldNick: oldNick });
        });

        // Flush timing right before state transitions so active/inactive split stays accurate
        var stateEvents = ['clientAway', 'clientBack', 'clientMute', 'clientUnmute', 'clientDeaf', 'clientUndeaf'];
        for (var eIdx = 0; eIdx < stateEvents.length; eIdx++) {
            event.on(stateEvents[eIdx], function (client) {
                if (client && !shouldIgnoreClientCompletely(client)) {
                    updateClientTime(client, Date.now(), true);
                }
            });
        }

        event.on('chat', handleChatCommand);

        event.on('connect', function () {
            engine.log('[Activity Sentinel] Connected to TeamSpeak 3 server; initializing online sessions.');
            seedOnlineSessions();
        });

        event.on('disconnect', function () {
            runTrackingTick();
            runtime.sessions = {};
            saveAll();
        });

        event.on('unload', function () {
            if (runtime.tickTimer) clearInterval(runtime.tickTimer);
            if (runtime.saveTimer) clearInterval(runtime.saveTimer);
            runTrackingTick();
            saveAll();
            engine.log('[Activity Sentinel] Saved state and unloaded cleanly.');
        });

        // -------------------------------------------------------------------
        // Startup Timers & Initialization
        // -------------------------------------------------------------------
        seedOnlineSessions();

        runtime.tickTimer = setInterval(function () {
            runTrackingTick();
        }, cfg.tickIntervalMs);

        runtime.saveTimer = setInterval(function () {
            if (runtime.dirtyUsers) {
                saveUsers();
            }
        }, cfg.saveIntervalMs);

        engine.log(
            '[Activity Sentinel] v' +
                meta.version +
                ' loaded (prefix="' +
                cfg.commandPrefix +
                '", tick=' +
                cfg.tickIntervalMs / 1000 +
                's, trackedUsers=' +
                Object.keys(state.users).length +
                ', watchlist=' +
                Object.keys(state.watchlist).length +
                ').'
        );
    }
);
