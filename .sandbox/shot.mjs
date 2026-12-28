import puppeteer from 'puppeteer-core';
import fs from 'fs';
import {execSync} from 'child_process';
const OUT=process.env.OUT, B='http://127.0.0.1:8000';
fs.mkdirSync(OUT,{recursive:true});
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:true});
const p=await b.newPage(); await p.setViewport({width:1280,height:900});
await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'light'}]);
const go=u=>p.goto(B+u,{waitUntil:'networkidle2',timeout:90000});
const submit=async()=>{await Promise.all([p.waitForNavigation({waitUntil:'networkidle2',timeout:90000}).catch(e=>console.log('nav',e.message)),p.evaluate(()=>{const f=[...document.forms].find(f=>f.querySelector('input[type=password],input[name$="[name]"]'));(f.querySelector('[type=submit]')||f).click?.()})]);};
try{
 await go('/login'); await p.screenshot({path:OUT+'/0-login.png'});
 await p.type('input[type=email],input[name="_username"],input[name="_email"]','test@example.com'); await p.type('input[type=password]','Passw0rd!Test'); await submit();
 console.log('after login',p.url()); await p.screenshot({path:OUT+'/1-after.png'});
 if(await p.$('input[name$="[name]"]')){
  await p.type('input[name$="[name]"]','Acme Ltd');
  await p.evaluate(()=>{for(const [k,v] of [['country','US'],['currency','USD']]){const s=document.querySelector('select[name$="['+k+']"]');if(!s)continue;if(s.tomselect)s.tomselect.setValue(v);else{s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));}}});
  await submit(); console.log('after company',p.url()); await p.screenshot({path:OUT+'/2-company.png'});
 }
 try{console.log(execSync('bin/console solidinvoice:dummy-data:load',{cwd:process.env.GITHUB_WORKSPACE}).toString())}catch(e){console.log('dummy failed',String(e.stdout).slice(-1500))}
 const pages={clients:'/clients/',invoices:'/invoices/',recurring:'/invoices/recurring',quotes:'/quotes/',products:'/products/',tax:'/tax/rates',users:'/users',customfields:'/settings/custom-fields',dashboard:'/',settings:'/settings',profile:'/profile',profileedit:'/profile/edit',apikeys:'/profile/api',payments:'/payments/methods',addclient:'/clients/add',receipts:'/invoices/receipts'};
 const res=[];
 const probe=()=>p.evaluate(()=>{const r=e=>{if(!e)return null;const x=e.getBoundingClientRect();return {x:Math.round(x.x),y:Math.round(x.y),w:Math.round(x.width),h:Math.round(x.height)}};const h2=document.querySelector('.page-header h2.page-title');const btn=document.querySelector('.page-header a.btn-primary');return {title:document.title.replace(/\s+/g,' '),rawTitle:document.querySelector('title').textContent,h2:h2&&h2.innerText,h2rect:r(h2),btn:btn&&btn.innerText.trim(),btnRect:r(btn),btnInsideH2:!!(h2&&btn&&h2.contains(btn)),btnInActions:!!(btn&&btn.closest('.btn-list')),container:r(document.querySelector('.page-header > div')),headings:[...document.querySelectorAll('.page-header h1,.page-header h2')].map(e=>e.tagName),overflow:document.documentElement.scrollWidth>innerWidth,h2html:h2&&h2.outerHTML.replace(/<svg[\s\S]*?<\/svg>/g,'<svg/>').replace(/\s+/g,' ')}});
 const visit=async(n,u)=>{for(const w of [1280,390]){await p.setViewport({width:w,height:w===390?844:900});const resp=await go(u);const o={page:n,w,status:resp.status(),url:p.url(),...await probe()};res.push(o);console.log(JSON.stringify(o));await p.screenshot({path:OUT+'/'+n+'-'+w+'.png'});if(w===1280){const f=[];const wk=x=>{if(x.role==='heading')f.push(x.level+': '+x.name);(x.children||[]).forEach(wk)};wk(await p.accessibility.snapshot());o.a11y=f.slice(0,4);}}};console.log('chrome',await b.version());
 for(const [n,u] of Object.entries(pages)) await visit(n,u);
 await p.setViewport({width:1280,height:900});
 for(const [n,u,s] of [['clientview','/clients/','/clients/view/'],['invoiceview','/invoices/','/invoices/view/'],['quoteview','/quotes/','/quotes/view/'],['recurringview','/invoices/recurring','/invoices/recurring/view/']]){await go(u);const h=await p.evaluate(s=>document.querySelector('a[href*="'+s+'"]')?.getAttribute('href'),s);console.log(n,h);if(h)await visit(n,new URL(h,B).pathname);}
 fs.writeFileSync(OUT+'/result.json',JSON.stringify(res,null,1));
}catch(e){console.log(e);await p.screenshot({path:OUT+'/error.png'});process.exitCode=1}
await b.close();
