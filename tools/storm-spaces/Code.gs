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
     {action:"mine",   key, owner}                      -> this device's upcoming bookings
     {action:"book",   key, owner, room, date, start, end, name, purpose, dates?, skipTaken?}
                         dates: a repeat (up to MAX_REPEAT days, same room and times).
                         All or nothing: if any date is taken the reply lists them
                         (taken:[{date, why}]) and nothing is saved, unless skipTaken,
                         which books the open ones. A repeat shares one Series id.
     {action:"cancel", key, owner, id, all?}            -> the owner, or cadre, cancels;
                         all:true cancels that booking and every later one in its series
     {action:"setup",  cadet, cadre, old}               -> stores the two fingerprints
   key   = fingerprint of the cadet or cadre password; it decides the role.
   owner = a random secret kept on the booking device; only its fingerprint is stored.

   Repeat (Captain Russell, 9 Dec 2026, for weekly battle rhythm items): the page sends
   the dates. "Repeat for the Spring 2027 semester" uses TERMS below (the same weeks as
   the AFAS classes: first day of class to the last day before finals, no spring break).
   Add next semester to TERMS when its class blocks go on the Classes tab.

   No double booking: book and cancel run inside LockService, and book checks every
   active booking and class in that room before it writes. */

var TZ = 'America/Chicago';
var ROOMS = { '141': 'AFROTC Classroom', '101': 'Cadet Conference Room' };
var OPEN = 6 * 60, CLOSE = 22 * 60, STEP = 30;   // bookable 0600 to 2200 in 30 minute slots
var AHEAD_DAYS = 240;                            // furthest ahead a booking can be made
var NAME_MAX = 60, PURPOSE_MAX = 120, MAX_REPEAT = 60;

// Spring 2027 classes in Armory 141 (Captain Russell, 9 Dec 2026, from the DET 250 Class
// Schedule - Spring 2027). Classes run Tue 19 Jan to Fri 7 May 2027 (finals week stays
// open) and skip spring break. PT and LLAB are not in the classroom. AFAS 1420 section 2
// (Wed) is not needed.
var SPRING_BREAK = '2027-03-15 to 2027-03-19';
var TERMS = [
  { name: 'Spring 2027', from: '2027-01-19', to: '2027-05-07', skip: [['2027-03-15', '2027-03-19']] }
];
var SEED_CLASSES = [
  ['141', 'AFAS 1420', 'Tue',     '0850', '0940', '2027-01-19', '2027-05-07', SPRING_BREAK],
  ['141', 'AFAS 2520', 'Tue',     '0955', '1045', '2027-01-19', '2027-05-07', SPRING_BREAK],
  ['141', 'AFAS 4420', 'Tue Thu', '1100', '1215', '2027-01-19', '2027-05-07', SPRING_BREAK],
  ['141', 'AFAS 3420', 'Mon Wed', '1415', '1530', '2027-01-19', '2027-05-07', SPRING_BREAK]
];

var B_HEAD = ['Id', 'Room', 'Date', 'Start', 'End', 'Name', 'Purpose', 'Signed in as', 'Owner', 'Booked at', 'Cancelled at', 'Cancelled by', 'Series'];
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
function book_() {
  var ss = SpreadsheetApp.getActive();
  if (ss) return ss;
  var p = props_(), id = p.getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  ss = SpreadsheetApp.create('Storm Spaces');
  p.setProperty('SHEET_ID', ss.getId());
  return ss;
}

function sheet_(name, head) {
  var ss = book_(), sh = ss.getSheetByName(name);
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
  if (sh.getRange(1, 13).getValue() !== 'Series') sh.getRange(1, 13).setValue('Series').setFontWeight('bold');   // added 9 Dec 2026
  return sh;
}

