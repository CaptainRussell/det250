/* Storm HQ (Det 250): Storm Spaces back end (Google Apps Script web app).
   Room reservations for the AFROTC Classroom (Armory 141) and the Cadet Conference
   Room (Armory 101). Asked for by the cadet A6/DT; built Dec 2026 (Captain Russell).

   This file holds no password and no secret, so it lives in the repo and is pasted
   into Apps Script as it is.

   Set up (one time):
     1. Make a new Google Sheet named "Storm Spaces" (it only holds reservations).
     2. Extensions > Apps Script, delete what is there, paste this whole file, Save.
        (A script made on its own at script.google.com works too: it makes a Sheet
        named "Storm Spaces" in your Drive the first time it runs and keeps using it.)
     3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
     4. Put the /exec URL in SPACES_URL in storm-spaces/index.html (ask the assistant).
     5. Open Storm Spaces signed in with the CADRE password. The page sends this script
        a fingerprint (SHA-256) of the cadet and cadre passwords once; after that only
        someone signed in to Storm HQ can read or book. The passwords themselves never
        reach the script.
   After a change to this file: paste it again, then Deploy > Manage deployments >
   Edit > Version: New version (the URL stays the same).

   Two tabs in the Sheet:
     Bookings  one row per booking. A cancelled booking keeps its row, with the time it
               was cancelled and by whom (cadre or owner), so there is a record.
     Classes   recurring blocks nobody can book over (the AFAS classes). Cadre can edit
               this tab directly in the Sheet: Room (141 or 101), Title, Days (Mon Tue Wed
               Thu Fri Sat Sun), Start and End (24 hour, e.g. 0850), From and To
               (YYYY-MM-DD), Skip (date ranges with no class, e.g. "2027-03-15 to
               2027-03-19", several separated by commas). The tab is filled with
               SEED_CLASSES the first time the script runs.

   Every request is a POST with a JSON body (sent as text/plain, so no CORS preflight):
     {action:"list",   key, owner, from, to}           -> bookings and classes in [from, to]
     {action:"mine",   key, session}                    -> your account's upcoming bookings, and ones you are invited to
     {action:"book",   session, owner, room, date, start, end, purpose, level, guests, dates?, skipTaken?, bump?, reason?}
                         dates: a repeat (up to MAX_REPEAT days, same room and times).
                         All or nothing: if any date is taken the reply lists them
                         (taken:[{date, why}]) and nothing is saved, unless skipTaken,
                         which books the open ones. A repeat shares one Series id.
     {action:"cancel", key, owner, id, all?}            -> the owner, or cadre, cancels;
                         all:true cancels that booking and every later one in its series
     {action:"edit",   session, owner, id, all?, date, start, end, purpose, bump?, reason?}
                         -> the owner, or cadre, changes the time (Captain Russell, 15 Dec
                         2026: adjust a time without cancelling and booking again). One
                         date can move to another day; all:true moves this and every later
                         date of its series to the new times. Same checks and bumps as book,
                         the booking itself never counts as in the way, and the invite is
                         updated in Outlook (same UID, a higher SEQUENCE).
     {action:"setup",  cadet, cadre, old}               -> stores the two fingerprints
   key   = fingerprint of the cadet or cadre password; it decides the role.
   owner = a random secret kept on the booking device; only its fingerprint is stored.

   Repeat (Captain Russell, 9 Dec 2026, for weekly battle rhythm items): the page sends
   the dates. "Repeat for the Spring 2027 semester" uses TERMS below (the same weeks as
   the AFAS classes: first day of class to the last day before finals, no spring break).
   Add next semester to TERMS when its class blocks go on the Classes tab.

   No double booking: book and cancel run inside LockService, and book checks every
   active booking and class in that room before it writes.

   Priority (Captain Russell, 9 Dec 2026). Every booking has a level, picked by the booker:
     cadre   Gray    reserved for cadre (and the classes on the Classes tab). Cadre only.
     high    Purple  WG/CC, WG/CD, WG/IG, WG/COS, WG/GMCA and the A6/DT
     medium  Blue    POC
     low     Green   GMC
     none    White   not AFROTC related
   A booking may bump bookings of a LOWER level that overlap it (never a class, never the
   same level). The page asks first: book replies {bump:[...]} and saves nothing until
   the request comes back with bump:true. A bumped booking is cancelled with "bumped by
   <name>" in Cancelled by, its invite is taken off the calendar, and its host gets an
   email. Only cadre may book or cancel a Gray booking. Since 9 Dec 2026 booking needs a
   signed-in profile (Accounts.gs): you book as yourself, up to your own color.
   Rows from before priorities count as medium.

   Open hours (Captain Russell, 12 Dec 2026, from C/Marschang): the Uniform Room (Armory
   69) and the Flight Simulator Room are not reserved. Whoever runs the room posts when it
   is open for walk-ins, with the same book call (room 69 or sim). Those rows get the level
   "open": no priority, nothing bumps them and they bump nothing, two posts can't overlap
   in one room, and no invites are emailed. Anyone signed in can post; the poster or cadre
   can take them down with cancel.

   Outlook invites: each booking is emailed to the host and every attendee with an
   invite.ics file (ISU has Google Calendar turned off, so no calendar events are made).
   A repeat is one weekly series. Cancelling or bumping emails a cancel.ics. The
   roster key -> email list is NOT in this file: it is a second file in the same Apps
   Script project, Emails.gs, kept private (never in the public repo), that sets
   var EMAILS = { "KingeryAlexL": "name@iastate.edu", ... }. Without it bookings still
   work, just with no invites. The first deploy after this change asks the owner to
   allow Gmail (send email as you) access. */

