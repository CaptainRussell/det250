/* Two emails up close (Captain Russell, 31 Dec 2026: on active duty judging an email is part of leading). One leaves things out, and the class says what's missing before
 * each click shows one thing (his ask, same day), ending on the email that would've done it the first time. The other one works. The team activity that had four of them was cut the same day to keep the lesson at two big activities; it's in Git history.
 */
(function () {
  'use strict';
  const { pic, nm, cc } = L3, T = AFASTalk;
  const first = () => T.START[cc()];
  const MAIL = [
    { from: 'quinn', at: '1236', sub: 'Quick one', body: () => ['Sir, we found a problem with one of the accounts. We fixed most of it, but I need a decision from you on the rest before the night crew gets here. Let me know.'] },
    { from: 'wells', at: '1255', sub: 'Night crew license plates, due 10 February at 1200', body: () => ['Capt Mercer, please send me the name and license plate of everyone on your night crew by 1200 on 10 February.', `The gate needs the list before the Panama Shifts start on ${first()}. You can reply to this email.`] }];
  // e: whose email has the answer; ok: the right option
  const mail = (m, body, cls) => `<article class="eml ${cls || ''}"><header><img src="${pic(m.from)}" alt=""><div><b>${m.sub}</b><span>${nm(m.from)} · ${m.at}</span></div></header>${body || m.body().map((p) => `<p>${p}</p>`).join('')}</article>`;
  const LEFT = [['Whose account is it?', 'A supply clerk\'s.'], ['What\'s wrong with it?', 'Somebody outside the base used it at 0200.'], ['What does Quinn want me to decide?', 'Whether we shut the account off tonight.'], ['What happens if we do?', 'The clerk has no computer until 10 February.'], ['When does Quinn need an answer?', 'By 1730.']];
  const vague = () => `<div class="abs vag"><div>${mail(MAIL[0], '', 'big5 in')}<p class="hr5" data-c="${LEFT.length + 1}"><img src="${pic('mercer')}" alt="">Capt Mercer had to write back and ask for everything in yellow. It took an hour and a half.</p></div>
    <div class="lft"><ol data-until="${LEFT.length + 1}">${LEFT.map(([q, a], i) => `<li class="in" style="--d:${0.3 + i * 0.1}"><i>?</i><div data-c="${i + 1}"><b>${q}</b><span>${a}</span></div></li>`).join('')}</ol><div class="nml" data-c="${LEFT.length + 1}"><h3>The same email with nothing missing</h3>${mail({ from: 'quinn', at: '1236', sub: 'Need your decision by 1730: supply account' }, '<p>Sir, can we <mark>shut off</mark> a <mark>supply clerk\'s</mark> account <mark>tonight?</mark> Somebody <mark>outside the base</mark> used it at 0200.</p><p>If we do, the clerk has <mark>no computer until 10 February.</mark> I need your answer <mark>by 1730.</mark></p>', 'big5')}</div></div></div>`;
  const good = () => `<div class="abs gde">${mail(MAIL[1], '', 'big5')}<div>${[['The subject line says it all', 'You know what it is and when it\'s due before you open it.'], ['The ask comes first', 'This is called bottom line up front (BLUF).'], ['Who, what and when are all there', 'Nobody has to write back and ask.'], ['It ends when it\'s done', 'Two short paragraphs, and one line on why it matters.']].map(([a, b], i) => `<p data-c="${i + 1}"><i>${i + 1}</i><b>${a}</b><span>${b}</span></p>`).join('')}</div></div>`;

  Object.assign(L3, { emails: { vague, good } });
})();
