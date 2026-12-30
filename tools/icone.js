// Ícone do app ("Leque de lado", escolha do dono): desenha e grava todos os tamanhos na raiz do projeto.
// Uso: node tools/icone.js   (precisa de internet para a fonte do título, Bricolage Grotesque)
//   icon-leque-192/512.png       cantos arredondados e fundo transparente (navegador, computador)
//   icon-leque-mask-192/512.png  fundo inteiro, para o recorte do Android; tudo importante cabe no círculo de 80%
//   icon-leque-180.png           fundo inteiro, para o iPhone
const {chromium} = require('playwright'), path = require('path');
const lg = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const sh = (id, dy, b, o) => `<filter id="${id}" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="${dy}" stdDeviation="${b}" flood-opacity="${o}"/></filter>`;
const box = (w, h, r, fill, line) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${r}" fill="url(#${fill})"/><rect x="${2 - w / 2}" y="${2 - h / 2}" width="${w - 4}" height="${h - 4}" rx="${r - 2}" fill="none" stroke="#fff" stroke-opacity="${line}" stroke-width="4"/>`;
const card = (w, h, r, c, x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})" filter="url(#sc)">${box(w, h, r, c, .3)}</g>`;
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>
<radialGradient id="bg" cx=".6" cy="0" r="1.15"><stop stop-color="#35313a"/><stop offset="1" stop-color="#0f0e10"/></radialGradient>
${lg('pap', '#fff', '#ece7dc')}${lg('ink', '#ffc055', '#ff9d0f')}${lg('red', '#ff5f7a', '#d32a47')}${lg('pur', '#ab88ff', '#6d3dcb')}${lg('blu', '#45baff', '#1479c8')}
${sh('sb', 12, 14, .45)}${sh('sc', 5, 7, .38)}</defs>
<rect width="512" height="512" fill="url(#bg)"/>
<g transform="translate(2 10) scale(.97)">
${card(262, 206, 44, 'blu', 316, 278, 44)}${card(268, 210, 45, 'pur', 303, 256, 27)}${card(280, 220, 46, 'red', 280, 230, 10)}
<g transform="translate(230 272) rotate(-7)">
<g filter="url(#sb)"><rect x="-149" y="-103" width="298" height="234" rx="50" fill="#bdb39d"/>${box(298, 234, 50, 'pap', .7)}</g>
<text x="-12" y="34" text-anchor="middle" font-size="164" letter-spacing="-5" fill="#161412" font-family="Bricolage Grotesque" font-weight="800" style="font-variation-settings:'opsz' 96">Aa</text>
<path transform="translate(-6 77) scale(.9)" d="M-109 9C-47 -7 19 -9 109 -1C55 2 25 9 3 20" fill="none" stroke="url(#ink)" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="112" cy="-80" r="19" fill="url(#ink)"/></g></g></svg>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.setContent(`<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&display=block" rel="stylesheet"><style>body{margin:0;background:transparent}#i{overflow:hidden}svg{display:block;width:100%;height:100%}</style><div id="i">${SVG}</div>`);
  const ok = await p.evaluate(async () => (await document.fonts.load("800 40px 'Bricolage Grotesque'", 'Aa')).length);
  if (!ok){ console.error('A fonte não carregou: nada foi gravado.'); await b.close(); process.exit(1); }
  for (const [nome, n, r] of [['icon-leque-192', 192, .225], ['icon-leque-512', 512, .225], ['icon-leque-mask-192', 192, 0], ['icon-leque-mask-512', 512, 0], ['icon-leque-180', 180, 0]]){
    await p.setViewportSize({width: n, height: n});
    await p.evaluate(([n, r]) => { const s = document.getElementById('i').style; s.width = s.height = n + 'px'; s.borderRadius = n * r + 'px'; }, [n, r]);
    await p.screenshot({path: path.join(__dirname, '..', nome + '.png'), omitBackground: true});
  }
  await b.close();
})();
