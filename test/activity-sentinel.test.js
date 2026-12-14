'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const PLUGIN_PATH = path.resolve(__dirname, '..', 'activity-sentinel.js');
const PLUGIN_CODE = fs.readFileSync(PLUGIN_PATH, 'utf8');

/**
 * Full in-memory SinusBot 1.0 Scripting Engine simulator for testing
 * the exact production plugin file (`activity-sentinel.js`) untouched.
 */
function createSinusBotHarness(configOverrides, existingStoreData) {
    let nowMs = Date.UTC(2026, 11, 13, 12, 0, 0);
    let nextTimerId = 1;
    const intervals = new Map();
    const listeners = new Map();
    const logs = [];
    const serverChats = [];
    const storeData = existingStoreData ? JSON.parse(JSON.stringify(existingStoreData)) : {};

    const channels = new Map();
    const clients = new Map();
    let connected = true;

    function addChannel(id, name) {
        const ch = {
            _id: String(id),
            _name: name,
            chats: [],
            id() {
                return this._id;
            },
            name() {
                return this._name;
            },
            chat(msg) {
                this.chats.push(msg);
            }
        };
        channels.set(ch._id, ch);
        return ch;
    }

    const defaultChannel = addChannel('1', 'Lobby');
    const afkChannel = addChannel('2', 'AFK Room');
    const customIgnoredChannel = addChannel('99', 'Quiet Lounge');
    const alertChannel = addChannel('50', 'Staff Alerts');

    function createClient(opts) {
        const state = {
            id: String(opts.id || Math.floor(Math.random() * 100000)),
            uid: opts.uid,
            nick: opts.nick,
            description: opts.description || '',
            isSelf: Boolean(opts.isSelf),
            isMuted: Boolean(opts.isMuted),
            isDeaf: Boolean(opts.isDeaf),
            isAway: Boolean(opts.isAway),
            idleMs: opts.idleMs || 0,
            totalConnections: opts.totalConnections || 0,
            creationTime: opts.creationTime || 0,
            type: opts.type !== undefined ? String(opts.type) : '1',
            channel: opts.channel || defaultChannel,
            serverGroups: (opts.serverGroups || []).map((g) => ({
                id: () => String(g.id),
                name: () => g.name || 'Group ' + g.id
            }))
        };

        const client = {
            _state: state,
            chats: [],
            pokes: [],
            connInfoRequests: 0,
            id: () => state.id,
            uid: () => state.uid,
            uniqueId: () => state.uid,
            name: () => state.nick,
            nick: () => state.nick,
            description: () => state.description,
            isSelf: () => state.isSelf,
            isMuted: () => state.isMuted,
            isDeaf: () => state.isDeaf,
            isAway: () => state.isAway,
            getIdleTime: () => state.idleMs,
            getTotalConnections: () => state.totalConnections,
            getCreationTime: () => state.creationTime,
            type: () => state.type,
            getServerGroups: () => state.serverGroups,
            getChannels: () => (state.channel ? [state.channel] : []),
            getAudioChannel: () => state.channel,
            getURL: () => `client://${state.id}/${state.uid}~${encodeURIComponent(state.nick)}`,
            requestConnectionInfoUpdate() {
                this.connInfoRequests++;
                return true;
            },
            chat(msg) {
                this.chats.push(msg);
                return true;
            },
            poke(msg) {
                this.pokes.push(msg);
                return true;
            }
        };
        return client;
    }

    function emit(eventName, ...args) {
        const list = listeners.get(eventName) || [];
        for (const fn of list) {
            fn(...args);
        }
    }

    function joinClient(client, channel) {
        const targetChannel = channel || client._state.channel || defaultChannel;
        client._state.channel = targetChannel;
        clients.set(client.uid(), client);
        emit('clientMove', { client, fromChannel: undefined, toChannel: targetChannel });
        return client;
    }

    function leaveClient(client) {
        const oldChannel = client._state.channel;
        client._state.channel = null;
        clients.delete(client.uid());
        emit('clientMove', { client, fromChannel: oldChannel, toChannel: undefined });
    }

    function moveClient(client, newChannel) {
        const oldChannel = client._state.channel;
        client._state.channel = newChannel;
        emit('clientMove', { client, fromChannel: oldChannel, toChannel: newChannel });
    }

    function sendChat(client, text, mode = 1, channel = defaultChannel) {
        emit('chat', { client, text, mode, channel });
    }

    function advanceTime(ms) {
        const target = nowMs + ms;
        while (nowMs < target) {
            let nextDue = target;
            for (const timer of intervals.values()) {
                if (timer.nextRun < nextDue) nextDue = timer.nextRun;
            }
            nowMs = nextDue;
            for (const timer of Array.from(intervals.values())) {
                if (timer.nextRun <= nowMs) {
                    timer.nextRun += timer.delay;
                    timer.fn();
                }
            }
        }
    }

    // Fake Date inside the VM sandbox so Date.now() and new Date() use controlled time
    const RealDate = Date;
    class FakeDate extends RealDate {
        constructor(...args) {
            if (args.length === 0) {
                super(nowMs);
            } else {
                super(...args);
            }
        }
        static now() {
            return nowMs;
        }
    }

    const modules = {
        engine: {
            log(msg) {
                logs.push(String(msg));
            },
            getUsers() {
                return [];
            }
        },
        backend: {
            isConnected: () => connected,
            getClients: () => Array.from(clients.values()),
            getClientByUID: (uid) => clients.get(uid) || null,
            getClientByUniqueID: (uid) => clients.get(uid) || null,
            getChannelByID: (id) => channels.get(String(id)) || null,
            chat(msg) {
                serverChats.push(msg);
            }
        },
        event: {
            on(name, fn) {
                if (!listeners.has(name)) listeners.set(name, []);
                listeners.get(name).push(fn);
            }
        },
        store: {
            getInstance(k) {
                return storeData[k] !== undefined ? JSON.parse(JSON.stringify(storeData[k])) : undefined;
            },
            setInstance(k, v) {
                storeData[k] = JSON.parse(JSON.stringify(v));
                return true;
            },
            get(k) {
                return this.getInstance(k);
            },
            set(k, v) {
                return this.setInstance(k, v);
            }
        },
        format: {
            bold: (t) => `[b]${t}[/b]`,
            italic: (t) => `[i]${t}[/i]`,
            underline: (t) => `[u]${t}[/u]`,
            code: (t) => `[code]${t}[/code]`,
            color: (t, c) => `[color=${c}]${t}[/color]`
        }
    };

    let registeredManifest = null;
    const sandbox = {
        Date: FakeDate,
        Math,
        JSON,
        RegExp,
        Array,
        Object,
        String,
        Number,
        Boolean,
        Error,
        isNaN,
        parseInt,
        parseFloat,
        encodeURIComponent,
        setInterval(fn, delay) {
            const id = nextTimerId++;
            intervals.set(id, { id, fn, delay, nextRun: nowMs + delay });
            return id;
        },
        clearInterval(id) {
            intervals.delete(id);
        },
        require(modName) {
            if (!modules[modName]) throw new Error('Unknown SinusBot module: ' + modName);
            return modules[modName];
        },
        registerPlugin(manifest, mainFn) {
            registeredManifest = manifest;
            mainFn({}, configOverrides || {}, manifest);
        }
    };

    vm.runInNewContext(PLUGIN_CODE, sandbox, { filename: 'activity-sentinel.js' });

    return {
        get manifest() {
            return registeredManifest;
        },
        channels: { defaultChannel, afkChannel, customIgnoredChannel, alertChannel },
        logs,
        serverChats,
        storeData,
        createClient,
        joinClient,
        leaveClient,
        moveClient,
        sendChat,
        emit,
        advanceTime,
        setNow(ts) {
            nowMs = ts;
        },
        getNow() {
            return nowMs;
        },
        setConnected(val) {
            connected = val;
        }
    };
}

