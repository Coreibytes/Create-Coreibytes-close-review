// Inline local assets in document order. Never use a network dependency for a screen share.
const fs = require('node:fs');
const read = path=>fs.readFileSync(path,'utf8');
let page = read('index.html');
const guide = '// Generated from skill/SKILL.md by scripts/pack.cjs.\nwindow.ReviewGuide=' +
  JSON.stringify(read('skill/SKILL.md')).replaceAll('<','\\u003c')+';\n';
if(process.argv.includes('--check')){
  if(read('guide.js')!==guide)throw Error('Reviewer instructions changed. Regenerate guide.js');
}else fs.writeFileSync('guide.js',guide);
const scripts=[];
page=page.replace(/<link rel="stylesheet" href="([\w.-]+\.css)">/g,(_,file)=>'<style>\n'+read(file)+'</style>')
  .replace(/^[ \t]*<script defer src="([\w.-]+\.js)"><\/script>/gm,(_,file)=>{
    scripts.push('<script>\n'+read(file)+'\n</script>');
    return '';
  }).replace('</body>',()=>scripts.join('\n')+'\n</body>');
if(process.argv.includes('--check')){
  if(read('Close-Review.html')!==page)throw Error('Regenerate the offline demo with node scripts/pack.cjs');
}else fs.writeFileSync('Close-Review.html',page);
