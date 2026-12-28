/* Storm HQ (Det 250): Attendance back end (Captain Russell, 10 Dec 2026).

   Paste this file into the SAME Apps Script project as Code.gs, Accounts.gs and Emails.gs
   (+ next to Files > Script > name it Attendance), Save, run authorize() once, then
   Deploy > Manage deployments > Edit > Version: New version. The /exec URL stays the same,
   so the Attendance page needs no new address. This file holds no password and no secret.

   The records live in their own Google Sheet, "Storm HQ Attendance", which the script makes
   in the owner's Drive the first time anyone opens the page (its id is kept in the Script
   Property ATT_SHEET_ID). Share that Sheet with other cadre to read or export it there.
   Three tabs:
     Events    one row per PT or LLAB: Id (date-kind), Date, Kind (PT or LLAB), Title,
               Cancelled (any text = no event that day), For (blank = everyone; BCL = Echo and
               Foxtrot, their squadron and flight staff included; BC = Alpha and Bravo). An event
               counts only for the cadets it is for. Seeded once with Spring 2027 (PT Mon
               and Wed, LLAB Tue and Thu, SEED below). Cadre can cancel, restore or add events
               on the page, or edit this tab directly.
     Marks     one row per cadet per event: Event, Date, Kind, Cadet (roster key), Name,
               Status (P Present, E Excused, U Unexcused), Marked by, Marked at, Excusal, Why (for U:
               Late, Absent, Sent home, or Other with a short note; Captain Russell, 11 Dec 2026), Marker
               (the roster key of whoever made the mark, shown on the page as "by <rank> <name>").
     Excusals  one row per request: Id, Cadet, Name, Events (event ids), Reason, Asked by,
               Asked at, Status (Pending, Approved, Denied, Withdrawn, Deleted), Decided by, Decided at,
               Note. An approved excusal writes E for each of its events.

   Who can do what (from data/roster.js on the live site, read again every 10 minutes):
     cadre (class Cadre)    every flight and the cadets with no flight; mark P, E or U;
                            approve or deny excusals; cancel, restore or add events.
     WG/CC, WG/CD           mark any flight (P or U) and ask for an excusal for any cadet.
     SQ/CC                  marks the flights of their squadron.
     FLT/CC, FLT/FTO        mark their own flight. Only cadre and these seats mark
                            (Captain Russell, 11 Dec 2026; for a few hours before, every POC marked).
     POC, WG/GMCA           every POC cadet (AS 300, AS 400, a Graybeard who holds a cadet seat) and
                            the GMC Advisor see every flight, read only.
     nobody                 marks themselves; every mark keeps who made it and when.
     every cadet            their own record, and asking for their own excusals.
   Any excusal needs cadre approval (Captain Russell, 10 Dec 2026), so only cadre ever write E,
   and a cadet's E from an approved excusal can't be marked over by flight staff.
   Cadre Flight Mentors (mentors in the roster) have no attendance requirement.

   Actions (POST, text/plain JSON, every one with the profile session from Accounts.gs):
     att-load     -> {events, marks, excusals, me:{key, cadre, flights (seen), mark (marked), wing}}
     att-mark     {event, marks:{<cadet key>: 'P'|'E'|'U'|'U:<why>'|''}}   why: Late, Absent, Sent home, Other or 'Other: <note>'
     att-excuse   {who, events:[ids], reason}
     att-decide   {id, status:'Approved'|'Denied', note}      cadre only
     att-withdraw {id}                                         the cadet or whoever asked
     att-delete   {id}                                         a Denied or Withdrawn request: cadre, the cadet or whoever asked;
                                                               the row stays in the Sheet as Deleted and no longer shows
     att-event    {date, kind, cancel:true|false, only:''|'BCL'|'BC'}   cadre only: add, cancel or restore; only = who it is for (left as is when not sent) */

