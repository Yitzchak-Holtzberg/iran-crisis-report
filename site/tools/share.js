// Draws the picture that shows when a page is shared: assets/img/share-<slug>.jpg. Run: npm run site:share
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const R = path.resolve(__dirname, '../..'), b64 = f => fs.readFileSync(path.join(R, f)).toString('base64'), C = n => JSON.parse(fs.readFileSync(path.join(R, 'site/content', n + '.json')));
const list = [
  ['now', C('now').headline, 'hero-night.webp'], ['war', C('war').headline, 'door-war.webp'], ['strait', 'How the oil gets out', 'door-strait.webp'],
  ['forces', 'The machines of this war, in 3D', 'machines/b2.webp', 1], ['inside', C('inside').headline, 'door-inside-iran.webp'], ['region', C('region').headline, 'door-region.webp'],
  ['think-tanks', 'Who called the war right?', 'hero-night.webp'], ['diplomacy', 'Why there is no deal', 'door-strait.webp'], ['assessment', 'The assessment', 'door-war.webp'], ['next', 'What comes next', 'door-war.webp'], ['sources', 'How we know', 'hero-night.webp']];
const font = `@font-face{font-family:S;src:url(data:font/woff2;base64,${b64('assets/fonts/schibsted-grotesk-latin-wght-normal.woff2')}) format('woff2');font-weight:400 900}`;
(async () => {
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [slug, title, img, machine] of list) {
    await pg.setContent(`<style>${font}*{margin:0}body{width:1200px;height:630px;overflow:hidden;font-family:S;color:#fdf6e6;background:${machine ? 'radial-gradient(ellipse at 66% 46%,#3c4185,#0b0c26 70%)' : '#04050f'}}img{position:absolute;${machine ? 'right:-20px;top:70px;width:820px' : 'inset:0;width:100%;height:100%;object-fit:cover'}}i{position:absolute;inset:0;background:linear-gradient(78deg,#04050ff2 8%,#04050fb8 44%,#04050f00 82%)}h1{position:absolute;left:64px;bottom:62px;width:${machine ? 520 : 760}px;font-size:76px;line-height:1.03;letter-spacing:-.035em;font-weight:650;text-wrap:balance}b{position:absolute;left:66px;top:56px;font-size:28px;font-weight:650;letter-spacing:-.015em}</style><img src="data:image/webp;base64,${b64('assets/img/' + img)}"><i></i><b>Iran Crisis Report</b><h1>${title}</h1>`);
    await pg.evaluate(() => document.fonts.ready); await pg.screenshot({ path: path.join(R, `assets/img/share-${slug}.jpg`), type: 'jpeg', quality: 82 });
  }
  await br.close();
})();
