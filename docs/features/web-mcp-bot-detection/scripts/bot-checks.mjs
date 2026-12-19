import fs from 'node:fs';
const rows = fs
  .readFileSync(process.argv[2], 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((l) => JSON.parse(l));
const re =
  /just a moment|verify (you are|you're) (human|not a bot)|are you a robot|robot check|unusual traffic|access denied|pardon our interruption|request blocked|enable javascript and cookies|attention required|captcha|checking your browser|security check|bot detection|press (&|and) hold|sorry, you have been blocked|too many requests/i;
const hits = rows.filter((r) => re.test(r.head + r.notes + r.tail));
const by = Object.groupBy(hits, (r) => r.tool);
for (const [t, rs] of Object.entries(by)) {
  console.log(`\n== ${t} ${rs.length}`);
  for (const r of rs) {
    const s = (r.head + ' ' + r.notes).replace(/\s+/g, ' ');
    const m = s.match(re);
    console.log(
      r.at.slice(0, 16),
      (r.input.url ?? r.input.query ?? JSON.stringify(r.input)).toString().slice(0, 70),
      '|',
      m ? s.slice(Math.max(0, m.index - 60), m.index + 80) : '',
    );
  }
}
