let fs=require("fs"),a=require("./missing.json"),urls=[...new Set(fs.readdirSync(".").filter(x=>x.endsWith(".xml")).flatMap(x=>Array.from(fs.readFileSync(x,"utf8").matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1])))],title=x=>x.split("/").pop().replace(/-([0-9a-f-]{36}|\d+)$/,""),pairs=a.filter(x=>/\/news(-studio)?\//.test(x)).map(u=>[u,...urls.filter(v=>title(v)==title(u))]).filter(x=>x.length>1)
console.log(pairs.length,pairs.filter(p=>p.length>2).length,pairs.filter(p=>p[0].includes('/news/')).length)
for(let p of pairs)console.log(title(p[0]),p[1].split('/')[3])
fs.writeFileSync('matches.json',JSON.stringify(pairs))
