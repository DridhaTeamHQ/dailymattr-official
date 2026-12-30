const fs = require("node:fs")
const {spawn} = require("node:child_process")
const root = "http://127.0.0.1:38621"
const site = "https://www.dailymattr.com"
const pages = require("../dailymattr/lib/story-redirects.json")
const links = s => Array.from(s.matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1].slice(site.length))
const checks = []
function record(name, ok, detail) {
  checks.push({name, ok: !!ok, detail})
  if(!ok) console.log("FAIL",name,detail)
}
async function get(path) {
  const res = await fetch(root+path,{redirect:"manual",signal:AbortSignal.timeout(60000)})
  const body = await res.text()
  record(path,res.status===200&&!/name="robots" content="[^"]*noindex/.test(body),res.status)
  return body
}
async function main(){
  for(let n=0;n<60;n++){
    try {await fetch(root+"/robots.txt");break} catch {await new Promise(resolve=>setTimeout(resolve,500))}
  }
  for(const [from,to] of Object.entries({...pages,"/nia/ask/":"/nia","/author/dailymattr-editorial-team/":"/benchmark#behind-the-headlines","/editorialguidelines/":"/benchmark#editorial-principles","/explainers/":"/formats/qix","/opengraph-image":"/assets/og-default.jpg"})){
    const res=await fetch(root+from,{redirect:"manual"})
    const location=res.headers.get("location")
    record(from,res.status===308&&location&&new URL(location,root).href===root+to,[res.status,location])
    await res.body?.cancel()
  }
  const robots=await get("/robots.txt")
  record("robots main",robots.includes("Sitemap: "+site+"/sitemap.xml"))
  const home=await get("/"), qix=await get("/formats/qix")
  const index=links(await get("/sitemap.xml"))
  const inventory={}
  for(const path of [...index,"/news/sitemap-index.xml"]){
    const xml=await get(path)
    fs.writeFileSync("local-"+path.slice(1).replaceAll("/","_"),xml)
    const list=inventory[path]=links(xml)
    record("entries "+path,list.length>0&&new Set(list).size===list.length,list.length)
    if(path==="/watch/sitemap.xml")for(const url of list){
      const page=await get(url)
      record("watch "+url,(page.match(/<video\b/g)||[]).length===1&&page.includes('"@type":"VideoObject"')&&page.includes('rel="canonical" href="'+site+url+'"'))
      record("linked "+url,[home,qix].some(s=>s.includes('href="'+url+'"')))
    }
  }
  const monthly=new Set(Object.entries(inventory).filter(([k])=>/sitemap-\d/.test(k)).flatMap(([,v])=>v))
  const old=new Set(require("./missing.json").map(u=>new URL(u).pathname))
  const returned=[...monthly].filter(u=>old.has(u))
  console.log("Recovered stories", returned)
  for(const url of returned){
    const page=await get(url)
    record("restored "+url,page.includes("NewsArticle")&&page.includes('rel="canonical" href="'+site+url+'"')&&page.includes("pix-media"))
  }
  const before=new Set(require("node:fs").readdirSync(".").filter(x=>/^news_sitemap-2026-\d+.xml$/.test(x)).flatMap(x=>links(fs.readFileSync(x,"utf8"))))
  console.log("New regular stories in XML", [...monthly].filter(u=>!before.has(u)).length)
  const watch=inventory["/watch/sitemap.xml"]
  record("video inventory",watch.length===8,watch.length)
  const all=new Set(Object.values(inventory).flat())
  record("all redirect destinations in sitemaps",Object.values(pages).every(x=>all.has(x)),Object.values(pages).filter(x=>!all.has(x)))
  const recent=inventory["/news/sitemap.xml"]
  record("recent in monthly",recent.every(x=>monthly.has(x)),recent.filter(x=>!monthly.has(x)))
  const day=await get("/news/day/2026-12-13")
  record("original archive",!day.includes('id="studio-archive"'))
  record("original interview layout",!home.includes('aria-label="Watch reader interviews"') &&
    [...home.matchAll(/<a [^>]*href="\/watch\/[^"]+"[^>]*>[^<]+<\/a>/g)].length===3)
  const studio=await get(inventory["/news-studio/sitemap.xml"].find(x=>x.includes("87c76b40-")))
  const urls=Array.from(studio.matchAll(/<a [^>]*href="(\/news-studio\/[^"]+)"/g),m=>m[1])
  record("five Up next links",new Set(urls).size===5,urls)
  record("studio section links to news",/<p [^>]*uppercase[^>]*><a [^>]*href="\/news[\/"]/.test(studio))
  let linked=false
  for(const path of recent.slice(0,8)){
    const article=await get(path)
    if(article.includes('href="/news-studio?section=')&&!article.includes('coverage from News Studio')){linked=true;break}
  }
  record("news category links to studio",linked)
  for(const url of ["/news?page=2","/news-studio?page=2"])record("next link "+url,(await get(url)).includes("page=3"))
  const oldTopic=require("./missing.json").find(u=>u.includes("/topic/"))
  const resp=await fetch(root+new URL(oldTopic).pathname,{redirect:"manual"})
  console.log("Archived topic response",resp.status)
  record("archived topic",resp.status===200,resp.status)
  await resp.body?.cancel()
  console.log("Passed",checks.filter(x=>x.ok).length,"of",checks.length)
  if(checks.some(x=>!x.ok))process.exitCode=1
}
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p","38621"],{cwd:"../dailymattr",windowsHide:true,stdio:"inherit"})
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
  fs.writeFileSync("verified.json",JSON.stringify(checks,null,2))
  server.kill()
})
