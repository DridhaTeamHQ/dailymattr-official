const {Pool}=require('../dailymattr/node_modules/pg')
const ids=Object.entries(require('./source-status.json')).filter(([,v])=>v.startsWith('Public')).map(([k])=>k)
async function main(){
 const pix=new Pool({connectionString:process.env.PIX_DATABASE_URL}),cms=new Pool({connectionString:process.env.DATABASE_URL})
 try{
 const {rows}=await pix.query("select id,published_id, published_at<=now() as published,headline ~ '[[:alnum:]]' as headline,main_image_url ~ '^https?://' as image,(detail_body ~ '[[:alnum:]]' or summary ~ '[[:alnum:]]') as body from pix_posts where published_id=any($1::text[])",[ids])
 const hidden=(await cms.query('select post_id from news_visibility where not show_on_website and post_id=any($1::uuid[])',[rows.map(x=>x.id)])).rows.map(x=>x.post_id)
 const reasons=Object.fromEntries(rows.map(({id,published_id,...flags})=>[published_id,hidden.includes(id)?'Hidden by CMS':Object.entries(flags).filter(([k,v])=>!v).map(([k])=>'Missing '+k).join(', ')||'Recheck page']))
 console.log(reasons);require('fs').writeFileSync('reasons.json',JSON.stringify(reasons))
 }finally{await pix.end();await cms.end()}
}
main().catch(e=>console.log(e.message))
