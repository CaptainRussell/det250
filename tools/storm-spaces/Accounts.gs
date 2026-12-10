/* Storm HQ (Det 250): profiles. Sign in with your name and a code emailed to your
   ISU address (Captain Russell, 9 Dec 2026: no personal passwords to hand out or reset).

   Paste this file into the SAME Apps Script project as Code.gs and Emails.gs (one more
   file: + next to Files > Script > name it Accounts), then Deploy > Manage deployments >
   Edit > Version: New version. Google asks once more for access: "Connect to an external
   service" lets the script read the public roster (data/roster.js on the live site).
   This file holds no password, no email and no secret.

   How it works:
     code    {action:"code", who:<roster key>}
             Emails a 6 digit code to that person's address in Emails.gs. At most one
             code a minute and 5 an hour per person. The code lasts 10 minutes and allows
             5 tries. The reply shows the address with most of it hidden.
     verify  {action:"verify", who, code}
             Right code: replies with the profile, a session (30 days, signed with a
             secret kept in Script Properties) and the shared cadet password, plus the
             cadre password for cadre, so the browser opens every locked Storm HQ page
             the same way it does today.
     me      {action:"me", session} -> the profile again (and the passwords), or an error.
     keys    {action:"keys", cadet, cadre}
             A cadre browser sends the two shared passwords once. They are kept only if
             they match the fingerprints Storm Spaces already holds (CADET, CADRE), and
             they are stored in Script Properties (ROLE_CADET, ROLE_CADRE), never in the
             repo. After a password change the next cadre visit updates them.

   Roles come from the roster: class Cadre = cadre (everything an admin has); everyone
   else = cadet. The highest Storm Spaces color a person can book (TIER) is:
     cadre   Gray      every cadre member
     high    Purple    Wing Staff and the A6/DT: whoever holds a WING_SEATS seat
     medium  Blue      POC (AS300, AS400, Graybeard)
     low     Green     GMC (AS100, AS200, AS250, AS500)
   Anyone may book a lower color than their own, and anyone may book White. */

var ROSTER_URL = 'https://captainrussell.github.io/det250/data/roster.js';
var WING_SEATS = ['wgcc', 'wgcd', 'wgcos', 'wgig', 'gmca', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9'];
var PROFILE_RANK = { CacicJohn: 'Lt Col', MatthewsJordan: 'Maj', RussellScott: 'Capt', OrrTy: 'Capt', CabralMatthew: 'TSgt', MooreGabrielle: 'SSgt' };
var SESSION_DAYS = 30, CODE_MINUTES = 10, CODE_TRIES = 5, CODES_PER_HOUR = 5;

function roster_() {
  var c = CacheService.getScriptCache(), hit = c.get('roster');
  if (hit) return JSON.parse(hit);
  var t = UrlFetchApp.fetch(ROSTER_URL + '?t=' + Date.now(), { muteHttpExceptions: true }).getContentText();
  var a = t.indexOf('{', t.indexOf('D250_ROSTER')), b = t.lastIndexOf('}');
  var r = JSON.parse(t.slice(a, b + 1));
  var slim = { people: r.people || {}, seats: (r.seats || []).map(function (s) { return [s.id, s.poc && s.poc[0] || '']; }) };
  c.put('roster', JSON.stringify(slim), 600);
  return slim;
}
function profile_(key) {
  var R = roster_(), p = R.people[key];
  if (!p) return null;
  var cls = p[2], cadre = cls === 'Cadre';
  var wing = R.seats.some(function (s) { return WING_SEATS.indexOf(s[0]) >= 0 && s[1] === key; });
  var tier = cadre ? 'cadre' : wing ? 'high' : (cls === 'AS300' || cls === 'AS400' || cls === 'Graybeard') ? 'medium' : 'low';
  var name = !p[1] ? 'Ms. ' + p[0] : (PROFILE_RANK[key] ? PROFILE_RANK[key] + ' ' : '') + p[1] + ' ' + p[0];
  return { key: key, name: name, cls: cls, role: cadre ? 'cadre' : 'cadet', tier: tier };
}
function email_(key) { var m = typeof EMAILS === 'object' && EMAILS ? EMAILS : {}; return m[key] || ''; }
function mask_(e) { var p = String(e).split('@'); return p[0].slice(0, 2) + '•••' + (p[0].length > 4 ? p[0].slice(-1) : '') + '@' + (p[1] || ''); }

function secret_() {
  var p = props_(), s = p.getProperty('SESSION_KEY');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SESSION_KEY', s); }
  return s;
}
function sign_(body) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body, secret_())).replace(/=+$/, '');
}
function makeSession_(key) {
  var body = key + '.' + (Date.now() + SESSION_DAYS * 864e5);
  return body + '.' + sign_(body);
}
/* The profile a session belongs to, or null (bad, expired, or no longer on the roster). */
function session_(tok) {
  var m = String(tok || '').match(/^([A-Za-z]{2,40})\.(\d{10,16})\.([\w-]+)$/);
  if (!m || sign_(m[1] + '.' + m[2]) !== m[3] || +m[2] < Date.now()) return null;
  return profile_(m[1]);
}
function passes_(prof) {
  var p = props_(), o = { cadet: p.getProperty('ROLE_CADET') || '' };
  if (prof.role === 'cadre') o.cadre = p.getProperty('ROLE_CADRE') || '';
  return o;
}

