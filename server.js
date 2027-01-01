const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {DatabaseSync}=require('node:sqlite');
const PORT=process.env.PORT||8790, ROOT=__dirname;
fs.mkdirSync(path.join(ROOT,'data'),{recursive:true});
const db=new DatabaseSync(path.join(ROOT,'data','marketplace.db'));
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS countries(code TEXT PRIMARY KEY,name TEXT,currency TEXT,enabled INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY,name TEXT,icon TEXT);
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT);
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,phone TEXT,name TEXT,country TEXT,role TEXT,pass TEXT,salt TEXT,created TEXT);
CREATE TABLE IF NOT EXISTS sellers(id INTEGER PRIMARY KEY,user_id INTEGER,company TEXT,display TEXT,country TEXT,biz_type TEXT,reg_no TEXT,factory TEXT,warehouse TEXT,trade_license TEXT,tax_id TEXT,ie_license TEXT,documents TEXT,verification TEXT DEFAULT 'pending',domestic INTEGER DEFAULT 1,international INTEGER DEFAULT 1,destinations TEXT DEFAULT '[]',wallet REAL DEFAULT 0);
CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,seller_id INTEGER,name TEXT,category TEXT,price REAL,currency TEXT,moq INTEGER,stock INTEGER,origin TEXT,ship_from TEXT,description TEXT,specs TEXT,image TEXT,rating REAL DEFAULT 4.5,reviews INTEGER DEFAULT 0,approved INTEGER DEFAULT 1,sample INTEGER DEFAULT 0,created TEXT);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,buyer_id INTEGER,seller_id INTEGER,buyer_country TEXT,address TEXT,shop_address TEXT,payment_method TEXT,payment_status TEXT DEFAULT 'pending_manual',status TEXT DEFAULT 'pending',subtotal REAL,shipping REAL,tax REAL,commission REAL,seller_amount REAL,total REAL,tracking TEXT,created TEXT);
CREATE TABLE IF NOT EXISTS order_items(id INTEGER PRIMARY KEY,order_id INTEGER,product_id INTEGER,name TEXT,qty INTEGER,price REAL);
CREATE TABLE IF NOT EXISTS payouts(id INTEGER PRIMARY KEY,seller_id INTEGER,amount REAL,method TEXT,status TEXT DEFAULT 'pending',created TEXT);
CREATE TABLE IF NOT EXISTS quotations(id INTEGER PRIMARY KEY,buyer_id INTEGER,product_id INTEGER,qty INTEGER,message TEXT,status TEXT DEFAULT 'open',created TEXT);
CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY,buyer_id INTEGER,product_id INTEGER,rating INTEGER,text TEXT,created TEXT);
CREATE TABLE IF NOT EXISTS disputes(id INTEGER PRIMARY KEY,order_id INTEGER,reason TEXT,status TEXT DEFAULT 'open',created TEXT);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,actor TEXT,action TEXT,created TEXT);`);
for(const [t,c,d] of [['products','destinations',"TEXT DEFAULT '[]'"],['sellers','experience_years','INTEGER DEFAULT 0'],['sellers','response_hours','REAL DEFAULT 24']]){
 try{db.exec(`ALTER TABLE ${t} ADD COLUMN ${c} ${d}`)}catch(e){}}
const now=()=>new Date().toISOString();
const hash=(p,s)=>crypto.createHash('sha256').update(s+p).digest('hex');
function user(email,phone,name,country,role,pass){const s=crypto.randomBytes(8).toString('hex');
 const r=db.prepare('INSERT OR IGNORE INTO users(email,phone,name,country,role,pass,salt,created) VALUES(?,?,?,?,?,?,?,?)').run(email,phone,name,country,role,hash(pass,s),s,now());
 return r.lastInsertRowid||db.prepare('SELECT id FROM users WHERE email=?').get(email).id;}
function seed(){
 if(db.prepare('SELECT COUNT(*) c FROM countries').get().c)return;
 const C=[['BD','Bangladesh','BDT'],['IN','India','INR'],['CN','China','CNY'],['AE','UAE','AED'],['US','USA','USD'],['GB','United Kingdom','GBP'],['NP','Nepal','NPR'],['PK','Pakistan','PKR'],['TR','Türkiye','TRY'],['VN','Vietnam','VND']];
 C.forEach(c=>db.prepare('INSERT INTO countries VALUES(?,?,?,1)').run(...c));
 [['Textiles & Garments','👕'],['Electronics','🔌'],['Agriculture & Food','🌾'],['Machinery','⚙️'],['Home & Living','🏠'],['Beauty & Health','🧴'],['Building Materials','🧱'],['Packaging','📦']].forEach(c=>db.prepare('INSERT INTO categories(name,icon) VALUES(?,?)').run(...c));
 db.prepare("INSERT INTO settings VALUES('commission','5')").run();
 if(process.env.OWNER_EMAIL&&process.env.OWNER_PASSWORD)user(process.env.OWNER_EMAIL,'','Marketplace Owner','BD','admin',process.env.OWNER_PASSWORD);
}
seed();
const sessions=new Map();
const all=(q,...a)=>db.prepare(q).all(...a), one=(q,...a)=>db.prepare(q).get(...a), run=(q,...a)=>db.prepare(q).run(...a);
function sellerOf(uid){return one('SELECT * FROM sellers WHERE user_id=?',uid)}
function serviceScore(s){if(!s)return{score:0,breakdown:{}};
 const rev=one('SELECT AVG(r.rating) a,COUNT(*) c FROM reviews r JOIN products p ON p.id=r.product_id WHERE p.seller_id=?',s.id);
 const ord=all('SELECT status FROM orders WHERE seller_id=?',s.id);
 const done=ord.filter(o=>o.status==='completed').length, canc=ord.filter(o=>o.status==='cancelled').length;
 const rating=rev.c?+(rev.a/5*30).toFixed(1):0;
 const fulfilment=ord.length?+(done/ord.length*20).toFixed(1):0;
 const verified=s.verification==='verified'?15:0;
 const sales=Math.min(15,done*1.5);
 const experience=Math.min(10,(s.experience_years||0));
 const reviews=Math.min(10,(rev.c||0));
 const breakdown={rating,fulfilment,verified,sales,experience,reviews};
 return{score:Math.round(Object.values(breakdown).reduce((a,b)=>a+b,0)),breakdown,completed:done,cancelled:canc,reviewCount:rev.c||0,avgRating:rev.a?+rev.a.toFixed(2):null};}
function rankedSellers(){const rows=all('SELECT * FROM sellers').map(s=>({...s,...serviceScore(s)}));
 rows.sort((a,b)=>b.score-a.score);rows.forEach((r,i)=>r.serviceRank=i+1);return rows;}
function pubProduct(p){const s=one('SELECT * FROM sellers WHERE id=?',p.seller_id);return {...p,seller_name:s?s.display:'',seller_country:s?s.country:'',verified:s?s.verification:'',destinations:JSON.parse(p.destinations&&p.destinations!=='[]'?p.destinations:(s?s.destinations||'[]':'[]')),serviceScore:s?serviceScore(s).score:0,serviceRank:s?(rankedSellers().find(r=>r.id===s.id)||{}).serviceRank:null,scoreBreakdown:s?serviceScore(s).breakdown:{},domestic:s?s.domestic:0,international:s?s.international:0}}
function auth(req){const t=(req.headers.authorization||'').replace('Bearer ','');const uid=sessions.get(t);return uid?one('SELECT id,email,phone,name,country,role FROM users WHERE id=?',uid):null}
function send(res,code,obj,type='application/json'){const b=type==='application/json'?JSON.stringify(obj):obj;res.writeHead(code,{'Content-Type':type});res.end(b)}
const body=req=>new Promise(r=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>{try{r(JSON.parse(d||'{}'))}catch{r({})}})});
const commission=()=>parseFloat(one("SELECT v FROM settings WHERE k='commission'").v||5);

const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://x'),p=u.pathname;
 try{
 if(p.startsWith('/api/')){
  const me=auth(req);
  if(p==='/api/meta')return send(res,200,{countries:all('SELECT * FROM countries'),categories:all('SELECT * FROM categories'),commission:commission(),
   payments:[['bKash','BD'],['Nagad','BD'],['Rocket','BD'],['Visa / Mastercard','Global'],['PayPal','Where available'],['Bank Transfer','Global'],['Cash on Delivery','Where supported']].map(([name,region])=>({name,region,status:'NOT CONNECTED — provider credentials required'})),
   integrations:{otp:'NOT CONNECTED',shipping:'NOT CONNECTED (estimates only)',payments:'NOT CONNECTED'}});
  if(p==='/api/products'&&req.method==='GET'){
   let rows=all("SELECT p.* FROM products p JOIN sellers s ON s.id=p.seller_id WHERE p.approved=1 AND s.verification='verified'").map(pubProduct);const q=u.searchParams;
   const dest=q.get('destination');
   rows=rows.filter(x=>(!q.get('search')||x.name.toLowerCase().includes(q.get('search').toLowerCase()))&&(!q.get('category')||x.category===q.get('category'))
    &&(!q.get('sellerCountry')||x.seller_country===q.get('sellerCountry'))&&(!q.get('maxPrice')||x.price<=+q.get('maxPrice'))
    &&(!q.get('moq')||x.moq<=+q.get('moq'))&&(!q.get('verified')||x.verified==='verified')
    &&(!dest||x.destinations.includes(dest)));
   rows.sort((a,b)=>b.serviceScore-a.serviceScore); if(q.get('sort')==='price')rows.sort((a,b)=>a.price-b.price); if(q.get('sort')==='rating')rows.sort((a,b)=>b.rating-a.rating);
   return send(res,200,rows);}
  let m=p.match(/^\/api\/products\/(\d+)$/);
  if(m&&req.method==='GET'){const pr=one('SELECT * FROM products WHERE id=?',+m[1]);return pr?send(res,200,{...pubProduct(pr),reviews_list:all('SELECT r.*,u.name FROM reviews r JOIN users u ON u.id=r.buyer_id WHERE product_id=?',pr.id)}):send(res,404,{error:'not found'})}
  if(p==='/api/suppliers'){let rows=rankedSellers().map(s=>({...s,products:one('SELECT COUNT(*) c FROM products WHERE seller_id=? AND approved=1',s.id).c,destinations:JSON.parse(s.destinations||'[]')}));const c=u.searchParams.get('country');if(c)rows=rows.filter(r=>r.country===c);return send(res,200,rows);}
  m=p.match(/^\/api\/suppliers\/(\d+)$/);
  if(m){const s=one('SELECT * FROM sellers WHERE id=?',+m[1]);return s?send(res,200,{...s,products:all('SELECT * FROM products WHERE seller_id=? AND approved=1',s.id).map(pubProduct)}):send(res,404,{error:'not found'})}
  if(p==='/api/auth/register'&&req.method==='POST'){const b=await body(req);
   if(!b.email||!b.password||!b.name)return send(res,400,{error:'name, email, password required'});
   if(one('SELECT id FROM users WHERE email=?',b.email))return send(res,400,{error:'email already registered'});
   const role=b.role==='seller'?'seller':'buyer',uid=user(b.email,b.phone||'',b.name,b.country||'BD',role,b.password);
   if(role==='seller')run(`INSERT INTO sellers(user_id,company,display,country,biz_type,reg_no,factory,warehouse,trade_license,tax_id,ie_license,documents,verification,destinations)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,'pending',?)`,uid,b.company||b.name,b.company||b.name,b.country||'BD',b.biz_type||'Wholesaler',b.reg_no||'',b.factory||'',b.warehouse||'',b.trade_license||'',b.tax_id||'',b.ie_license||'',b.documents||'',JSON.stringify([...new Set([b.country||'BD',...(b.destinations||[])])]));
   const t=crypto.randomBytes(24).toString('hex');sessions.set(t,uid);
   return send(res,201,{token:t,user:one('SELECT id,email,name,country,role FROM users WHERE id=?',uid),note:'OTP verification NOT CONNECTED — phone OTP provider credentials required. Account created with password.'});}
  if(p==='/api/auth/login'&&req.method==='POST'){const b=await body(req);const usr=one('SELECT * FROM users WHERE email=?',b.email||'');
   if(!usr||usr.pass!==hash(b.password||'',usr.salt))return send(res,401,{error:'invalid email or password'});
   if(b.role&&usr.role!==b.role)return send(res,403,{error:'This account is a '+usr.role+' account. Please use the '+usr.role+' login.'});
   const t=crypto.randomBytes(24).toString('hex');sessions.set(t,usr.id);
   return send(res,200,{token:t,user:{id:usr.id,email:usr.email,name:usr.name,country:usr.country,role:usr.role}});}
  if(p==='/api/me'){if(!me)return send(res,401,{error:'login required'});return send(res,200,{user:me,seller:me.role==='seller'?sellerOf(me.id):null})}
  if(p==='/api/orders'&&req.method==='POST'){if(!me)return send(res,401,{error:'login required'});const b=await body(req);
   if(!b.items||!b.items.length)return send(res,400,{error:'cart is empty'});
   const groups={};
   for(const it of b.items){const pr=one('SELECT * FROM products WHERE id=?',it.productId);if(!pr)return send(res,400,{error:'product not found'});
    if(it.qty<pr.moq)return send(res,400,{error:pr.name+': minimum order '+pr.moq});
    if(it.qty>pr.stock)return send(res,400,{error:pr.name+': insufficient stock'});
    (groups[pr.seller_id]=groups[pr.seller_id]||[]).push({pr,qty:it.qty});}
   const created=[];
   for(const [sid,items] of Object.entries(groups)){const s=one('SELECT * FROM sellers WHERE id=?',+sid);
    const dest=b.country||me.country, domestic=dest===s.country;
    for(const i of items){const pd=JSON.parse(i.pr.destinations&&i.pr.destinations!=='[]'?i.pr.destinations:(s.destinations||'[]'));
     if(!pd.includes(dest))return send(res,400,{error:i.pr.name+' is not sold to '+dest+'. Selling countries: '+pd.join(', ')});}
    const sub=items.reduce((a,i)=>a+i.pr.price*i.qty,0), ship=+(domestic?Math.max(5,sub*0.02):Math.max(25,sub*0.08)).toFixed(2),
     tax=+(domestic?sub*0.05:sub*0.10).toFixed(2), comm=+(sub*commission()/100).toFixed(2);
    const oid=Number(run(`INSERT INTO orders(buyer_id,seller_id,buyer_country,address,shop_address,payment_method,subtotal,shipping,tax,commission,seller_amount,total,tracking,created)
     VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,me.id,+sid,dest,b.address||'',b.shop_address||'',b.payment_method||'Bank Transfer',sub,ship,tax,comm,+(sub-comm).toFixed(2),+(sub+ship+tax).toFixed(2),'TRK-'+Date.now()+'-'+sid,now()).lastInsertRowid);
    items.forEach(i=>{run('INSERT INTO order_items(order_id,product_id,name,qty,price) VALUES(?,?,?,?,?)',oid,i.pr.id,i.pr.name,i.qty,i.pr.price);
     run('UPDATE products SET stock=stock-? WHERE id=?',i.qty,i.pr.id);});
    created.push(one('SELECT * FROM orders WHERE id=?',oid));}
   return send(res,201,{orders:created,note:'Payment status pending_manual — no payment provider connected, no fake payment success.'});}
  if(p==='/api/my/orders'){if(!me)return send(res,401,{error:'login'});return send(res,200,all('SELECT o.*,s.display seller_name FROM orders o JOIN sellers s ON s.id=o.seller_id WHERE buyer_id=? ORDER BY o.id DESC',me.id).map(o=>({...o,items:all('SELECT * FROM order_items WHERE order_id=?',o.id)})))}
  if(p==='/api/quotations'&&req.method==='POST'){if(!me)return send(res,401,{error:'login'});const b=await body(req);
   run('INSERT INTO quotations(buyer_id,product_id,qty,message,created) VALUES(?,?,?,?,?)',me.id,b.productId,b.qty||1,b.message||'',now());return send(res,201,{ok:true})}
  if(p==='/api/reviews'&&req.method==='POST'){if(!me)return send(res,401,{error:'login'});const b=await body(req);
   run('INSERT INTO reviews(buyer_id,product_id,rating,text,created) VALUES(?,?,?,?,?)',me.id,b.productId,b.rating||5,b.text||'',now());return send(res,201,{ok:true})}
  // seller
  if(p.startsWith('/api/seller/')){if(!me||me.role!=='seller')return send(res,403,{error:'seller login required'});const s=sellerOf(me.id);
   if(p==='/api/seller/dashboard'){const o=all('SELECT * FROM orders WHERE seller_id=?',s.id);
    return send(res,200,{seller:s,orders:o.length,revenue:o.reduce((a,x)=>a+x.subtotal,0),pending:o.filter(x=>x.status==='pending').length,
     completed:o.filter(x=>x.status==='completed').length,cancelled:o.filter(x=>x.status==='cancelled').length,
     products:all('SELECT * FROM products WHERE seller_id=?',s.id),
     byCountry:all('SELECT buyer_country country,COUNT(*) orders,SUM(subtotal) sales FROM orders WHERE seller_id=? GROUP BY buyer_country',s.id),
     domestic:o.filter(x=>x.buyer_country===s.country).length,international:o.filter(x=>x.buyer_country!==s.country).length});}
   if(p==='/api/seller/orders')return send(res,200,all('SELECT o.*,u.name buyer_name FROM orders o JOIN users u ON u.id=o.buyer_id WHERE seller_id=? ORDER BY o.id DESC',s.id).map(o=>({...o,items:all('SELECT * FROM order_items WHERE order_id=?',o.id)})));
   m=p.match(/^\/api\/seller\/orders\/(\d+)$/);
   if(m&&req.method==='PATCH'){const b=await body(req);run('UPDATE orders SET status=? WHERE id=? AND seller_id=?',b.status,+m[1],s.id);
    if(b.status==='completed')run('UPDATE sellers SET wallet=wallet+(SELECT seller_amount FROM orders WHERE id=?) WHERE id=?',+m[1],s.id);
    return send(res,200,{ok:true})}
   if(p==='/api/seller/products'&&req.method==='POST'){const b=await body(req);
    if(!one('SELECT id FROM categories WHERE name=?',b.category))return send(res,400,{error:'choose a valid category'});
    const id=run(`INSERT INTO products(seller_id,name,category,price,currency,moq,stock,origin,ship_from,description,specs,image,approved,destinations,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
     s.id,b.name,b.category,+b.price||0,b.currency||'USD',+b.moq||1,+b.stock||0,s.country,s.country,b.description||'',b.specs||'',b.image||'📦',s.verification==='verified'?1:0,JSON.stringify(b.destinations&&b.destinations.length?b.destinations:[s.country]),now()).lastInsertRowid;
    return send(res,201,{id:Number(id),note:s.verification==='verified'?'published':'pending admin approval (seller not verified)'})}
   m=p.match(/^\/api\/seller\/products\/(\d+)$/);
   if(m&&req.method==='PUT'){const b=await body(req);run('UPDATE products SET name=?,category=?,price=?,moq=?,stock=?,description=?,destinations=? WHERE id=? AND seller_id=?',b.name,b.category,+b.price,+b.moq,+b.stock,b.description||'',JSON.stringify(b.destinations||[s.country]),+m[1],s.id);return send(res,200,{ok:true})}
   if(m&&req.method==='DELETE'){run('DELETE FROM products WHERE id=? AND seller_id=?',+m[1],s.id);return send(res,200,{ok:true})}
   if(p==='/api/seller/settings'&&req.method==='PUT'){const b=await body(req);
    run('UPDATE sellers SET domestic=?,international=?,destinations=? WHERE id=?',b.domestic?1:0,b.international?1:0,JSON.stringify(b.destinations||[]),s.id);run('UPDATE products SET destinations=? WHERE seller_id=?',JSON.stringify(b.destinations||[]),s.id);return send(res,200,{ok:true})}
   if(p==='/api/seller/payout'&&req.method==='POST'){const b=await body(req);
    if(+b.amount>s.wallet)return send(res,400,{error:'amount exceeds wallet balance'});
    run('INSERT INTO payouts(seller_id,amount,method,created) VALUES(?,?,?,?)',s.id,+b.amount,b.method||'Bank Transfer',now());
    run('UPDATE sellers SET wallet=wallet-? WHERE id=?',+b.amount,s.id);return send(res,201,{ok:true,status:'pending admin approval'})}
   if(p==='/api/seller/quotations')return send(res,200,all('SELECT q.*,p.name,u.name buyer FROM quotations q JOIN products p ON p.id=q.product_id JOIN users u ON u.id=q.buyer_id WHERE p.seller_id=?',s.id));
  }
  // admin
  if(p.startsWith('/api/admin/')){if(!me||me.role!=='admin')return send(res,403,{error:'admin login required'});
   if(p==='/api/admin/dashboard'){const o=all('SELECT * FROM orders');
    return send(res,200,{sales:o.reduce((a,x)=>a+x.total,0),commission:o.reduce((a,x)=>a+x.commission,0),
     buyers:one("SELECT COUNT(*) c FROM users WHERE role='buyer'").c,sellers:one('SELECT COUNT(*) c FROM sellers').c,
     verified:one("SELECT COUNT(*) c FROM sellers WHERE verification='verified'").c,products:one('SELECT COUNT(*) c FROM products').c,orders:o.length,
     bySellerCountry:all('SELECT s.country,COUNT(o.id) orders,COALESCE(SUM(o.total),0) sales FROM sellers s LEFT JOIN orders o ON o.seller_id=s.id GROUP BY s.country'),
     byBuyerCountry:all('SELECT buyer_country country,COUNT(*) orders,SUM(total) sales FROM orders GROUP BY buyer_country'),
     byCategory:all('SELECT p.category,COUNT(*) items FROM order_items oi JOIN products p ON p.id=oi.product_id GROUP BY p.category')});}
   if(p==='/api/admin/sellers')return send(res,200,all('SELECT * FROM sellers'));
   m=p.match(/^\/api\/admin\/sellers\/(\d+)$/);
   if(m&&req.method==='PATCH'){const b=await body(req);run('UPDATE sellers SET verification=? WHERE id=?',b.verification,+m[1]);
    run('INSERT INTO audit(actor,action,created) VALUES(?,?,?)',me.email,'seller '+m[1]+' -> '+b.verification,now());return send(res,200,{ok:true})}
   if(p==='/api/admin/products')return send(res,200,all('SELECT * FROM products').map(pubProduct));
   m=p.match(/^\/api\/admin\/products\/(\d+)$/);
   if(m&&req.method==='PATCH'){const b=await body(req);run('UPDATE products SET approved=? WHERE id=?',b.approved?1:0,+m[1]);return send(res,200,{ok:true})}
   if(m&&req.method==='DELETE'){run('DELETE FROM products WHERE id=?',+m[1]);return send(res,200,{ok:true})}
   if(p==='/api/admin/categories'&&req.method==='POST'){const b=await body(req);run('INSERT INTO categories(name,icon) VALUES(?,?)',b.name,b.icon||'📦');return send(res,201,{ok:true})}
   m=p.match(/^\/api\/admin\/countries\/([A-Z]+)$/);
   if(m&&req.method==='PATCH'){const b=await body(req);run('UPDATE countries SET enabled=? WHERE code=?',b.enabled?1:0,m[1]);return send(res,200,{ok:true})}
   if(p==='/api/admin/settings'&&req.method==='PUT'){const b=await body(req);run("UPDATE settings SET v=? WHERE k='commission'",String(b.commission));return send(res,200,{ok:true})}
   if(p==='/api/admin/orders')return send(res,200,all('SELECT o.*,s.display seller_name,u.name buyer_name FROM orders o JOIN sellers s ON s.id=o.seller_id JOIN users u ON u.id=o.buyer_id ORDER BY o.id DESC'));
   if(p==='/api/admin/payouts')return send(res,200,all('SELECT p.*,s.display FROM payouts p JOIN sellers s ON s.id=p.seller_id'));
   m=p.match(/^\/api\/admin\/payouts\/(\d+)$/);
   if(m&&req.method==='PATCH'){const b=await body(req);run('UPDATE payouts SET status=? WHERE id=?',b.status,+m[1]);return send(res,200,{ok:true})}
   if(p==='/api/admin/disputes')return send(res,200,all('SELECT * FROM disputes'));
   if(p==='/api/admin/export.csv'){const rows=all('SELECT o.id,o.created,s.display seller,s.country seller_country,o.buyer_country,o.subtotal,o.shipping,o.tax,o.commission,o.seller_amount,o.total,o.status,o.payment_status FROM orders o JOIN sellers s ON s.id=o.seller_id');
    const csv=[Object.keys(rows[0]||{id:''}).join(','),...rows.map(r=>Object.values(r).map(v=>'"'+String(v).replaceAll('"','""')+'"').join(','))].join('\n');
    res.writeHead(200,{'Content-Type':'text/csv','Content-Disposition':'attachment; filename=orders.csv'});return res.end(csv);}
  }
  return send(res,404,{error:'unknown api route'});
 }
 // static
 let f=p==='/'?'/index.html':p; const fp=path.join(ROOT,'public',f);
 if(!fp.startsWith(path.join(ROOT,'public'))||!fs.existsSync(fp)||fs.statSync(fp).isDirectory()){res.writeHead(404);return res.end('not found')}
 const types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
 res.writeHead(200,{'Content-Type':types[path.extname(fp)]||'text/plain'});res.end(fs.readFileSync(fp));
 }catch(e){console.error(e);send(res,500,{error:e.message})}
});
server.listen(PORT,()=>console.log('Global B2B Marketplace http://localhost:'+PORT));