var TZ = 'America/Chicago';
var ROOMS = { '141': 'AFROTC Classroom', '101': 'Cadet Conference Room', '69': 'Uniform Room', 'sim': 'Flight Simulator Room' };
var HOURS = { '69': true, 'sim': true };          // open hours rooms (see Open hours above)
var LOC = { '141': 'Armory 141', '101': 'Armory 101', '69': 'Armory 69', 'sim': '' };
var OPEN = 6 * 60, CLOSE = 22 * 60, STEP = 30;   // bookable 0600 to 2200 in 30 minute slots
var AHEAD_DAYS = 240;                            // furthest ahead a booking can be made
var NAME_MAX = 60, PURPOSE_MAX = 120, MAX_REPEAT = 60, MAX_GUESTS = 60;
var LEVELS = { none: 0, low: 1, medium: 2, high: 3, cadre: 4, open: 9 };   // open: open hours rooms only
var LEVEL_NAME = { none: 'Non-AFROTC', low: 'Low (GMC)', medium: 'Medium (POC)', high: 'High (command team, A6/DT)', cadre: 'Cadre reserved', open: 'open hours' };
var SITE = 'https://captainrussell.github.io/det250/storm-spaces/';

// Spring 2027 classes in Armory 141 (Captain Russell, 9 Dec 2026, from the DET 250 Class
// Schedule - Spring 2027). Classes run Tue 19 Jan to Fri 7 May 2027 (finals week stays
// open) and skip spring break. PT and LLAB are not in the classroom, and AFAS 1420
// meets in 1160 Sweeney Hall (Captain Russell, 29 Dec 2026).
var SPRING_BREAK = '2027-03-15 to 2027-03-19';
var TERMS = [
  { name: 'Spring 2027', from: '2027-01-19', to: '2027-05-07', skip: [['2027-03-15', '2027-03-19']] }
];
var SEED_CLASSES = [
  ['141', 'AFAS 2520', 'Tue',     '0955', '1045', '2027-01-19', '2027-05-07', SPRING_BREAK],
  ['141', 'AFAS 4420', 'Tue',     '0800', '0915', '2027-01-19', '2027-05-07', SPRING_BREAK],
  ['141', 'AFAS 4420', 'Wed',     '1000', '1115', '2027-01-19', '2027-05-07', SPRING_BREAK],
  ['141', 'AFAS 3420', 'Mon Wed', '1415', '1530', '2027-01-19', '2027-05-07', SPRING_BREAK]
];

var B_HEAD = ['Id', 'Room', 'Date', 'Start', 'End', 'Name', 'Purpose', 'Signed in as', 'Owner', 'Booked at', 'Cancelled at', 'Cancelled by', 'Series', 'Priority', 'Host', 'Attendees', 'Event', 'Original', 'Changed'];
var C_HEAD = ['Room', 'Title', 'Days', 'Start', 'End', 'From', 'To', 'Skip'];
var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function fail_(msg, extra) { var o = { ok: false, error: msg }; for (var k in (extra || {})) o[k] = extra[k]; return out_(o); }
function hex_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
// Plain text only; a leading = + - @ would make the Sheet treat it as a formula.
function text_(t, max) { t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, max); return /^[=+\-@]/.test(t) ? "'" + t : t; }
function clean_(t) { return String(t || '').replace(/^'/, ''); }
function mins_(hhmm) { var s = String(hhmm).replace(/\D/g, ''); if (s.length < 3) return NaN; s = ('000' + s).slice(-4); return Number(s.slice(0, 2)) * 60 + Number(s.slice(2)); }
function hhmm_(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ('0' + (m % 60)).slice(-2); }
function isDate_(d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d)); }
function dow_(d) { var p = d.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay(); }
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function nowMins_() { return mins_(Utilities.formatDate(new Date(), TZ, 'HHmm')); }
function addDays_(d, n) { var p = d.split('-'); var t = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return t.toISOString().slice(0, 10); }

function props_() { return PropertiesService.getScriptProperties(); }
function role_(key) {
  var p = props_(), cadre = p.getProperty('CADRE'), cadet = p.getProperty('CADET');
  if (!key) return '';
  if (cadre && key === cadre) return 'cadre';
  if (cadet && key === cadet) return 'cadet';
  return '';
}

/* The Sheet: the one this script is bound to (Extensions > Apps Script), or, for a
   script made on its own at script.google.com, a Sheet named "Storm Spaces" that the
   script makes in the owner's Drive the first time and remembers (SHEET_ID). */
