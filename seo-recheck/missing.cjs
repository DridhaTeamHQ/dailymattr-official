const fs=require('fs'),{promisify}=require('util'),run=promisify(require('child_process').execFile)
const base='https://www.dailymattr.com',xml=f=>fs.readFileSync(f+'.xml','utf8'),values=(s,t)=>Array.from(s.matchAll(new RegExp('<'+t+'>(.*?)</'+t+'>','gs')),m=>m[1].replaceAll('&amp;','&')),loc=f=>values(xml(f),'loc')
const queue=new Map(), add=(u,k)=>{if(u?.startsWith(base+'/')||u==='https://public.dailymattr.com/')queue.set(u,k)}
const all=[],monthly=[]
for(const f of fs.readdirSync('.').filter(x=>x.endsWith('.xml'))){
 let a=loc(f.slice(0,-4));console.log(f,a.length,new Set(a).size)
 if(!a[0]?.endsWith('.xml'))all.push(...a)
 if(f.includes('2026'))monthly.push(...a)
}
console.log(all.length,new Set(all).size,monthly.length,new Set(monthly).size,loc('news_sitemap').filter(u=>!monthly.includes(u)).length)
const studio=loc('news-studio_sitemap').filter(x=>!x.includes('/topic/')&&x!==base+'/news-studio')
console.log('studio',studio.length)
for(let p of ['/','/formats/qix','/formats/pix','/news','/news?page=2','/news-studio','/news-studio?page=2','/news/day/2026-11-02'])add(base+p,'hub')
for(let [t,k] of [['loc','watch'],['video:content_loc','mp4'],['video:thumbnail_loc','poster']])values(xml('watch_sitemap'),t).forEach(u=>add(u,k))
for(let a of [studio,...[8,9,10,11,12].map(i=>loc('news_sitemap-2026-'+String(i).padStart(2,'0')))])for(let i of a===studio?[0,1,2,.1,.2,.3,.4,.5,.6,.7,.8,.9,-1]:[0,.25,.5,.75,-1])add(a.at(i>0&&i<1?Math.floor(i*a.length):i),a===studio?'studio':'article')
loc('sitemap-pages').forEach(u=>{if(!queue.has(u))add(u,'static')})
queue.clear();require('./missing.json').forEach(u=>add(u,'missing'));const results=[]
async function check([u,k]){
 try{
 let media=['mp4','poster','image'].includes(k)
 let {stdout:s}=await run('curl.exe',['-sS','--compressed','-m','24','--retry','1','-L','-D','-',...(media?['-r','0-100','-o','NUL']:[]),u],{maxBuffer:15000000,windowsHide:true})
 let h=s.split('\r\n\r\n').filter(x=>x.startsWith('HTTP/')).at(-1),b=s.slice(h.length+4),tags=[...b.matchAll(/<script[^>]+application\/ld\+json[^>]*>(.*?)<\/script>/gs)].map(m=>JSON.parse(m[1])).flatMap(x=>x['@graph']||x)
 let links=[...new Set(Array.from(b.matchAll(/<a [^>]*?href="(.*?)"/gs),m=>m[1]))],article=tags.find(x=>x['@type']==='NewsArticle'),v=tags.find(x=>x['@type']==='VideoObject')
 if(false)for(let img of [article.image].flat())add(img?.url||img,'image')
 let r={k,u,status:h.split(' ')[1],type:h.match(/content-type: (.*)/i)?.[1],xr:h.match(/x-robots-tag: (.*)/i)?.[1],canonical:b.match(/rel="canonical" href="([^"]+)/)?.[1],robots:b.match(/name="robots" content="([^"]+)/)?.[1],h1:(b.match(/<h1[ >]/g)||[]).length,video:(b.match(/<video[ >]/g)||[]).length,v,words:article?.articleBody?.split(/\s+/).length,news:links.filter(x=>x.startsWith('/news/')).length,studio:links.filter(x=>x.startsWith('/news-studio/')).length,watch:links.filter(x=>x.startsWith('/watch/')),pages:links.filter(x=>x.includes('page=')).slice(0,8)}
 results.push(r)
 }catch(e){results.push({k,u,error:e.message.slice(0,150)})}
 fs.writeFileSync('live-missing.json',JSON.stringify(results,null,2))
}
const it=queue.entries();Promise.all(Array.from({length:4},async()=>{for(let row of it)await check(row)})).then(()=>console.log(results.length))

