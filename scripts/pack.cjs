// Generate the one-file offline review for a screen share. Run from repo root.
const fs = require('node:fs');
let page = fs.readFileSync('index.html', 'utf8');
page = page.replace('<link rel="stylesheet" href="style.css">', () => '<style>'+fs.readFileSync('style.css','utf8')+'</style>');
for (const src of ['engine.js', 'pilot.js', 'ui.js']) {
  page = page.replace('<script defer src="'+src+'"></script>', '').replace('</body>', () => '<script>\n'+fs.readFileSync(src,'utf8')+'\n</script>\n</body>');
}
if (process.argv.includes('--check')) {
  if (fs.readFileSync('Close-Review.html','utf8') !== page) throw Error('Regenerate the offline demo with node scripts/pack.cjs');
} else {
  fs.writeFileSync('Close-Review.html', page);
}