function ss_() {
  var ss = SpreadsheetApp.getActive();
  if (ss) return ss;
  var p = props_(), id = p.getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  ss = SpreadsheetApp.create('Storm Spaces');
  p.setProperty('SHEET_ID', ss.getId());
  return ss;
}

function sheet_(name, head) {
  var ss = ss_(), sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1000, head.length).setNumberFormat('@');   // keep dates and times as typed text
    sh.appendRow(head); sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, head.length).setFontWeight('bold');
    if (name === 'Classes') SEED_CLASSES.forEach(function (r) { sh.appendRow(r); });
  }
  return sh;
}
function bookingsSheet_() {
  var sh = sheet_('Bookings', B_HEAD);
  if (sh.getRange(1, B_HEAD.length).getValue() !== B_HEAD[B_HEAD.length - 1]) sh.getRange(1, 1, 1, B_HEAD.length).setValues([B_HEAD]).setFontWeight('bold');   // columns added 9 and 15 Dec 2026
  return sh;
}

function bookings_() {
  var sh = bookingsSheet_(), v = sh.getDataRange().getDisplayValues(), list = [];
  for (var i = 1; i < v.length; i++) {
    var r = v[i];
    if (!r[0] || r[10]) continue;   // blank or cancelled
    list.push({ row: i + 1, id: r[0], room: r[1], date: r[2], start: mins_(r[3]), end: mins_(r[4]),
      name: clean_(r[5]), purpose: clean_(r[6]), as: r[7], owner: r[8], at: r[9], series: r[12] || '',
      level: LEVELS[r[13]] != null ? r[13] : 'medium', host: r[14] || '', guests: r[15] ? String(r[15]).split(',') : [], ev: r[16] || '', orig: r[17] || '' });
  }
  return list;
}
function skips_(s) {
  return String(s || '').split(',').map(function (x) {
    var m = x.match(/(\d{4}-\d{2}-\d{2})(?:\s*(?:to|-|–)\s*(\d{4}-\d{2}-\d{2}))?/);
    return m ? [m[1], m[2] || m[1]] : null;
  }).filter(Boolean);
}
function classes_() {
  var v = sheet_('Classes', C_HEAD).getDataRange().getDisplayValues(), list = [];
  for (var i = 1; i < v.length; i++) {
    var r = v[i];
    if (!r[0] || !r[1]) continue;
    var days = String(r[2]).split(/[\s,\/]+/).map(function (d) { return DAYS.indexOf(d.slice(0, 1).toUpperCase() + d.slice(1, 3).toLowerCase()); })
      .filter(function (d) { return d >= 0; });
    var s = mins_(r[3]), e = mins_(r[4]);
    if (!days.length || !(e > s) || !isDate_(r[5]) || !isDate_(r[6])) continue;
    list.push({ room: String(r[0]).replace(/\D/g, ''), title: r[1], days: days, start: s, end: e, from: r[5], to: r[6], skip: skips_(r[7]) });
  }
  return list;
}
function classOn_(c, date) {
  if (date < c.from || date > c.to || c.days.indexOf(dow_(date)) < 0) return false;
  for (var i = 0; i < c.skip.length; i++) if (date >= c.skip[i][0] && date <= c.skip[i][1]) return false;
  return true;
}
function pub_(b, owner, me) {
  return { id: b.id, room: b.room, date: b.date, start: b.start, end: b.end, name: b.name, purpose: b.purpose, series: b.series || '',
    level: b.level || 'medium', host: b.host || '', guests: b.guests || [], mine: mine_b_(b, owner, me), invited: !!me && (b.guests || []).indexOf(me.key) >= 0 };
}
/* Yours = booked by your signed-in account (Captain Russell, 10 Dec 2026: tied to the
   account, not the device). Only an old booking with no host still goes by the device. */
function mine_b_(b, owner, me) {
  return b.host ? (!!me && b.host === me.key) : (!!owner && b.owner === owner);
}

function doGet() { return out_({ ok: true, app: 'Storm Spaces', note: 'Send a POST.' }); }