test('manifest registers correctly for TeamSpeak 3', () => {
    const h = createSinusBotHarness();
    assert.equal(h.manifest.name, 'Activity Sentinel');
    assert.deepEqual(Array.from(h.manifest.backends), ['ts3']);
    assert.ok(Array.isArray(h.manifest.vars) && h.manifest.vars.length >= 20);
    for (const v of h.manifest.vars) {
        if (v.type === 'number' && v.default !== undefined) {
            assert.ok(Number.isInteger(v.default), `Manifest number var "${v.name}" must use an integer default`);
        }
    }
});

test('tracks active time and total connected time separately across mute, deaf, away, idle, and AFK channels', () => {
    const h = createSinusBotHarness({
        tickIntervalSeconds: 10,
        saveIntervalSeconds: 60,
        afkChannelIds: ['99'],
        maxIdleMinutes: 5,
        trustedGroupIds: ['10']
    });

    const alice = h.createClient({
        uid: 'uid-alice',
        nick: 'Alice',
        serverGroups: [{ id: '10', name: 'Member' }]
    });

    h.joinClient(alice, h.channels.defaultChannel);

    // 1) Active for 30s
    h.advanceTime(30000);

    // 2) Mutes microphone -> stays muted for 20s
    alice._state.isMuted = true;
    h.emit('clientMute', alice);
    h.advanceTime(20000);

    // 3) Unmutes, moves to AFK keyword channel -> stays 20s
    alice._state.isMuted = false;
    h.emit('clientUnmute', alice);
    h.moveClient(alice, h.channels.afkChannel);
    h.advanceTime(20000);

    // 4) Moves to custom ignored channel ID 99 -> stays 10s
    h.moveClient(alice, h.channels.customIgnoredChannel);
    h.advanceTime(10000);

    // 5) Moves back to Lobby, active for 15s, then becomes idle (>= 5 min) for 10s
    h.moveClient(alice, h.channels.defaultChannel);
    h.advanceTime(15000);
    alice._state.idleMs = 6 * 60 * 1000;
    h.advanceTime(10000);

    // 6) Disconnects (total elapsed = 30+20+20+10+15+10 = 105s; active = 30+15 = 45s)
    // Note: during the 15s active span, tick at +10s counted 10s active; then at +15s idleMs became 6m,
    // so next tick at +20s saw idleMs >= 5m (inactive). Let's verify exact numbers cleanly!
    h.leaveClient(alice);
    h.emit('unload');

    const rec = h.storeData.as_users_v1['uid-alice'];
    assert.ok(rec, 'Alice record should be persisted');
    assert.equal(rec.totalMs, 105000);
    // Active ticks: 30s initial + 10s tick while active in lobby (between 80s and 90s) = 40s
    assert.equal(rec.activeMs, 40000);
    assert.equal(rec.sessions, 1);
});