var ATT_HEAD_E = ['Id', 'Date', 'Kind', 'Title', 'Cancelled', 'For'];
var ATT_HEAD_M = ['Event', 'Date', 'Kind', 'Cadet', 'Name', 'Status', 'Marked by', 'Marked at', 'Excusal', 'Why', 'Marker'];
var ATT_WHY = /^(Late|Absent|Sent home|Other(: .{1,60})?)$/;
var ATT_HEAD_X = ['Id', 'Cadet', 'Name', 'Events', 'Reason', 'Asked by', 'Asked at', 'Status', 'Decided by', 'Decided at', 'Note'];
var ATT_KINDS = { PT: 'PT', LLAB: 'LLAB' };
/* Spring 2027 (Captain Russell, 10 Dec 2026): PT Mon and Wed, LLAB Tue and Thu, from the first
   week of classes to the last week before finals, with spring break off. The first LLAB is the
   Thu 21 Jan CC Call Head Start. Cadre change single days on the page. */
// Spring 2027 SPMT mirrors the AFAS class schedule: Tue 19 Jan to Fri 7 May 2027, spring break off; no LLAB on Tue 19 Jan and no PT on Wed 20 Jan,
// so SPMT starts with LLAB on Thu 21 Jan (Captain Russell, 11 Dec 2026), except the BCL inprocessing LLAB on Tue 19 Jan.
// plan: single days that differ, from the A5/DT's projected LLAB schedule (Captain Russell, 28 Dec 2026), [date, kind, title, for, cancelled].
// BCL days are for BCL cadets and their squadron and flight staff only. A newer seed adds or updates these rows in an existing Sheet, once;
// after that cadre change them on the page. drop: events a newer seed takes out, with the seed version that dropped each one.
var ATT_SEED = { v: 4, drop: { '2027-01-20-PT': 3 }, plan: [
  ['2027-01-19', 'LLAB', 'Inprocessing (BCL LLAB)', 'BCL', ''],
  ['2027-02-18', 'LLAB', 'Communication Skills GLP', 'BCL', ''],
  ['2027-04-08', 'LLAB', 'LLAB', '', 'Cancelled'],
  ['2027-04-10', 'LLAB', 'LRCs and TCCC', 'BCL', ''],
  ['2027-04-15', 'LLAB', 'FDE III', 'BCL', ''],
  ['2027-05-06', 'LLAB', 'Bag Drag', 'BCL', '']],
  from: '2027-01-21', to: '2027-05-07', skip: [['2027-03-15', '2027-03-19']], days: { 1: 'PT', 2: 'LLAB', 3: 'PT', 4: 'LLAB' } };
var ATT_WING = ['wgcc', 'wgcd'];   // mark every flight
var ATT_VIEW = ['gmca'];           // see every flight, read only (with every POC cadet)

function attSs_() {
  var p = props_(), id = p.getProperty('ATT_SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  var ss = SpreadsheetApp.create('Storm HQ Attendance');
  p.setProperty('ATT_SHEET_ID', ss.getId());
  return ss;
}
function attSheet_(name, head) {
  var ss = attSs_(), sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 2000, head.length).setNumberFormat('@');
    sh.appendRow(head); sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, head.length).setFontWeight('bold');
    if (name === 'Events') { attSeedRows_(sh, {}); props_().setProperty('ATT_SEED_V', String(ATT_SEED.v)); }
    var first = ss.getSheetByName('Sheet1');
    if (first && ss.getSheets().length > 1 && first.getLastRow() === 0) ss.deleteSheet(first);
  }
  var lc = sh.getLastColumn();
  if (lc && lc < head.length) {   // a Sheet made before a column was added (Why on Marks)
    sh.getRange(1, lc + 1, 2000, head.length - lc).setNumberFormat('@');
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
  }
  var was = name === 'Events' ? +(props_().getProperty('ATT_SEED_V') || 1) : ATT_SEED.v;
  if (was < ATT_SEED.v) {
    // A newer seed (the dates changed): add only the events the Sheet doesn't have yet, once.
    var have = {}, v = sh.getDataRange().getDisplayValues();
    for (var i = v.length - 1; i >= 1; i--) {
      if (ATT_SEED.drop[v[i][0]] > was) sh.deleteRow(i + 1);
      else {
        have[v[i][0]] = true;
        ATT_SEED.plan.forEach(function (x) { if (x[0] + '-' + x[1] === v[i][0]) sh.getRange(i + 1, 4, 1, 3).setValues([[x[2], x[4], x[3]]]); });
      }
    }
    Object.keys(ATT_SEED.drop).forEach(function (id) { have[id] = true; });
    attSeedRows_(sh, have);
    props_().setProperty('ATT_SEED_V', String(ATT_SEED.v));
  }
  return sh;
}
function attSeedRows_(sh, have) {
  var rows = [], d = ATT_SEED.from;
  ATT_SEED.plan.forEach(function (x) { var id = x[0] + '-' + x[1]; if (!have[id]) { rows.push([id, x[0], x[1], x[2], x[4], x[3]]); have[id] = true; } });
  while (d <= ATT_SEED.to) {
    var k = ATT_SEED.days[dow_(d)], off = ATT_SEED.skip.some(function (s) { return d >= s[0] && d <= s[1]; });
    if (k && !off && !have[d + '-' + k]) rows.push([d + '-' + k, d, k, k === 'PT' ? 'PT' : 'LLAB', '', '']);
    d = addDays_(d, 1);
  }
  if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, ATT_HEAD_E.length).setValues(rows);
}
function attRows_(name, head) { return attSheet_(name, head).getDataRange().getDisplayValues(); }

