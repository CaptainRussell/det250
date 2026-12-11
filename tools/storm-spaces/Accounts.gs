/* Storm HQ (Det 250): profiles. Sign in with your name and your own 4 digit PIN, on any
   device (Captain Russell, 10 Dec 2026: one standing PIN per person, emailed to their ISU
   address the first time and again with Forgot PIN).

   Paste this file into the SAME Apps Script project as Code.gs and Emails.gs (one more
   file: + next to Files > Script > name it Accounts), run authorize() once, then Deploy >
   Manage deployments > Edit > Version: New version. Google asks for access once more:
   "Connect to an external service" lets the script read the public roster
   (data/roster.js on the live site). This file holds no password, no email and no secret.

   How it works:
     status  {action:"status", who:<roster key>} -> {hasPin, to (the email, mostly hidden)}
     pin     {action:"pin", who}
             Emails a new 4 digit PIN to that person's address in Emails.gs. The first PIN
             works at once. A Forgot PIN reset works alongside the old PIN until it is used
             (so nobody can lock someone out by asking for a reset), then the old one stops.
             At most one email a minute and 5 an hour per person.
     verify  {action:"verify", who, pin}
             Right PIN: replies with the profile, a session (30 days on that device, signed
             with a secret kept in Script Properties) and the shared cadet password, plus the
             cadre password for cadre, so the browser opens every locked Storm HQ page the
             same way it does today. 5 wrong PINs lock that name for 15 minutes (24 hours from the 10th) and email
             the owner; a new PIN from Forgot PIN opens it at once.
     me      {action:"me", session} -> the profile again (and the passwords), or an error.
     keys    {action:"keys", cadet, cadre}
             A cadre browser sends the two shared passwords once. They are kept only if
             they match the fingerprints Storm Spaces already holds (CADET, CADRE), and
             they are stored in Script Properties (ROLE_CADET, ROLE_CADRE), never in the
             repo. After a password change the next cadre visit updates them.

   PINs are never stored, only a keyed hash (Script Properties PIN:<key>, PINNEW:<key>,
   FAIL:<key>). To clear someone's PIN, delete their PIN: property; they get a new one
   with Forgot PIN.

   Roles come from the roster: class Cadre = cadre (everything an admin has); everyone
   else = cadet. The highest Storm Spaces color a person can book (TIER) is:
     cadre   Gray      every cadre member
     high    Purple    WG/CC, WG/CD, WG/IG, WG/COS, WG/GMCA and A6/DT (Captain Russell,
                       10 Dec 2026): whoever holds a WING_SEATS seat; the rest of POC is Blue
     medium  Blue      POC (AS300, AS400, Graybeard)
     low     Green     GMC (AS100, AS200, AS250, AS500)
   Anyone may book a lower color than their own, and anyone may book White. */

var ROSTER_URL = 'https://captainrussell.github.io/det250/data/roster.js';
var WING_SEATS = ['wgcc', 'wgcd', 'wgcos', 'wgig', 'gmca', 'a6'];
var PROFILE_RANK = { CacicJohn: 'Lt Col', MatthewsJordan: 'Maj', RussellScott: 'Capt', OrrTy: 'Capt', CabralMatthew: 'TSgt', MooreGabrielle: 'SSgt' };
var SESSION_DAYS = 30, PIN_TRIES = 5, LOCK_MINUTES = 15, LONG_LOCK_HOURS = 24, PINS_PER_HOUR = 5, RESET_DAYS = 7;
var PIN_LEN = 4;   // Captain Russell, 10 Dec 2026: 4 digits (was 6)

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