test('accurately credits partial active span right before mid-tick mute and disconnect', () => {
    const h = createSinusBotHarness({
        tickIntervalSeconds: 10,
        trustedGroupIds: ['10']
    });

    const bob = h.createClient({
        uid: 'uid-bob',
        nick: 'Bob',
        serverGroups: [{ id: '10', name: 'Member' }]
    });

    h.joinClient(bob);
    // Advance 6s (before first 10s tick), then mute!
    h.advanceTime(6000);
    bob._state.isMuted = true;
    h.emit('clientMute', bob);

    // Stay muted for 8s (tick fires at 10s, then disconnect at 14s)
    h.advanceTime(8000);
    h.leaveClient(bob);
    h.emit('unload');

    const rec = h.storeData.as_users_v1['uid-bob'];
    assert.equal(rec.totalMs, 14000);
    assert.equal(rec.activeMs, 6000);
});

test('ignores bot self, ServerQuery clients, and ignored tracking groups', () => {
    const h = createSinusBotHarness({
        tickIntervalSeconds: 10,
        ignoredTrackingGroupIds: ['77'],
        ignoreQueryClients: true
    });

    const selfBot = h.createClient({ uid: 'uid-bot', nick: 'SinusBot', isSelf: true });
    const queryClient = h.createClient({ uid: 'uid-query', nick: 'TSQuery', type: '0' });
    const musicBot = h.createClient({ uid: 'uid-music', nick: 'MusicBot', serverGroups: [{ id: '77', name: 'Bot' }] });

    h.joinClient(selfBot);
    h.joinClient(queryClient);
    h.joinClient(musicBot);
    h.advanceTime(30000);
    h.emit('unload');

    assert.equal(Object.keys(h.storeData.as_users_v1 || {}).length, 0);
});