function doPost(e) {
  var q;
  try { q = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (_) { return fail_('Bad request.'); }
  try {
    if (q.action === 'setup') return setup_(q);
    // Profiles (Accounts.gs): sign in with your name and an emailed code.
    if (q.action === 'status') return status_(q);
    if (q.action === 'pin' || q.action === 'code') return pin_(q);
    if (q.action === 'verify') return verify_(q);
    if (q.action === 'me') return me_(q);
    if (q.action === 'keys') return keys_(q);
    // Attendance (Attendance.gs): PT and LLAB attendance and excusals, signed-in profiles only.
    if (/^att-/.test(q.action || '')) return typeof att_ === 'function' ? att_(q) : fail_('Attendance is not set up yet. Cadre: paste Attendance.gs into the Storm Spaces script.');
    var p = props_();
    if (!p.getProperty('CADET') || !p.getProperty('CADRE')) return fail_('Storm Spaces is not set up yet. Cadre: open it signed in with the cadre password.', { setup: true });
    var me = q.session ? session_(q.session) : null;   // the signed-in profile (Accounts.gs), or null
    var role = me ? me.role : role_(q.key);
    if (!role) return fail_('Sign in to Storm HQ.', { auth: true });
    var owner = q.owner ? hex_('owner|' + q.owner) : '';
    if (q.action === 'list') return list_(q, role, owner, me);
    if (q.action === 'mine') return mine_(owner, me);
    if (q.action === 'book') return book_(q, role, owner, me);
    if (q.action === 'cancel') return cancel_(q, role, owner, me);
    if (q.action === 'edit') return edit_(q, role, owner, me);
    return fail_('Unknown action.');
  } catch (err) {
    return fail_('Something went wrong: ' + (err && err.message || err));
  }
}

function setup_(q) {
  var p = props_(), cadre = p.getProperty('CADRE');
  if (!/^[0-9a-f]{64}$/.test(q.cadet || '') || !/^[0-9a-f]{64}$/.test(q.cadre || '')) return fail_('Bad setup request.');
  // First time, or a cadre who knows the current cadre password (after a password change).
  if (cadre && q.old !== cadre) return fail_('Storm Spaces is already set up.');
  p.setProperties({ CADET: q.cadet, CADRE: q.cadre });
  sheet_('Classes', C_HEAD); bookingsSheet_();
  return out_({ ok: true });
}

function list_(q, role, owner, me) {
  var from = isDate_(q.from) ? q.from : today_(), to = isDate_(q.to) ? q.to : from;
  if (to < from) to = from;
  if (addDays_(from, 42) < to) to = addDays_(from, 42);
  var bookings = bookings_().filter(function (b) { return b.date >= from && b.date <= to; }).map(function (b) { return pub_(b, owner, me); });
  var cls = classes_().filter(function (c) { return c.to >= from && c.from <= to; });
  return out_({ ok: true, role: role, rooms: ROOMS, terms: TERMS, open: OPEN, close: CLOSE, step: STEP, from: from, to: to,
    today: today_(), now: nowMins_(), bookings: bookings, classes: cls, me: me });
}

function mine_(owner, me) {
  var t = today_();
  var list = bookings_().filter(function (b) { return b.date >= t && (mine_b_(b, owner, me) || (me && (b.guests || []).indexOf(me.key) >= 0)); });
  list.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.start - b.start; });
  return out_({ ok: true, bookings: list.map(function (b) { return pub_(b, owner, me); }) });
}

