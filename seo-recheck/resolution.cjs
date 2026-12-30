const fs=require("fs"), checks=require("./verified.json"), rows=require("./live-missing.json"), reasons={...require("./source-status.json"),...require("./reasons.json")},redirects=require("../dailymattr/lib/story-redirects.json")
const csv=[["Original URL","Production HTTP before deployment","Outcome in local build","Destination or reason"]]
for(const u of require("./missing.json")){
 const p=new URL(u).pathname,s=rows.find(x=>x.u===u).status
 const id=p.includes("/news/")?p.split("-").pop():p.slice(-36)
 const redirect=checks.find(x=>x.ok&&x.name===p&&x.detail?.[0]===308)
 const restored=checks.some(x=>x.ok&&x.name==="restored "+p)
 const topic=p.includes("/topic/")&&checks.some(x=>x.ok&&x.name==="archived topic")
 const result=s==="200"?["Already available",u]:redirect?["308 redirect",new URL(redirect.detail[1],"https://www.dailymattr.com").href]:restored?["Restored story","Existing Pix cover"]:topic?["Restored topic","Direct published topic lookup"]:["No redirect",reasons[id]||"No equivalent destination verified"]
 csv.push([u,s,...result])
}
console.log(Object.entries(Object.groupBy(csv.slice(1),x=>x[2])).map(([k,v])=>[k,v.length]))
fs.writeFileSync("404-resolution.csv",csv.map(row=>row.map(x=>'"'+x.replaceAll('"','""')+'"').join(",")).join("\r\n"))