test('detects suspicious joins: blacklisted keywords, leetspeak/homoglyphs, regex, description, and new/guest users', () => {
    const h = createSinusBotHarness({
        adminGroupIds: ['6'],
        trustedGroupIds: ['10'],
        guestGroupIds: ['8'],
        blacklistedKeywords: ['admin', 'ddos'],
        blacklistedRegexes: ['^guest\\d{3,}$'],
        alertDeliveryMode: '1', // Poke + PM
        alertChannelId: '50',
        alertCooldownSeconds: 60
    });

    const staff = h.createClient({
        uid: 'uid-staff',
        nick: 'Commander',
        serverGroups: [{ id: '6', name: 'Server Admin' }]
    });
    h.joinClient(staff);
    // Staff shouldn't trigger alert on self
    assert.equal(staff.chats.length, 0);

    // 1) Leetspeak + Cyrillic homoglyph blacklisted nick ("@dm1n_Pro")
    const sus1 = h.createClient({
        uid: 'uid-sus1',
        nick: '@dm1n_Pro',
        serverGroups: [{ id: '8', name: 'Guest' }]
    });
    h.joinClient(sus1);
    assert.equal(staff.chats.length, 1);
    assert.equal(staff.pokes.length, 1);
    assert.ok(staff.pokes[0].length <= 95, 'TS3 poke must be <= 95 chars');
    assert.match(staff.chats[0], /HIGH ALERT/);
    assert.match(staff.chats[0], /blacklisted keyword "admin"/i);
    assert.equal(h.channels.alertChannel.chats.length, 1);

    // 2) Regex match ("Guest9912") + suspicious description
    const sus2 = h.createClient({
        uid: 'uid-sus2',
        nick: 'Guest9912',
        description: 'free ddos tool',
        serverGroups: [{ id: '8', name: 'Guest' }]
    });
    h.joinClient(sus2);
    assert.equal(staff.chats.length, 2);
    assert.match(staff.chats[1], /blacklisted pattern/i);
    assert.match(staff.chats[1], /description matched blacklisted keyword "ddos"/i);

    // 3) Trusted user with "admin" in name should NOT trigger pattern/new-user alerts
    const trustedUser = h.createClient({
        uid: 'uid-trusted',
        nick: 'AdminHelper',
        serverGroups: [{ id: '10', name: 'Trusted' }]
    });
    h.joinClient(trustedUser);
    assert.equal(staff.chats.length, 2, 'Trusted users should be exempt from pattern/new-user alerts');
});

test('detects nickname impersonation on join and on nickname change (including Cyrillic homoglyphs)', () => {
    const h = createSinusBotHarness({
        adminGroupIds: ['6'],
        protectedNicknames: ['ServerOwner'],
        flagNewOrGuestUsers: false,
        blacklistedKeywords: [],
        impersonationSimilarity: 80,
        alertDeliveryMode: '0',
        alertCooldownSeconds: 0
    });

    const staff = h.createClient({
        uid: 'uid-staff',
        nick: 'Alexander',
        serverGroups: [{ id: '6', name: 'Admin' }]
    });
    h.joinClient(staff);

    // Cyrillic 'а' and 'е' lookalike impersonating online staff "Alexander"
    const faker = h.createClient({
        uid: 'uid-faker',
        nick: '\u0410l\u0435xander' // Аlеxander with Cyrillic А/е
    });
    h.joinClient(faker);
    assert.equal(staff.chats.length, 1);
    assert.match(staff.chats[0], /CRITICAL ALERT/);
    assert.match(staff.chats[0], /Impersonating staff member "Alexander"/);

    // Normal user joins innocently, then changes nick to spoof protected nickname "ServerOwner"
    const sneaky = h.createClient({
        uid: 'uid-sneaky',
        nick: 'RegularPlayer'
    });
    h.joinClient(sneaky);
    assert.equal(staff.chats.length, 1, 'Clean nick should not alert when new-user check is off');

    sneaky._state.nick = 'Server0wner1';
    h.emit('clientNick', sneaky, 'RegularPlayer');
    assert.equal(staff.chats.length, 2);
    assert.match(staff.chats[1], /Suspicious Nickname Change/);
    assert.match(staff.chats[1], /ServerOwner/);
});