function bookings_() {
  var sh = bookingsSheet_(), v = sh.getDataRange().getDisplayValues(), list = [];
  for (var i = 1; i < v.length; i++) {
    var r = v[i];
    if (!r[0] || r[10]) continue;   // blank or cancelled
    list.push({ row: i + 1, id: r[0], room: r[1], date: r[2], start: mins_(r[3]), end: mins_(r[4]),
      name: clean_(r[5]), purpose: clean_(r[6]), as: r[7], owner: r[8], at: r[9], series: r[12] || '' });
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
function pub_(b, owner) {
  return { id: b.id, room: b.room, date: b.date, start: b.start, end: b.end, name: b.name, purpose: b.purpose, series: b.series || '', mine: !!owner && b.owner === owner };
}

function doGet() { return out_({ ok: true, app: 'Storm Spaces', note: 'Send a POST.' }); }

function doPost(e) {
  var q;
  try { q = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (_) { return fail_('Bad request.'); }
  try {
    if (q.action === 'setup') return setup_(q);
    var p = props_();
    if (!p.getProperty('CADET') || !p.getProperty('CADRE')) return fail_('Storm Spaces is not set up yet. Cadre: open it signed in with the cadre password.', { setup: true });
    var role = role_(q.key);
    if (!role) return fail_('Sign in to Storm HQ with the cadet or cadre password.', { auth: true });
    var owner = q.owner ? hex_('owner|' + q.owner) : '';
    if (q.action === 'list') return list_(q, role, owner);
    if (q.action === 'mine') return mine_(owner);
    if (q.action === 'book') return book_(q, role, owner);
    if (q.action === 'cancel') return cancel_(q, role, owner);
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

function list_(q, role, owner) {
  var from = isDate_(q.from) ? q.from : today_(), to = isDate_(q.to) ? q.to : from;
  if (to < from) to = from;
  if (addDays_(from, 42) < to) to = addDays_(from, 42);
  var bookings = bookings_().filter(function (b) { return b.date >= from && b.date <= to; }).map(function (b) { return pub_(b, owner); });
  var cls = classes_().filter(function (c) { return c.to >= from && c.from <= to; });
  return out_({ ok: true, role: role, rooms: ROOMS, terms: TERMS, open: OPEN, close: CLOSE, step: STEP, from: from, to: to,
    today: today_(), now: nowMins_(), bookings: bookings, classes: cls });
}

function mine_(owner) {
  var t = today_();
  var list = owner ? bookings_().filter(function (b) { return b.owner === owner && b.date >= t; }) : [];
  list.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.start - b.start; });
  return out_({ ok: true, bookings: list.map(function (b) { return pub_(b, owner); }) });
}

function book_(q, role, owner) {
  var room = String(q.room || ''), s = Number(q.start), e = Number(q.end);
  var name = text_(q.name, NAME_MAX), purpose = text_(q.purpose, PURPOSE_MAX);
  var dates = (Array.isArray(q.dates) && q.dates.length ? q.dates : [q.date]).map(String)
    .filter(function (d, i, a) { return a.indexOf(d) === i; }).sort();
  if (!ROOMS[room]) return fail_('Pick a room.');
  if (!dates.length || !dates.every(isDate_)) return fail_('Pick a date.');
  if (dates.length > MAX_REPEAT) return fail_('A repeat can hold at most ' + MAX_REPEAT + ' dates.');
  if (!(s >= OPEN && e <= CLOSE && e > s && s % STEP === 0 && e % STEP === 0)) return fail_('Pick a start and end time between 0600 and 2200.');
  if (!name) return fail_('Enter your name.');
  if (!purpose) return fail_('Enter what the room is for.');
  if (!owner) return fail_('Bad request.');
  var t = today_();
  if (dates[0] < t || (dates[0] === t && s < nowMins_() - STEP)) return fail_('That time has already passed.');
  if (dates[dates.length - 1] > addDays_(t, AHEAD_DAYS)) return fail_('Bookings open ' + AHEAD_DAYS + ' days ahead.');

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return fail_('Storm Spaces is busy. Try again in a moment.');
  try {
    var cls = classes_().filter(function (c) { return c.room === room; });
    var all = bookings_().filter(function (b) { return b.room === room; });
    var taken = [], open = [];
    dates.forEach(function (date) {
      var c = cls.filter(function (c) { return classOn_(c, date) && c.start < e && s < c.end; })[0];
      var o = c ? null : all.filter(function (b) { return b.date === date && b.start < e && s < b.end; })[0];
      if (c) taken.push({ date: date, why: c.title + ' ' + hhmm_(c.start) + ' to ' + hhmm_(c.end) });
      else if (o) taken.push({ date: date, why: o.name + ' ' + hhmm_(o.start) + ' to ' + hhmm_(o.end) });
      else open.push(date);
    });
    if (taken.length && (!q.skipTaken || !open.length)) {
      var first = taken[0];
      var msg = dates.length === 1 ? 'Already taken: ' + first.why + ' in Room ' + room + '.'
        : taken.length + ' of the ' + dates.length + ' dates are taken in Room ' + room + '.';
      return fail_(msg, { taken: taken });
    }
    var at = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
    var series = open.length > 1 ? 'S' + Utilities.getUuid().slice(0, 7) : '';
    var rows = open.map(function (date) {
      return [Utilities.getUuid().slice(0, 8), room, date, hhmm_(s), hhmm_(e), name, purpose, role, owner, at, '', '', series];
    });
    var sh = bookingsSheet_();
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setNumberFormat('@').setValues(rows);
    SpreadsheetApp.flush();
    return out_({ ok: true, booked: open.length, skipped: taken, series: series,
      booking: { id: rows[0][0], room: room, date: open[0], start: s, end: e, name: clean_(name), purpose: clean_(purpose), series: series, mine: true } });
  } finally { lock.releaseLock(); }
}

function cancel_(q, role, owner) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return fail_('Storm Spaces is busy. Try again in a moment.');
  try {
    var b = bookings_().filter(function (x) { return x.id === String(q.id || ''); })[0];
    if (!b) return fail_('That booking is already gone.', { gone: true });
    var by = owner && b.owner === owner ? 'owner' : role === 'cadre' ? 'cadre' : '';
    if (!by) return fail_('Only the person who booked it, or cadre, can cancel it.');
    var sh = bookingsSheet_(), when = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
    var list = [b];
    if (q.all && b.series) list = bookings_().filter(function (x) { return x.series === b.series && x.date >= b.date; });
    list.forEach(function (x) { sh.getRange(x.row, 11, 1, 2).setValues([[when, by]]); });
    SpreadsheetApp.flush();
    return out_({ ok: true, cancelled: list.length });
  } finally { lock.releaseLock(); }
}