/* The roster with what attendance needs: people, seats with parents, flights and names. */
function attRoster_() {
  var c = CacheService.getScriptCache(), hit = c.get('att-roster');
  if (hit) return JSON.parse(hit);
  var t = UrlFetchApp.fetch(ROSTER_URL + '?t=' + Date.now(), { muteHttpExceptions: true }).getContentText();
  var a = t.indexOf('{', t.indexOf('D250_ROSTER')), b = t.lastIndexOf('}');
  var r = JSON.parse(t.slice(a, b + 1));
  var o = { people: {}, seats: [], flights: {}, names: r.flightNames || {} };
  var seated = {};
  (r.seats || []).forEach(function (s) { if (!s.cadre && s.poc && s.poc[0]) seated[s.poc[0]] = true; });
  // Graybeards are leaving, so they are not tracked (Captain Russell, 11 Dec 2026), unless they hold a cadet seat.
  Object.keys(r.people || {}).forEach(function (k) { var p = r.people[k]; if (p[2] !== 'Graybeard' || seated[k]) o.people[k] = [p[0], p[1], p[2]]; });
  (r.seats || []).forEach(function (s) { if (!s.cadre && s.poc && s.poc[0]) o.seats.push([s.id, s.poc[0], s.parent || '']); });
  Object.keys(r.flights || {}).forEach(function (f) { o.flights[f] = (r.flights[f] || []).concat((r.flightsPoc || {})[f] || []).filter(function (k) { return o.people[k]; }); });
  c.put('att-roster', JSON.stringify(o), 600);
  return o;
}
/* The cadets of a flight: its members plus the FLT/CC and FTO seats. */
function attMembers_(R, f) {
  var list = (R.flights[f] || []).slice();
  R.seats.forEach(function (s) { if ((s[0] === f || s[2] === f) && list.indexOf(s[1]) < 0) list.push(s[1]); });
  return list;
}
function attFlightOf_(R) {
  var m = {};
  Object.keys(R.flights).forEach(function (f) { attMembers_(R, f).forEach(function (k) { m[k] = f; }); });
  return m;
}
/* Is this event for a cadet in flight f? Blank = everyone (Captain Russell, 28 Dec 2026: the BCL LLAB on Tue 19 Jan). */
function attFor_(e, f) { return !e.only || String(f || '').indexOf(e.only.toLowerCase() + '-') === 0; }
/* What a signed-in profile may see and do. */
function attMe_(prof) {
  var R = attRoster_(), key = prof.key, cadre = prof.role === 'cadre', all = Object.keys(R.flights), lead = [];
  var mine = R.seats.filter(function (s) { return s[1] === key; });
  var wing = mine.some(function (s) { return ATT_WING.indexOf(s[0]) >= 0; });
  var c = (R.people[key] || [])[2], poc = c === 'AS300' || c === 'AS400' || (c === 'Graybeard' && mine.length > 0);
  var viewer = poc || mine.some(function (s) { return ATT_VIEW.indexOf(s[0]) >= 0; });
  // Only cadre, WG/CC, WG/CD, SQ/CCs, FLT/CCs and FTOs mark; every POC and the GMCA see every flight (Captain Russell, 11 Dec 2026).
  if (cadre || wing) lead = all.slice();
  else mine.forEach(function (s) {
    all.forEach(function (f) {
      var fs = R.seats.filter(function (x) { return x[0] === f; })[0];
      if (s[0] === f || s[2] === f || (fs && fs[2] === s[0])) if (lead.indexOf(f) < 0) lead.push(f);   // FLT/CC, FTO, SQ/CC
    });
  });
  return { key: key, cadre: cadre, wing: wing, flights: viewer || cadre ? all.slice() : lead, mark: lead, R: R };
}
/* The cadets this profile may see: their flights' cadets (cadre also the ones with no flight), and themselves. */
function attSees_(me) {
  var R = me.R, set = {};
  set[me.key] = true;
  me.flights.forEach(function (f) { attMembers_(R, f).forEach(function (k) { set[k] = true; }); });
  if (me.cadre) Object.keys(R.people).forEach(function (k) { if (R.people[k][2] !== 'Cadre') set[k] = true; });
  return set;
}
function attName_(R, k) { var p = R.people[k]; return p ? (p[1] ? p[1] + ' ' + p[0] : p[0]) : k; }
function attEvents_() {
  var v = attRows_('Events', ATT_HEAD_E), list = [];
  for (var i = 1; i < v.length; i++) {
    var r = v[i];
    if (!r[0] || !isDate_(r[1]) || !ATT_KINDS[r[2]]) continue;
    list.push({ id: r[0], date: r[1], kind: r[2], title: clean_(r[3]) || r[2], off: !!r[4], only: String(r[5] || '').trim().toUpperCase(), row: i + 1 });
  }
  list.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.kind < b.kind ? -1 : 1; });
  return list;
}
function attExcusals_() {
  var v = attRows_('Excusals', ATT_HEAD_X), list = [];
  for (var i = 1; i < v.length; i++) {
    var r = v[i];
    if (!r[0] || r[7] === 'Deleted') continue;
    list.push({ id: r[0], who: r[1], name: clean_(r[2]), events: String(r[3] || '').split(',').filter(Boolean), reason: clean_(r[4]),
      by: r[5], at: r[6], status: r[7] || 'Pending', decidedBy: r[8], decidedAt: r[9], note: clean_(r[10]), row: i + 1 });
  }
  return list;
}
/* Writes marks: {event, cadet, status, by, excusal}. One row per cadet per event (updated in place). */
function attWrite_(list) {
  if (!list.length) return;
  var sh = attSheet_('Marks', ATT_HEAD_M), v = sh.getDataRange().getDisplayValues(), at = {}, R = attRoster_();
  for (var i = 1; i < v.length; i++) if (v[i][0]) at[v[i][0] + '|' + v[i][3]] = i + 1;
  var ev = {}; attEvents_().forEach(function (e) { ev[e.id] = e; });
  var now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), add = [];
  list.forEach(function (m) {
    var e = ev[m.event]; if (!e) return;
    var row = [m.event, e.date, e.kind, m.cadet, text_(attName_(R, m.cadet), 80), m.status, m.status ? text_(m.by, 80) : '', m.status ? now : '', m.excusal || '', m.why || '', m.status ? m.byKey || '' : ''];
    var r = at[m.event + '|' + m.cadet];
    if (r) sh.getRange(r, 1, 1, row.length).setValues([row]);
    else { add.push(row); at[m.event + '|' + m.cadet] = -1; }
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, ATT_HEAD_M.length).setValues(add);
}