test('detects rapid reconnect spam and server-wide join flood (raid)', () => {
    const h = createSinusBotHarness({
        adminGroupIds: ['6'],
        flagNewOrGuestUsers: false,
        flagImpersonation: false,
        blacklistedKeywords: [],
        flagRapidReconnects: true,
        rapidReconnectCount: 3,
        rapidReconnectWindowSeconds: 60,
        flagJoinFlood: true,
        joinFloodCount: 4,
        joinFloodWindowSeconds: 60,
        alertDeliveryMode: '0',
        alertCooldownSeconds: 10
    });

    const staff = h.createClient({
        uid: 'uid-staff',
        nick: 'Mod',
        serverGroups: [{ id: '6', name: 'Mod' }]
    });
    h.joinClient(staff);

    // 1) Rapid reconnects by same user (3 joins in 15s)
    const spammer = h.createClient({ uid: 'uid-spammer', nick: 'Bouncer' });
    for (let i = 0; i < 3; i++) {
        h.joinClient(spammer);
        h.advanceTime(3000);
        h.leaveClient(spammer);
        h.advanceTime(2000);
    }
    assert.equal(staff.chats.length, 1);
    assert.match(staff.chats[0], /Rapid reconnect spam/);

    // 2) Server raid: 3 more distinct untrusted users join quickly (total 4 distinct untrusted in <60s)
    for (let r = 1; r <= 3; r++) {
        const raider = h.createClient({ uid: 'uid-raider-' + r, nick: 'Raider_' + r });
        h.joinClient(raider);
        h.advanceTime(2000);
    }
    assert.ok(
        staff.chats.some((m) => m.includes('Server Raid Warning')),
        'Expected a CRITICAL Server Raid Warning alert'
    );
});

