/* Two emails up close (Captain Russell, 31 Dec 2026: on active duty judging an email is part of leading). One leaves everything out, beside the email that would've
 * done it the first time, and one works. The team activity that had four of them was cut the same day to keep the lesson at two big activities; it's in Git history.
 */
(function () {
  'use strict';
  const { pic, nm, cc } = L3, T = AFASTalk;
  const first = () => T.START[cc()].replace('Monday, ', '');
  const MAIL = [
    { from: 'quinn', at: '1236', sub: 'Quick one', body: () => ['Sir, we found a problem with one of the accounts. We fixed most of it, but I need a decision from you on the rest before the night crew gets here. Let me know.'] },
    { from: 'wells', at: '1255', sub: 'Night crew license plates, due Wednesday at 1200', body: () => ['Capt Mercer, please send me the name and license plate of everyone on your night crew by 1200 on Wednesday.', `The gate needs the list before the new schedule starts on ${first()}. You can reply to this email.`] }];
  // e: whose email has the answer; ok: the right option
  const mail = (m, body, cls) => `<article class="eml ${cls || ''}"><header><img src="${pic(m.from)}" alt=""><div><b>${m.sub}</b><span>${nm(m.from)} · ${m.at}</span></div></header>${body || m.body().map((p) => `<p>${p}</p>`).join('')}</article>`;
  const say = (who, at, t) => `<p class="${who === 'mercer' ? 'me3' : ''}"><img src="${pic(who)}" alt=""><span><small>${nm(who)} · ${at}</small>${t}</span></p>`;
  const vague = () => `<div class="abs vag"><div>${mail(MAIL[0])}<div class="thr">${[['1304', 'Whose account?', '1321', 'A clerk in supply.'], ['1323', 'What do you need me to decide?', '1348', 'If we can shut it off.'], ['1350', 'What happens to the clerk if we do?', '1415', 'No computer until Wednesday.']].map((r, i) => `<div data-c="${i + 1}">${say('mercer', r[0], r[1])}${say('quinn', r[2], r[3])}</div>`).join('')}</div></div><div data-c="4"><h3>One email could have done it</h3>${mail({ from: 'quinn', at: '1236', sub: 'Need your decision by 1730: supply account' }, '<p>Sir, can we shut off a supply clerk\'s account tonight? Somebody used it to log in from outside the base at 0200.</p><p>If we do, the clerk has no computer until Wednesday. I need your answer by 1730.</p>')}</div></div>`;
  const good = () => `<div class="abs gde">${mail(MAIL[1], '', 'big5')}<div>${[['The subject line says it all', 'You know what it is and when it\'s due before you open it.'], ['The ask comes first', 'This is called bottom line up front (BLUF).'], ['Who, what and when are all there', 'Nobody has to write back and ask.'], ['It ends when it\'s done', 'Two short paragraphs, and one line on why it matters.']].map(([a, b], i) => `<p data-c="${i + 1}"><i>${i + 1}</i><b>${a}</b><span>${b}</span></p>`).join('')}</div></div>`;

  Object.assign(L3, { emails: { vague, good } });
})();