function att_(q) {
  var prof = session_(q.session);
  if (!prof) return fail_('Sign in to Storm HQ with your name and PIN.', { auth: true });
  var me = attMe_(prof);
  if (q.action === 'att-load') return attLoad_(me);
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    if (q.action === 'att-mark') return attMark_(q, me, prof);
    if (q.action === 'att-excuse') return attExcuse_(q, me, prof);
    if (q.action === 'att-decide') return attDecide_(q, me, prof);
    if (q.action === 'att-withdraw') return attWithdraw_(q, me, prof);
    if (q.action === 'att-delete') return attDelete_(q, me, prof);
    if (q.action === 'att-event') return attEvent_(q, me);
  } finally { lock.releaseLock(); }
  return fail_('Unknown action.');
}

function attLoad_(me) {
  var sees = attSees_(me), v = attRows_('Marks', ATT_HEAD_M), marks = {}, by = {};
  for (var i = 1; i < v.length; i++) {
    var r = v[i];
    if (!r[0] || !sees[r[3]] || !/^[PEU]$/.test(r[5])) continue;
    (marks[r[0]] = marks[r[0]] || {})[r[3]] = r[5] + (r[5] === 'U' && r[9] ? ':' + r[9] : '');
    if (r[10] || r[6]) (by[r[0]] = by[r[0]] || {})[r[3]] = [r[10] || r[6], r[7]];   // who marked it: roster key, or the name on older rows
  }
  var xs = attExcusals_().filter(function (x) { return sees[x.who] || x.by === me.key; }).map(function (x) {
    return { id: x.id, who: x.who, events: x.events, reason: x.reason, by: x.by, at: x.at, status: x.status, decidedBy: x.decidedBy, decidedAt: x.decidedAt, note: x.note };
  });
  var evs = attEvents_().map(function (e) { return { id: e.id, date: e.date, kind: e.kind, title: e.title, off: e.off, only: e.only }; });
  return out_({ ok: true, events: evs, marks: marks, by: by, excusals: xs, me: { key: me.key, cadre: me.cadre, wing: me.wing, flights: me.flights, mark: me.mark } });
}