function book_(q, role, owner, me) {
  if (!me) return fail_('Sign in with your name to book (Sign in, top right of Storm HQ).', { profile: true });
  var room = String(q.room || ''), s = Number(q.start), e = Number(q.end);
  var name = text_(me.name, NAME_MAX), purpose = text_(q.purpose, PURPOSE_MAX), reason = text_(q.reason, 200);
  var hours = !!HOURS[room];
  var level = hours ? 'open' : LEVELS[q.level] != null && q.level !== 'open' ? q.level : 'medium', rank = LEVELS[level];
  var host = me.key;   // you always book as yourself
  var guests = hours ? [] : (Array.isArray(q.guests) ? q.guests : []).map(String)
    .filter(function (k, i, a) { return /^[A-Za-z]{2,40}$/.test(k) && k !== host && a.indexOf(k) === i; }).slice(0, MAX_GUESTS);
  if (hours && !purpose) purpose = 'Open hours';
  var dates = (Array.isArray(q.dates) && q.dates.length ? q.dates : [q.date]).map(String)
    .filter(function (d, i, a) { return a.indexOf(d) === i; }).sort();
  if (!ROOMS[room]) return fail_('Pick a room.');
  if (!dates.length || !dates.every(isDate_)) return fail_('Pick a date.');
  if (dates.length > MAX_REPEAT) return fail_('A repeat can hold at most ' + MAX_REPEAT + ' dates.');
  if (!(s >= OPEN && e <= CLOSE && e > s && s % STEP === 0 && e % STEP === 0)) return fail_('Pick a start and end time between 0600 and 2200.');
  if (!purpose) return fail_('Enter what the room is for.');
  if (!owner) return fail_('Bad request.');
  // Your color can be yours or lower (Captain Russell, 9 Dec 2026): Gray cadre, Purple WG/CC, WG/CD, WG/IG, WG/COS, WG/GMCA and A6/DT (Captain Russell, 10 Dec 2026), Blue POC, Green GMC, White anyone.
  if (!hours && rank > LEVELS[me.tier]) return fail_('Your highest color is ' + LEVEL_NAME[me.tier] + '. Pick that or a lower one.');
  var t = today_();
  if (dates[0] < t || (dates[0] === t && s < nowMins_() - STEP)) return fail_('That time has already passed.');
  if (dates[dates.length - 1] > addDays_(t, AHEAD_DAYS)) return fail_('Bookings open ' + AHEAD_DAYS + ' days ahead.');

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return fail_('Storm Spaces is busy. Try again in a moment.');
  try {
    var cls = classes_().filter(function (c) { return c.room === room; });
    var all = bookings_().filter(function (b) { return b.room === room; });
    var taken = [], open = [], bump = [];
    dates.forEach(function (date) {
      var c = cls.filter(function (c) { return classOn_(c, date) && c.start < e && s < c.end; })[0];
      var over = c ? [] : all.filter(function (b) { return b.date === date && b.start < e && s < b.end; });
      var o = over.filter(function (b) { return LEVELS[b.level] >= rank; })[0];
      if (c) taken.push({ date: date, why: c.title + ' ' + hhmm_(c.start) + ' to ' + hhmm_(c.end) });
      else if (o) taken.push({ date: date, why: o.name + ' ' + hhmm_(o.start) + ' to ' + hhmm_(o.end) + ' (' + LEVEL_NAME[o.level] + ')' });
      else { open.push(date); over.forEach(function (b) { bump.push(b); }); }
    });
    if (taken.length && (!q.skipTaken || !open.length)) {
      var first = taken[0];
      var msg = dates.length === 1 ? 'Already taken: ' + first.why + ' in ' + ROOMS[room] + '.'
        : taken.length + ' of the ' + dates.length + ' dates are taken in ' + ROOMS[room] + '.';
      return fail_(msg, { taken: taken });
    }
    if (bump.length && !q.bump) {
      return fail_('This bumps ' + (bump.length === 1 ? 'a lower priority booking' : bump.length + ' lower priority bookings') + '.',
        { bump: bump.map(function (b) { return { date: b.date, why: b.purpose + ', ' + b.name + ' ' + hhmm_(b.start) + ' to ' + hhmm_(b.end), level: b.level }; }) });
    }
    var at = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
    var series = open.length > 1 ? 'S' + Utilities.getUuid().slice(0, 7) : '';
    var sh = bookingsSheet_();
    // Bump first, so the room is clear before the new rows go in.
    bump.forEach(function (b) { sh.getRange(b.row, 11, 1, 2).setValues([[at, 'bumped by ' + clean_(name)]]); });
    var ev = '', note = '';
    if (!hours) try { ev = calAdd_({ room: room, dates: open, start: s, end: e, name: clean_(name), purpose: clean_(purpose), level: level, host: host, guests: guests }); }
    catch (err) { note = 'Booked, but the calendar invite didn\'t send: ' + (err && err.message || err); }
    var rows = open.map(function (date) {
      return [Utilities.getUuid().slice(0, 8), room, date, hhmm_(s), hhmm_(e), name, purpose, role, owner, at, '', '', series, level, host, guests.join(','), ev];
    });
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setNumberFormat('@').setValues(rows);
    SpreadsheetApp.flush();
    try { calDrop_(bump); } catch (_) {}
    bump.forEach(function (b) { try { bumpMail_(b, clean_(name), level, clean_(purpose), clean_(reason)); } catch (_) {} });
    return out_({ ok: true, booked: open.length, skipped: taken, series: series, bumped: bump.length, note: note,
      invited: ev ? emails_([host].concat(guests)).length : 0,
      booking: { id: rows[0][0], room: room, date: open[0], start: s, end: e, name: clean_(name), purpose: clean_(purpose), series: series,
        level: level, host: host, guests: guests, mine: true } });
  } finally { lock.releaseLock(); }
}

function cancel_(q, role, owner, me) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return fail_('Storm Spaces is busy. Try again in a moment.');
  try {
    var b = bookings_().filter(function (x) { return x.id === String(q.id || ''); })[0];
    if (!b) return fail_('That booking is already gone.', { gone: true });
    var by = mine_b_(b, owner, me) ? (b.host ? 'host' : 'owner') : role === 'cadre' ? 'cadre' : '';
    if (!by) return fail_('Only the person who booked it, or cadre, can cancel it.');
    if (b.level === 'cadre' && role !== 'cadre') return fail_('Only cadre signed in with the cadre password can change Gray (cadre) time.');
    var sh = bookingsSheet_(), when = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
    var list = [b];
    if (q.all && b.series) list = bookings_().filter(function (x) { return x.series === b.series && x.date >= b.date; });
    list.forEach(function (x) { sh.getRange(x.row, 11, 1, 2).setValues([[when, by]]); });
    SpreadsheetApp.flush();
    try { calDrop_(list); } catch (_) {}
    return out_({ ok: true, cancelled: list.length });
  } finally { lock.releaseLock(); }
}

/* Change the time of a booking (Captain Russell, 15 Dec 2026). The same people who can
   cancel it can change it. The room, priority and attendees stay; the date (one date
   only), start, end and what it's for can change. */
