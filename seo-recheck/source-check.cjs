const fs=require('fs')
const {Pool}=require('../dailymattr/node_modules/pg')
const raw=fs.readFileSync('../dailymattr/lib/news-studio.ts','utf8')
const host=process.env.NEWS_STUDIO_SUPABASE_URL || raw.match(/SUPABASE_URL \|\| "([^"]+)"/)[1]
const key=process.env.NEWS_STUDIO_SUPABASE_ANON_KEY || raw.match(/SUPABASE_ANON_KEY \|\|\s*"([^"]+)"/)[1]
const list=require('./live-missing.json').filter(x=>x.status==='404')
async function check(){
 const studio=list.filter(x=>x.u.includes('/news-studio/')&&!x.u.includes('/topic/')).map(x=>x.u.slice(-36))
 const news=list.filter(x=>x.u.includes('/news/')).map(x=>x.u.split('-').pop())
 const results={}
 for(let i=0;i<studio.length;i+=60){
   const ids=studio.slice(i,i+60)
   const res=await fetch(host+'/rest/v1/public_articles_feed?select=id,status&id=in.('+ids.join(',')+')&status=in.(summarized,approved,sent)',{headers:{apikey:key,Authorization:'Bearer '+key}})
   if(!res.ok)throw Error('feed '+res.status)
   const found=new Set((await res.json()).map(x=>x.id))
   ids.forEach(id=>results[id]=found.has(id)?'Public row, check visibility and text':'Absent from public feed')
 }
 for(const [url,sql,ids] of [
 [process.env.PIX_DATABASE_URL,'select published_id as id from pix_posts where published_id=any($1::text[])',news],
 [process.env.DATABASE_URL,'select published_id as id from news_visibility where not show_on_website and published_id=any($1::text[])',news],
 [process.env.DATABASE_URL,'select post_id as id from news_studio_visibility where not show_on_website and post_id=any($1::uuid[])',studio]]){
   if(!url)continue
   const pool=new Pool({connectionString:url,max:1})
   try{
     const {rows}=await pool.query(sql,[ids])
     if(sql.includes('pix_posts'))ids.forEach(id=>results[id]='Absent from public feed')
     rows.forEach(({id})=>results[id]=sql.includes('pix_posts')?'Public row, check visibility and text':'Hidden by CMS')
   }finally{await pool.end()}
 }
 fs.writeFileSync('source-status.json',JSON.stringify(results))
 console.log(Object.entries(Object.groupBy(Object.values(results),x=>x)).map(([k,v])=>[k,v.length]))
}
check().catch(e=>{console.error(e.message);process.exitCode=1})