function code_(q) {
  var key = String(q.who || ''), prof = /^[A-Za-z]{2,40}$/.test(key) ? profile_(key) : null;
  if (!prof) return fail_('Pick your name from the list.');
  var to = email_(key);
  if (!to) return fail_('There is no email on file for you yet. Ask cadre to add it.');
  var c = CacheService.getScriptCache();
  if (c.get('sent:' + key)) return fail_('A code was just sent. Wait a minute before asking for another.');
  var n = +(c.get('hour:' + key) || 0);
  if (n >= CODES_PER_HOUR) return fail_('Too many codes this hour. Try again later.');
  var code = ('00000' + (parseInt(hex_(Utilities.getUuid()).slice(0, 8), 16) % 1000000)).slice(-6);
  c.putAll({ ['code:' + key]: hex_('code|' + key + '|' + code), ['tries:' + key]: '0' }, CODE_MINUTES * 60);
  c.put('sent:' + key, '1', 60); c.put('hour:' + key, String(n + 1), 3600);
  MailApp.sendEmail(to, 'Storm HQ sign-in code: ' + code,
    'Your Storm HQ sign-in code is ' + code + '.\n\nIt works for ' + CODE_MINUTES + ' minutes. If you did not ask for it, ignore this email.\n\n' +
    'Storm HQ, AFROTC Detachment 250');
  return out_({ ok: true, to: mask_(to), minutes: CODE_MINUTES });
}
function verify_(q) {
  var key = String(q.who || ''), code = String(q.code || '').replace(/\D/g, '');
  var c = CacheService.getScriptCache(), want = /^[A-Za-z]{2,40}$/.test(key) ? c.get('code:' + key) : null;
  if (!want) return fail_('That code has expired. Ask for a new one.', { expired: true });
  var tries = +(c.get('tries:' + key) || 0) + 1;
  if (tries > CODE_TRIES) { c.remove('code:' + key); return fail_('Too many tries. Ask for a new code.', { expired: true }); }
  if (hex_('code|' + key + '|' + code) !== want) { c.put('tries:' + key, String(tries), CODE_MINUTES * 60); return fail_('That code is not right. Check the email and try again.'); }
  c.removeAll(['code:' + key, 'tries:' + key]);
  var prof = profile_(key);
  if (!prof) return fail_('You are not on the roster.');
  return out_({ ok: true, profile: prof, session: makeSession_(key), days: SESSION_DAYS, passes: passes_(prof) });
}
function me_(q) {
  var prof = session_(q.session);
  if (!prof) return fail_('Your sign-in has expired. Sign in again.', { expired: true });
  return out_({ ok: true, profile: prof, passes: passes_(prof) });
}
function keys_(q) {
  var p = props_();
  if (!q.cadre || hex_('storm-spaces|' + q.cadre) !== p.getProperty('CADRE')) return fail_('Not cadre.');
  var o = { ROLE_CADRE: String(q.cadre) };
  if (q.cadet && hex_('storm-spaces|' + q.cadet) === p.getProperty('CADET')) o.ROLE_CADET = String(q.cadet);
  p.setProperties(o);
  return out_({ ok: true, cadet: !!o.ROLE_CADET });
}
/* Run this once from the editor (select it, then Run) to grant the new permissions before deploying. */
function authorize() { roster_(); MailApp.getRemainingDailyQuota(); CalendarApp.getDefaultCalendar(); }