function edit_(q, role, owner, me) {
  var s = Number(q.start), e = Number(q.end), t = today_();
  if (!(s >= OPEN && e <= CLOSE && e > s && s % STEP === 0 && e % STEP === 0)) return fail_('Pick a start and end time between 0600 and 2200.');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return fail_('Storm Spaces is busy. Try again in a moment.');
  try {
    var all = bookings_(), b = all.filter(function (x) { return x.id === String(q.id || ''); })[0];
    if (!b) return fail_('That booking is gone. It may have been cancelled or bumped.', { gone: true });
    var by = mine_b_(b, owner, me) ? (me ? me.name : 'owner') : role === 'cadre' ? (me ? me.name : 'cadre') : '';
    if (!by) return fail_('Only the person who booked it, or cadre, can change it.');
    if (b.level === 'cadre' && role !== 'cadre') return fail_('Only cadre can change Gray (cadre) time.');
    if (b.date < t) return fail_('That booking has already passed.');
    var hours = !!HOURS[b.room], rank = LEVELS[b.level];
    var purpose = text_(q.purpose, PURPOSE_MAX) || (hours ? 'Open hours' : b.purpose), reason = text_(q.reason, 200);
    var list = q.all && b.series ? all.filter(function (x) { return x.series === b.series && x.date >= b.date; }) : [b];
    var ids = list.map(function (x) { return x.id; });
    var moveTo = list.length === 1 && isDate_(q.date) ? String(q.date) : '';
    var plan = list.map(function (x) { return { x: x, date: moveTo || x.date }; });
    if (plan.some(function (p) { return p.date < t || (p.date === t && s < nowMins_() - STEP); })) return fail_('That time has already passed.');
    if (plan.some(function (p) { return p.date > addDays_(t, AHEAD_DAYS); })) return fail_('Bookings open ' + AHEAD_DAYS + ' days ahead.');
    var cls = classes_().filter(function (c) { return c.room === b.room; });
    var taken = [], bump = [];
    plan.forEach(function (p) {
      var c = cls.filter(function (c) { return classOn_(c, p.date) && c.start < e && s < c.end; })[0];
      var over = c ? [] : all.filter(function (o) { return o.room === b.room && o.date === p.date && ids.indexOf(o.id) < 0 && o.start < e && s < o.end; });
      var o = over.filter(function (o) { return LEVELS[o.level] >= rank; })[0];
      if (c) taken.push({ date: p.date, why: c.title + ' ' + hhmm_(c.start) + ' to ' + hhmm_(c.end) });
      else if (o) taken.push({ date: p.date, why: o.name + ' ' + hhmm_(o.start) + ' to ' + hhmm_(o.end) + ' (' + LEVEL_NAME[o.level] + ')' });
      else over.forEach(function (o) { bump.push(o); });
    });
    if (taken.length) return fail_(plan.length === 1 ? 'Already taken: ' + taken[0].why + ' in ' + ROOMS[b.room] + '.'
      : taken.length + ' of the ' + plan.length + ' dates are taken at that time in ' + ROOMS[b.room] + '. Nothing changed.', { taken: taken });
    if (bump.length && !q.bump) {
      return fail_('This bumps ' + (bump.length === 1 ? 'a lower priority booking' : bump.length + ' lower priority bookings') + '.',
        { bump: bump.map(function (o) { return { date: o.date, why: o.purpose + ', ' + o.name + ' ' + hhmm_(o.start) + ' to ' + hhmm_(o.end), level: o.level }; }) });
    }
    var at = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), sh = bookingsSheet_();
    bump.forEach(function (o) { sh.getRange(o.row, 11, 1, 2).setValues([[at, 'bumped by ' + clean_(by)]]); });
    plan.forEach(function (p) {
      var x = p.x, orig = x.orig || (x.date + ' ' + hhmm_(x.start));
      sh.getRange(x.row, 3, 1, 3).setNumberFormat('@').setValues([[p.date, hhmm_(s), hhmm_(e)]]);
      sh.getRange(x.row, 7).setNumberFormat('@').setValue(purpose);
      sh.getRange(x.row, 18, 1, 2).setNumberFormat('@').setValues([[orig, at + ' by ' + clean_(by)]]);
      x.orig = orig; x.date = p.date; x.start = s; x.end = e; x.purpose = clean_(purpose);
    });
    SpreadsheetApp.flush();
    var note = '', sent = 0;
    if (!hours) try { sent = calMove_(list); } catch (err) { note = 'Changed, but the updated invite didn\'t send: ' + (err && err.message || err); }
    try { calDrop_(bump); } catch (_) {}
    bump.forEach(function (o) { try { bumpMail_(o, clean_(by), b.level, clean_(purpose), clean_(reason)); } catch (_) {} });
    return out_({ ok: true, changed: list.length, bumped: bump.length, note: note, invited: sent, booking: pub_(list[0], owner, me) });
  } finally { lock.releaseLock(); }
}

/* ---------- Outlook invites (emailed calendar files) ----------
   ISU turns Google Calendar off for university accounts, so the script makes no calendar
   events. Each booking is emailed to the host and attendees with an invite.ics file
   (METHOD:REQUEST); Outlook shows it as a meeting to add. A repeat is one weekly series
   (RRULE, skipped weeks as EXDATE). Cancelling or bumping sends a METHOD:CANCEL file with
   the same UID (kept in the Event column), so Outlook takes those dates off. */
