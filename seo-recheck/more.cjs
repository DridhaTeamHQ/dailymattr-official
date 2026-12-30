const fs=require("fs"),a=require("./live-missing.json"),m=require("../dailymattr/lib/story-redirects.json")
const urls=Array.from(fs.readFileSync("local-news-studio_sitemap.xml","utf8").matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1]),slug=x=>x.replace(/-([0-9a-f-]{36}|\d+)$/,""),d=Object.groupBy(urls,slug)
const pairs=a.filter(x=>!m[new URL(x.u).pathname]&&x.status==="404"&&d[slug(x.u)]?.length===1).map(x=>[x.u,d[slug(x.u)][0]])
console.log(pairs.length);fs.writeFileSync("more.json",JSON.stringify(pairs))