function who_(q) { var k = String(q.who || ''); return /^[A-Za-z]{2,40}$/.test(k) ? k : ''; }
function wait_(until) { var m = Math.ceil((until - Date.now()) / 60000); return m > 90 ? Math.ceil(m / 60) + ' hours' : m + ' minutes'; }
function pinHash_(key, pin) { return hex_('pin|' + key + '|' + pin + '|' + secret_()); }
function status_(q) {
  var key = who_(q), prof = key ? profile_(key) : null;
  if (!prof) return fail_('Pick your name from the list.');
  var to = email_(key);
  return out_({ ok: true, hasPin: !!props_().getProperty('PIN:' + key), to: to ? mask_(to) : '', email: !!to });
}
function pin_(q) {
  var key = who_(q), prof = key ? profile_(key) : null;
  if (!prof) return fail_('Pick your name from the list.');
  var to = email_(key);
  if (!to) return fail_('There is no email on file for you yet. Ask cadre to add it.');
  var c = CacheService.getScriptCache();
  if (c.get('sent:' + key)) return fail_('A PIN was just sent. Check your email, or wait a minute.');
  var n = +(c.get('hour:' + key) || 0);
  if (n >= PINS_PER_HOUR) return fail_('Too many emails this hour. Try again later.');
  var pin = ('000000' + (parseInt(hex_(Utilities.getUuid()).slice(0, 8), 16) % Math.pow(10, PIN_LEN))).slice(-PIN_LEN);
  var p = props_(), reset = !!p.getProperty('PIN:' + key);
  if (reset) p.setProperty('PINNEW:' + key, pinHash_(key, pin) + '|' + (Date.now() + RESET_DAYS * 864e5));
  else p.setProperty('PIN:' + key, pinHash_(key, pin));
  c.put('sent:' + key, '1', 60); c.put('hour:' + key, String(n + 1), 3600);
  MailApp.sendEmail(to, 'Your Storm HQ PIN',
    'Your Storm HQ PIN is ' + pin + '.\n\n' +
    'Sign in on any device: pick your name, then type this PIN. Keep it to yourself.\n' +
    (reset ? 'Your old PIN keeps working until you use this one, then it stops. If you did not ask for a new PIN, ignore this email.\n' : '') +
    '\nStorm HQ, AFROTC Detachment 250');
  return out_({ ok: true, to: mask_(to), reset: reset });
}
function verify_(q) {
  var key = who_(q), pin = String(q.pin || q.code || '').replace(/\D/g, '');
  if (!key) return fail_('Pick your name from the list.');
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var p = props_(), cur = p.getProperty('PIN:' + key);
    if (!cur) return fail_('You do not have a PIN yet. Tap Email me my PIN.', { noPin: true });
    var f = String(p.getProperty('FAIL:' + key) || '0|0').split('|'), fails = +f[0], until = +f[1];
    var h = pinHash_(key, pin), nw = String(p.getProperty('PINNEW:' + key) || '').split('|');
    var fresh = nw[0] && +nw[1] > Date.now() && h === nw[0];
    // A new PIN from Forgot PIN (it only goes to the owner's email) opens even a locked name.
    if (until > Date.now() && !fresh) return fail_('Too many wrong PINs. Try again in ' + wait_(until) + ', or tap Forgot PIN.', { locked: true });
    if (!(pin.length === PIN_LEN && (h === cur || fresh))) {
      fails++;
      if (fails % PIN_TRIES === 0) {
        // 4 digits is only 10,000 PINs, so from the 10th wrong try on the lock is a day long
        var ms = fails >= 2 * PIN_TRIES ? LONG_LOCK_HOURS * 3600000 : LOCK_MINUTES * 60000;
        p.setProperty('FAIL:' + key, fails + '|' + (Date.now() + ms));
        var to = email_(key);
        if (to) MailApp.sendEmail(to, 'Storm HQ: wrong PIN ' + fails + ' times',
          'Someone typed the wrong Storm HQ PIN for your name ' + fails + ' times, so it is locked for ' + wait_(Date.now() + ms) + '.\n\n' +
          'If it was you, tap Forgot PIN: the new PIN opens it right away. If it was not you, tap Forgot PIN to get a new PIN, and tell the cadre.\n\nStorm HQ, AFROTC Detachment 250');
        return fail_('Too many wrong PINs. Try again in ' + wait_(Date.now() + ms) + ', or tap Forgot PIN.', { locked: true });
      }
      p.setProperty('FAIL:' + key, fails + '|0');
      var left = PIN_TRIES - fails % PIN_TRIES;
      return fail_('That PIN is not right. ' + left + (left === 1 ? ' try' : ' tries') + ' left.');
    }
    if (fresh) p.setProperty('PIN:' + key, nw[0]);
    p.deleteProperty('PINNEW:' + key); p.deleteProperty('FAIL:' + key);
  } finally { lock.releaseLock(); }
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
function authorize() {
  roster_(); MailApp.getRemainingDailyQuota(); Session.getEffectiveUser().getEmail();
  if (typeof attSheet_ === 'function') attSheet_('Events', ATT_HEAD_E);   // makes the Storm HQ Attendance Sheet (Attendance.gs)
}