function emails_(keys) {
  var map = typeof EMAILS === 'object' && EMAILS ? EMAILS : {};
  return keys.map(function (k) { return map[k]; }).filter(function (m, i, a) { return m && a.indexOf(m) === i; });
}
function when_(date, m) { return Utilities.parseDate(date + ' ' + hhmm_(m), TZ, 'yyyy-MM-dd HHmm'); }
function icsT_(date, m) { return date.replace(/-/g, '') + 'T' + hhmm_(m) + '00'; }
function icsEsc_(t) { return String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
var ICS_TZ = ['BEGIN:VTIMEZONE', 'TZID:America/Chicago',
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:-0600', 'TZOFFSETTO:-0500', 'TZNAME:CDT', 'DTSTART:19700308T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0600', 'TZNAME:CST', 'DTSTART:19701101T020000', 'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', 'END:STANDARD',
  'END:VTIMEZONE'];
function ics_(method, events, to) {
  var me = Session.getEffectiveUser().getEmail(), stamp = Utilities.formatDate(new Date(), 'UTC', "yyyyMMdd'T'HHmmss'Z'");
  var L = ['BEGIN:VCALENDAR', 'PRODID:-//Storm HQ//Storm Spaces//EN', 'VERSION:2.0', 'CALSCALE:GREGORIAN', 'METHOD:' + method].concat(ICS_TZ);
  events.forEach(function (v) {
    L.push('BEGIN:VEVENT', 'UID:' + v.uid, 'DTSTAMP:' + stamp, 'SEQUENCE:' + (v.seq != null ? v.seq : method === 'CANCEL' ? 1 : 0));
    if (v.rid) L.push('RECURRENCE-ID;TZID=America/Chicago:' + v.rid);
    L.push('DTSTART;TZID=America/Chicago:' + v.start, 'DTEND;TZID=America/Chicago:' + v.end);
    if (v.rrule) L.push('RRULE:' + v.rrule);
    (v.exdates || []).forEach(function (x) { L.push('EXDATE;TZID=America/Chicago:' + x); });
    L.push('SUMMARY:' + icsEsc_(v.title), 'LOCATION:' + icsEsc_(v.location));
    if (v.description) L.push('DESCRIPTION:' + icsEsc_(v.description));
    L.push('ORGANIZER;CN=Storm Spaces:mailto:' + me);
    to.forEach(function (m) { L.push('ATTENDEE;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=FALSE:mailto:' + m); });
    L.push('STATUS:' + (method === 'CANCEL' ? 'CANCELLED' : 'CONFIRMED'), 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return Utilities.newBlob(L.join('\r\n') + '\r\n', 'text/calendar; charset=UTF-8; method=' + method, method === 'CANCEL' ? 'cancel.ics' : 'invite.ics');
}
function where_(room) { return ROOMS[room] + (LOC[room] ? ', ' + LOC[room] : '') + ', Iowa State University'; }
/* Emails the invite to the host and attendees. Returns the UID kept in the Event column,
   or '' when nobody has an email. */
function calAdd_(o) {
  var to = emails_([o.host].concat(o.guests));
  if (!to.length) return '';
  var uid = Utilities.getUuid() + '@storm-spaces', title = o.purpose + ' (' + ROOMS[o.room] + ')';
  var first = o.dates[0], last = o.dates[o.dates.length - 1];
  var v = { uid: uid, title: title, location: where_(o.room), start: icsT_(first, o.start), end: icsT_(first, o.end),
    description: o.purpose + '\nBooked by ' + o.name + ' in Storm Spaces (' + LEVEL_NAME[o.level] + ' priority).\n' +
      'A higher priority booking can bump this one; you will get an email if it does.\nTo cancel this reservation, visit ' + SITE };
  // A repeat may fall on several weekdays (e.g. Mon and Thu): one weekly series with BYDAY,
  // and every day of the pattern that isn't booked (break weeks, taken dates) as an EXDATE.
  var DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], wd = [];
  o.dates.forEach(function (d) { var w = dow_(d); if (wd.indexOf(w) < 0) wd.push(w); });
  wd.sort();
  var every = wd.length > 1 ? 'every ' + wd.map(function (w) { return NAMES[w]; }).join(' and ') : 'every week';
  var whenTxt = o.dates.length === 1 ? first : every + ' from ' + first + ' to ' + last + ' (' + o.dates.length + ' dates)';
  if (o.dates.length > 1) {
    v.rrule = 'FREQ=WEEKLY;BYDAY=' + wd.map(function (w) { return DAYS[w]; }).join(',') + ';UNTIL=' + Utilities.formatDate(when_(last, o.end), 'UTC', "yyyyMMdd'T'HHmmss'Z'");
    v.exdates = [];
    for (var d = first; d <= last; d = addDays_(d, 1)) if (wd.indexOf(dow_(d)) >= 0 && o.dates.indexOf(d) < 0) v.exdates.push(icsT_(d, o.start));   // skipped days
  }
  MailApp.sendEmail({ to: to.join(','), subject: 'Storm Spaces: ' + title + ', ' + whenTxt + ', ' + hhmm_(o.start) + ' to ' + hhmm_(o.end),
    body: o.name + ' booked the ' + ROOMS[o.room] + ' (Armory ' + o.room + ') for "' + o.purpose + '", ' + whenTxt + ', ' +
      hhmm_(o.start) + ' to ' + hhmm_(o.end) + '.\n\nRespond to this event in Outlook.\nTo cancel this reservation, visit ' + SITE +
      '\n\nStorm Spaces, Storm HQ, AFROTC Detachment 250',
    attachments: [ics_('REQUEST', [v], to)] });
  return uid;
}
/* Takes cancelled or bumped dates off the guests' calendars: one email per invite. */
function calDrop_(list) {
  var by = {};
  list.forEach(function (b) { if (b.ev && b.ev.indexOf('@storm-spaces') > 0) (by[b.ev] = by[b.ev] || []).push(b); });
  Object.keys(by).forEach(function (uid) {
    var rows = by[uid], b = rows[0], to = emails_([b.host].concat(b.guests));
    if (!to.length) return;
    var title = b.purpose + ' (' + ROOMS[b.room] + ')';
    var ev = rows.map(function (x) {
      return { uid: uid, rid: x.series ? rid_(x) : '', seq: seq_(), title: title, location: where_(x.room), start: icsT_(x.date, x.start), end: icsT_(x.date, x.end) };
    });
    var dates = rows.map(function (x) { return x.date; }).join(', ');
    MailApp.sendEmail({ to: to.join(','), subject: 'Storm Spaces cancelled: ' + title + ', ' + dates,
      body: '"' + b.purpose + '" in the ' + ROOMS[b.room] + ' is cancelled on ' + dates + ', ' + hhmm_(b.start) + ' to ' + hhmm_(b.end) +
        '.\n\nOpen the attached cancel.ics to take it off your Outlook calendar.\n\n' + SITE + '\n\nStorm Spaces, Storm HQ, AFROTC Detachment 250',
      attachments: [ics_('CANCEL', ev, to)] });
  });
}
/* Outlook keeps the newest SEQUENCE of an event, so every update or cancel sends a
   bigger number than the last (seconds since 15 Dec 2026). */
function seq_() { return Math.max(2, Math.floor((Date.now() - Date.UTC(2026, 11, 15)) / 1000)); }
/* The date and time a series date first had (Original column, written the first time it
   changes), which is how Outlook names that one date of the series (RECURRENCE-ID). */
function rid_(x) { var m = String(x.orig || '').match(/^(\d{4}-\d{2}-\d{2}) (\d{4})$/); return m ? icsT_(m[1], mins_(m[2])) : icsT_(x.date, x.start); }
/* Sends the changed times to the host and attendees: the whole event for a single
   booking, or one changed date per series date. */
function calMove_(list) {
  var b = list[0];
  if (!b.ev || b.ev.indexOf('@storm-spaces') < 0) return 0;
  var to = emails_([b.host].concat(b.guests));
  if (!to.length) return 0;
  var title = b.purpose + ' (' + ROOMS[b.room] + ')', seq = seq_();
  var ev = list.map(function (x) {
    return { uid: b.ev, rid: x.series ? rid_(x) : '', seq: seq, title: title, location: where_(x.room), start: icsT_(x.date, x.start), end: icsT_(x.date, x.end),
      description: x.purpose + '\nBooked by ' + x.name + ' in Storm Spaces (' + LEVEL_NAME[x.level] + ' priority). Time changed.\nTo cancel this reservation, visit ' + SITE };
  });
  var whenTxt = list.length === 1 ? b.date : list.length + ' dates from ' + b.date;
  MailApp.sendEmail({ to: to.join(','), subject: 'Storm Spaces time changed: ' + title + ', ' + whenTxt + ', ' + hhmm_(b.start) + ' to ' + hhmm_(b.end),
    body: '"' + b.purpose + '" in the ' + ROOMS[b.room] + ' now runs ' + hhmm_(b.start) + ' to ' + hhmm_(b.end) + ' on ' +
      list.map(function (x) { return x.date; }).join(', ') + '.\n\nOpen the attached invite.ics to update your Outlook calendar.\n\n' + SITE +
      '\n\nStorm Spaces, Storm HQ, AFROTC Detachment 250',
    attachments: [ics_('REQUEST', ev, to)] });
  return to.length;
}
/* Tells the bumped host who bumped them, for what, and their reason if they gave one
   (Captain Russell, 10 Dec 2026, from C/Marschang). */
function bumpMail_(b, by, level, forWhat, reason) {
  var to = emails_([b.host]);
  if (!to.length) return;
  MailApp.sendEmail(to[0], 'Storm Spaces: your booking on ' + b.date + ' was bumped',
    'Your booking "' + b.purpose + '" in the ' + ROOMS[b.room] + ' on ' + b.date + ', ' + hhmm_(b.start) + ' to ' + hhmm_(b.end) +
    ', was bumped by ' + by + ' for "' + forWhat + '" (' + LEVEL_NAME[level] + ' priority).' +
    (reason ? '\n\nTheir reason: ' + reason : '') + '\n\nPick another time: ' + SITE +
    '\n\nStorm Spaces, Storm HQ, AFROTC Detachment 250');
}
