/* How hard is it? node afas-3420/communication/odds.cjs */
require('./talk.js'); const T = globalThis.AFASTalk, ccs = ['hayes', 'cole', 'price'], all = T.PEOPLE.map((p) => p.id);
for (const [name, found] of [['heard all six', all], ['heard three', ['webb', 'diaz', 'holt']], ['heard nobody', []]]) {
  let tot = 0, four = 0, cells = [];
  for (const cc of ccs) for (let how = 0; how < 4; how++) for (let first = 0; first < 4; first++) { let b = 0;
    for (let snow = 0; snow < 4; snow++) for (const ex of T.pairs({ cc, how, found })) { const g = T.good({ cc, how, first, snow, ex, found }); tot++; if (g === 4) four++; b = Math.max(b, g); }
    if (b === 4) cells.push(`${cc} ${how}${first}`); }
  console.log(name, `${four} of ${tot} nights get all four;`, cells.length, 'of 48 squares can:', cells.join(', '));
}
