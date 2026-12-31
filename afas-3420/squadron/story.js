/* What the class decided in earlier AFAS 3420 lessons, so a later one can pick up from there (Captain Russell, 28 Dec 2026: bad
 * decisions come back). It lives in the browser he presents from, localStorage d250-3420-story-v1, and never leaves it; on another
 * computer a lesson asks him instead. cc: the commander they hired in lesson 1. patch: the squadron patch
 * they picked there. storm: lesson 2's decision, calls and answer. */
window.AFASStory = (function () {
  'use strict';
  const REAL = 'd250-3420-story-v1', KEY = /[?&]practice=1/.test(location.search) ? 'd250-3420-practice-story' : REAL, read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  // practice mode (../practice/) plays on a copy, so a practice run never changes what the class decided
  try { if (KEY !== REAL && !localStorage.getItem(KEY) && localStorage.getItem(REAL)) localStorage.setItem(KEY, localStorage.getItem(REAL)); } catch (e) {}
  return { get: (k) => read(KEY)[k], set(k, v) { const s = read(KEY); s[k] = v; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} } };
})();