function attMark_(q, me, prof) {
  var ev = {}; attEvents_().forEach(function (e) { ev[e.id] = e; });
  var e = ev[q.event];
  if (!e) return fail_('That event is not on the schedule.');
  if (e.off) return fail_('That event was cancelled.');
  if (!me.cadre && !me.mark.length) return fail_('Only cadre, the WG/CC and WG/CD, SQ/CCs, FLT/CCs and FTOs take attendance.');
  var R = me.R, flightOf = attFlightOf_(R), approved = {};
  attExcusals_().forEach(function (x) { if (x.status === 'Approved' && x.events.indexOf(e.id) >= 0) approved[x.who] = x.id; });
  var list = [], skipped = 0, m = q.marks || {};
  Object.keys(m).forEach(function (k) {
    var raw = String(m[k] || ''), s = raw.charAt(0), why = raw.slice(2);
    if (!R.people[k] || R.people[k][2] === 'Cadre' || !/^[PEU]?$/.test(s)) return;
    if (k === me.key || !attFor_(e, flightOf[k])) { skipped++; return; }   // nobody marks themselves; a BCL event has only BCL cadets
    if (s !== 'U' || !ATT_WHY.test(why)) why = '';
    if (!me.cadre) {
      if (me.mark.indexOf(flightOf[k]) < 0 || s === 'E' || approved[k]) { skipped++; return; }   // excusals need cadre approval
    }
    list.push({ event: e.id, cadet: k, status: s, by: prof.name, byKey: me.key, excusal: s === 'E' ? approved[k] || '' : '', why: why });
  });
  attWrite_(list);
  return out_({ ok: true, saved: list.length, skipped: skipped });
}