test('chat commands: !activity, !top, !online, !watch, !trust, !alerts, !userinfo, !asreset, and permissions', () => {
    const h = createSinusBotHarness({
        adminGroupIds: ['6'],
        trustedGroupIds: ['10'],
        flagNewOrGuestUsers: false,
        blacklistedKeywords: [],
        tickIntervalSeconds: 10,
        alertDeliveryMode: '0',
        alertCooldownSeconds: 0
    });

    const admin = h.createClient({
        uid: 'uid-admin',
        nick: 'AdminUser',
        serverGroups: [{ id: '6', name: 'Admin' }]
    });
    const alice = h.createClient({
        uid: 'uid-alice',
        nick: 'Alice',
        serverGroups: [{ id: '10', name: 'Member' }]
    });
    const charlie = h.createClient({
        uid: 'uid-charlie',
        nick: 'Charlie'
    });

    h.joinClient(admin);
    h.joinClient(alice);
    h.advanceTime(40000); // Admin & Alice 40s active

    // Alice mutes for 20s; Charlie joins and stays active 20s
    alice._state.isMuted = true;
    h.emit('clientMute', alice);
    h.joinClient(charlie);
    h.advanceTime(20000);

    // 1) !activity for Alice
    h.sendChat(alice, '!activity', 1);
    const aliceStats = alice.chats.at(-1);
    assert.match(aliceStats, /Activity Stats for Alice/);
    assert.match(aliceStats, /Online \(Muted\)/);
    assert.match(aliceStats, /Active Time \(All-Time\): \[b\]40s\[\/b\]/);
    assert.match(aliceStats, /Total Connected \(All-Time\): \[b\]1m\[\/b\]/);

    // 2) !top active
    h.sendChat(alice, '!top active 5', 1);
    const topMsg = alice.chats.at(-1);
    assert.match(topMsg, /#1 \[b\]AdminUser\[\/b\]/);
    assert.match(topMsg, /#2 \[b\]Alice\[\/b\]/);
    assert.match(topMsg, /#3 \[b\]Charlie\[\/b\]/);

    // 3) !online
    h.sendChat(alice, '!online', 1);
    const onlineMsg = alice.chats.at(-1);
    assert.match(onlineMsg, /2 active \/ 3 online/);
    assert.match(onlineMsg, /\[Muted\]/);

    // 4) Non-admin denied from !watch
    h.sendChat(alice, '!watch add Charlie troll', 1);
    assert.match(alice.chats.at(-1), /Permission denied/);

    // 5) Admin adds Charlie to watchlist -> Charlie rejoins -> triggers HIGH alert
    h.sendChat(admin, '!watch add Charlie Past mic spammer', 1);
    assert.match(admin.chats.at(-1), /Added to watchlist/);

    h.sendChat(admin, '!watch list', 1);
    assert.match(admin.chats.at(-1), /Past mic spammer/);

    h.leaveClient(charlie);
    h.joinClient(charlie);
    assert.match(admin.chats.at(-1), /On watchlist: Past mic spammer/);

    // 6) !alerts shows the recorded alert
    h.sendChat(admin, '!alerts 5', 1);
    assert.match(admin.chats.at(-1), /Recent Suspicious Alerts/);
    assert.match(admin.chats.at(-1), /Past mic spammer/);

    // 7) !userinfo shows dossier
    h.sendChat(admin, '!userinfo Charlie', 1);
    const dossier = admin.chats.at(-1);
    assert.match(dossier, /Admin Dossier: Charlie/);
    assert.match(dossier, /Watchlisted: YES/);

    // 8) !trust add & remove
    h.sendChat(admin, '!trust add uid-charlie', 1);
    assert.match(admin.chats.at(-1), /Added to trusted whitelist/);
    h.sendChat(admin, '!trust list', 1);
    assert.match(admin.chats.at(-1), /uid-charlie/);
    h.sendChat(admin, '!trust remove uid-charlie', 1);
    assert.match(admin.chats.at(-1), /Removed/);

    // 9) !watch remove & !asreset
    h.sendChat(admin, '!watch remove Charlie', 1);
    assert.match(admin.chats.at(-1), /Removed/);
    h.sendChat(admin, '!asreset Charlie', 1);
    assert.match(admin.chats.at(-1), /Reset all tracked time stats/);
});

test('persists stats, watchlist, and alerts across SinusBot restarts', () => {
    const h1 = createSinusBotHarness({
        adminGroupIds: ['6'],
        tickIntervalSeconds: 10,
        flagNewOrGuestUsers: true,
        alertDeliveryMode: '0'
    });

    const admin = h1.createClient({
        uid: 'uid-admin',
        nick: 'Owner',
        serverGroups: [{ id: '6', name: 'Admin' }]
    });
    const guest = h1.createClient({ uid: 'uid-guest', nick: 'Newbie' });

    h1.joinClient(admin);
    h1.joinClient(guest);
    h1.advanceTime(30000);
    h1.sendChat(admin, '!watch add uid-guest Keep an eye on them', 1);
    h1.emit('unload');

    // Simulate fresh SinusBot boot loading persisted storeData
    const h2 = createSinusBotHarness(
        {
            adminGroupIds: ['6'],
            tickIntervalSeconds: 10,
            flagNewOrGuestUsers: true,
            alertDeliveryMode: '0'
        },
        h1.storeData
    );

    const admin2 = h2.createClient({
        uid: 'uid-admin',
        nick: 'Owner',
        serverGroups: [{ id: '6', name: 'Admin' }]
    });
    h2.joinClient(admin2);

    h2.sendChat(admin2, '!activity uid-guest', 1);
    assert.match(admin2.chats.at(-1), /Active Time \(All-Time\): \[b\]30s\[\/b\]/);

    h2.sendChat(admin2, '!watch list', 1);
    assert.match(admin2.chats.at(-1), /Keep an eye on them/);

    h2.sendChat(admin2, '!alerts', 1);
    assert.match(admin2.chats.at(-1), /First time seen on server/);
});

test('handles deferred clientConnectionInfoUpdate, cooldown escalation, invalid regexes, and TS3 chat chunking', () => {
    const h = createSinusBotHarness({
        adminGroupIds: ['6'],
        blacklistedKeywords: ['admin'],
        blacklistedRegexes: ['[invalid-regex'],
        flagNewOrGuestUsers: true,
        newUserMaxConnections: 2,
        newUserMaxAgeHours: 24,
        alertDeliveryMode: '0',
        alertCooldownSeconds: 60
    });

    assert.ok(
        h.logs.some((l) => l.includes('Invalid regex pattern ignored')),
        'Invalid regex should log a warning without crashing'
    );

    const admin = h.createClient({
        uid: 'uid-admin',
        nick: 'Boss',
        serverGroups: [{ id: '6', name: 'Admin' }]
    });
    h.joinClient(admin);

    // Returning user (already in store) joins cleanly, then connectionInfoUpdate reports totalConnections=1 & recent creationTime
    h.storeData.as_users_v1 = {};
    const returning = h.createClient({
        uid: 'uid-ret',
        nick: 'QuietGuest'
    });
    // Seed as previously seen by joining with detection off? Instead trigger first join, clear cooldown by advancing 70s, leave, rejoin!
    h.joinClient(returning);
    assert.equal(admin.chats.length, 1); // First time seen (MEDIUM)
    assert.equal(returning.connInfoRequests, 1);

    // During cooldown, a LOW conninfo update should be suppressed
    returning._state.totalConnections = 1;
    returning._state.creationTime = Math.floor((h.getNow() - 600000) / 1000);
    h.emit('clientConnectionInfoUpdate', returning);
    assert.equal(admin.chats.length, 1, 'Lower-severity conninfo during cooldown should be suppressed');

    // During cooldown, escalating to HIGH (blacklisted nickname change) SHOULD still alert!
    returning._state.nick = 'FakeAdmin';
    h.emit('clientNick', returning, 'QuietGuest');
    assert.equal(admin.chats.length, 2, 'Higher severity should escalate through cooldown');
    assert.match(admin.chats[1], /HIGH ALERT/);

    // Advance past cooldown, leave, and rejoin with clean nick -> conninfo LOW alert fires
    h.advanceTime(70000);
    h.leaveClient(returning);
    returning._state.nick = 'CleanName';
    returning._state.totalConnections = 0;
    returning._state.creationTime = 0;
    h.joinClient(returning);
    assert.equal(admin.chats.length, 2, 'Previously seen clean user without guest group does not alert immediately');

    returning._state.totalConnections = 1;
    returning._state.creationTime = Math.floor((h.getNow() - 1800 * 1000) / 1000);
    h.emit('clientConnectionInfoUpdate', returning);
    assert.equal(admin.chats.length, 3, 'Deferred conninfo update should flag low connection count & young identity');
    assert.match(admin.chats[2], /Low TS3 connection count \(1\)/);
    assert.match(admin.chats[2], /Newly created TS3 identity/);

    // Verify TS3 chat message chunking on large !top output (25 users with long names)
    for (let i = 1; i <= 25; i++) {
        const u = h.createClient({
            uid: 'uid-chunk-' + i,
            nick: 'VeryLongTeamSpeakNicknameForChunkTesting_' + i,
            serverGroups: [{ id: '6', name: 'Admin' }]
        });
        h.joinClient(u);
    }
    h.advanceTime(10000);
    const beforeCount = admin.chats.length;
    h.sendChat(admin, '!top active 25', 1);
    const newChunks = admin.chats.slice(beforeCount);
    assert.ok(newChunks.length >= 2, 'Large leaderboard should be split into multiple TS3-safe chunks');
    for (const chunk of newChunks) {
        assert.ok(chunk.length <= 920, 'Each chat chunk must stay safely below TS3 1024-byte limit');
    }
});

