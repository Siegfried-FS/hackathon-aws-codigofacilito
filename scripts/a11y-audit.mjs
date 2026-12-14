// Accessibility audit (axe-core, WCAG 2 A and AA) of the live site: home, about, a room and the games.
//   npm i --no-save playwright axe-core && npx playwright install chromium
//   node scripts/a11y-audit.mjs            # dark palette
//   CLARO=1 node scripts/a11y-audit.mjs    # light palette
// bypassCSP lets the test browser inject axe; the site itself keeps its CSP.
import { chromium } from 'playwright'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const axe = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'),'utf8');
const BASE=process.env.BASE||'https://main.dxvgwnj4b88fe.amplifyapp.com';
const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1440,height:900},bypassCSP:true});
if (process.env.LOCALWEB) { const root=process.env.LOCALWEB; const path=await import('node:path');
  await ctx.route(BASE+'/**', async (r)=>{ const u=new URL(r.request().url()); const f=path.join(root,u.pathname);
    if ((u.pathname.startsWith('/css/')||u.pathname.startsWith('/js/')) && fs.existsSync(f)) return r.fulfill({body:fs.readFileSync(f),contentType:u.pathname.endsWith('.css')?'text/css':'application/javascript'}); return r.continue(); }); }
if (process.env.CLARO) await ctx.addInitScript(()=>localStorage.setItem('arcade-theme','claro'));
const p=await ctx.newPage(); const out={};
async function scan(name){ await p.addScriptTag({content:axe}); const r=await p.evaluate(async()=>await axe.run(document,{runOnly:['wcag2a','wcag2aa']}));
  out[name]=r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,help:v.help,ex:v.nodes.slice(0,4).map(x=>x.target.join(' ')+' :: '+(x.failureSummary||'').split('\n').slice(1,2).join(''))})); }
await p.goto(BASE+'/#/'); await p.waitForTimeout(2500); await scan('inicio');
await p.goto(BASE+'/#/acerca'); await p.waitForTimeout(2000); await scan('acerca');
await p.goto(BASE+'/#/'); await p.waitForSelector('#nick'); await p.fill('#nick','Axe'); await p.click('button[type=submit]:has-text("Crear sala")'); await p.waitForURL(/sala/); await p.waitForTimeout(3000);
await scan('sala');
await p.click('button:has-text("Repartir tableros e iniciar")').catch(()=>{}); await p.waitForTimeout(2500); await p.click('button:has-text("Cantar carta")').catch(()=>{}); await p.waitForTimeout(2000); await scan('loteria');
for (const g of ['Pirinola','Deploy']) { await p.click(`.host-game:has-text("${g}")`).catch(()=>{}); await p.waitForTimeout(1500); await p.click('button:has-text("Iniciar partida")').catch(()=>{}); await p.waitForTimeout(2000); await scan(g); }
fs.writeFileSync(process.env.OUT||'/tmp/axe.json',JSON.stringify(out,null,1));
for (const [k,v] of Object.entries(out)) { console.log('==',k, v.length,'reglas'); for (const x of v) console.log(`  ${x.impact} ${x.id} (${x.n}) ${x.help}\n     ${x.ex.join('\n     ')}`.slice(0,700)); }
await b.close();