function attExcuse_(q, me, prof) {
  var R = me.R, who = String(q.who || me.key);
  if (!R.people[who] || R.people[who][2] === 'Cadre') return fail_('Pick a cadet.');
  var flightOf = attFlightOf_(R);
  if (who !== me.key && !me.cadre && me.mark.indexOf(flightOf[who]) < 0) return fail_('You can ask only for yourself or a cadet in your flight.');
  var ev = {}; attEvents_().forEach(function (e) { ev[e.id] = e; });
  var ids = (q.events || []).map(String).filter(function (id) { return ev[id] && !ev[id].off && attFor_(ev[id], flightOf[who]); });
  if (!ids.length) return fail_('Pick at least one PT or LLAB.');
  if (ids.length > 40) return fail_('Pick 40 events or fewer.');
  var reason = text_(q.reason, 500);
  if (reason.replace(/^'/, '').length < 4) return fail_('Say why in a few words.');
  var now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), id = 'X' + Date.now().toString(36).toUpperCase();
  var status = me.cadre ? 'Approved' : 'Pending';
  attSheet_('Excusals', ATT_HEAD_X).appendRow([id, who, text_(attName_(R, who), 80), ids.join(','), reason, me.key, now, status,
    me.cadre ? prof.name : '', me.cadre ? now : '', '']);
  if (me.cadre) attWrite_(ids.map(function (e) { return { event: e, cadet: who, status: 'E', by: prof.name, byKey: me.key, excusal: id }; }));
  return out_({ ok: true, id: id, status: status });
}

function attDecide_(q, me, prof) {
  if (!me.cadre) return fail_('Only cadre approve excusals.');
  var st = q.status === 'Approved' ? 'Approved' : q.status === 'Denied' ? 'Denied' : '';
  if (!st) return fail_('Approve or deny.');
  var x = attExcusals_().filter(function (x) { return x.id === q.id; })[0];
  if (!x) return fail_('That request is gone.');
  if (x.status === 'Withdrawn') return fail_('That request was withdrawn.');
  var sh = attSheet_('Excusals', ATT_HEAD_X), now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
  sh.getRange(x.row, 8, 1, 4).setValues([[st, text_(prof.name, 80), now, text_(q.note, 300)]]);
  if (st === 'Approved') attWrite_(x.events.map(function (e) { return { event: e, cadet: x.who, status: 'E', by: prof.name, byKey: me.key, excusal: x.id }; }));
  else if (x.status === 'Approved') attUndo_(x);   // a change of mind takes the E marks off again
  return out_({ ok: true });
}
/* Clears the E marks an excusal wrote (back to not marked). */
function attUndo_(x) {
  var sh = attSheet_('Marks', ATT_HEAD_M), v = sh.getDataRange().getDisplayValues();
  for (var i = 1; i < v.length; i++) if (v[i][8] === x.id && v[i][3] === x.who && v[i][5] === 'E') sh.getRange(i + 1, 6, 1, 6).setValues([['', '', '', '', '', '']]);
}

/* Takes a Denied or Withdrawn request off the list (Captain Russell, 11 Dec 2026). The row stays in the Sheet, marked Deleted. */
function attDelete_(q, me, prof) {
  var x = attExcusals_().filter(function (x) { return x.id === q.id; })[0];
  if (!x) return fail_('That request is gone.');
  if (x.who !== me.key && x.by !== me.key && !me.cadre) return fail_('That request is not yours.');
  if (x.status !== 'Denied' && x.status !== 'Withdrawn') return fail_('Only a denied or withdrawn request can be deleted.');
  var sh = attSheet_('Excusals', ATT_HEAD_X), now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
  sh.getRange(x.row, 8).setValue('Deleted');
  sh.getRange(x.row, 11).setValue(text_((x.note ? x.note + ' | ' : '') + 'Deleted by ' + prof.name + ' ' + now, 300));
  return out_({ ok: true });
}
function attWithdraw_(q, me) {
  var x = attExcusals_().filter(function (x) { return x.id === q.id; })[0];
  if (!x) return fail_('That request is gone.');
  if (x.who !== me.key && x.by !== me.key && !me.cadre) return fail_('That request is not yours.');
  if (x.status !== 'Pending') return fail_('Only a pending request can be withdrawn.');
  attSheet_('Excusals', ATT_HEAD_X).getRange(x.row, 8).setValue('Withdrawn');
  return out_({ ok: true });
}

function attEvent_(q, me) {
  if (!me.cadre) return fail_('Only cadre change the schedule.');
  if (!isDate_(q.date) || !ATT_KINDS[q.kind]) return fail_('Pick a date and PT or LLAB.');
  var id = q.date + '-' + q.kind, e = attEvents_().filter(function (e) { return e.id === id; })[0], sh = attSheet_('Events', ATT_HEAD_E);
  var only = /^(BCL|BC)?$/.test(q.only || '') ? q.only || '' : '';
  if (e) {
    sh.getRange(e.row, 5).setValue(q.cancel ? 'Cancelled' : '');
    if (q.only !== undefined) sh.getRange(e.row, 6).setValue(only);
  } else if (!q.cancel) sh.appendRow([id, q.date, q.kind, q.kind, '', only]);
  return out_({ ok: true });
}
