/* What the class decided in earlier AFAS 3420 lessons, so a later one can pick up from there (Captain Russell, 28 Dec 2026: bad
 * decisions come back). It lives in the browser he presents from, localStorage d250-3420-story-v1, and never leaves it; on another
 * computer a lesson asks him instead. cc: the commander they hired in lesson 1. patch: the squadron patch
 * they picked there. storm: lesson 2's decision, calls and answer. */
window.AFASStory = (function () {
  'use strict';
  const KEY = 'd250-3420-story-v1', read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  return { get: (k) => read(KEY)[k], set(k, v) { const s = read(KEY); s[k] = v; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} } };
})();
