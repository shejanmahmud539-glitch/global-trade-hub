const $=s=>document.querySelector(s),app=$('#app');
let LANG=localStorage.lang||'bn',COUNTRY=localStorage.country||'BD',CURRENCY=localStorage.currency||'BDT';
const T={bn:{products:'পণ্য',categories:'ক্যাটাগরি',suppliers:'প্রতিষ্ঠান',countries:'দেশ',payments:'পেমেন্ট',help:'সাহায্য',cart:'কার্ট',login:'লগইন',sellerLogin:'Seller Login',buyerLogin:'Buyer Login',join:'যোগ দিন',logout:'লগআউট',hero:'পাইকারি কিনুন। সারা বিশ্বে বিক্রি করুন।',best:'সেরা সার্ভিস আগে',score:'সার্ভিস স্কোর',rank:'র‍্যাঙ্ক',sellsTo:'বিক্রি করে',empty:'এখনো কোনো পণ্য নেই — প্রথম সেলার হিসেবে যোগ দিন',search:'পণ্য খুঁজুন',whichCountry:'কোন দেশের প্রতিষ্ঠান দেখবেন?',addCart:'কার্টে যোগ করুন',verified:'✓ যাচাইকৃত',moq:'ন্যূনতম অর্ডার',stock:'স্টক'},
en:{products:'Products',categories:'Categories',suppliers:'Companies',countries:'Countries',payments:'Payments',help:'Help',cart:'Cart',login:'Login',sellerLogin:'Seller Login',buyerLogin:'Buyer Login',join:'Join Free',logout:'Logout',hero:'Buy wholesale. Sell to the world.',best:'Best service first',score:'Service score',rank:'Rank',sellsTo:'Sells to',empty:'No products yet — join as the first seller',search:'Search products',whichCountry:'Which country companies?',addCart:'Add to Cart',verified:'✓ Verified',moq:'MOQ',stock:'Stock'}};
const t=k=>T[LANG][k]||k;
const num=n=>Number(n).toLocaleString(LANG==='bn'?'bn-BD':'en-US');
function renderChrome(){document.documentElement.lang=LANG;
 $('#hdr').innerHTML=`<a class="logo" href="#/">🌐 Global<span>Wholesale</span></a>
 <nav><a href="#/products">${t('products')}</a><a href="#/categories">${t('categories')}</a><a href="#/suppliers">${t('suppliers')}</a><a href="#/countries">${t('countries')}</a><a href="#/payments">${t('payments')}</a><a href="#/help">${t('help')}</a></nav>
 <div class="hbtns"><select id="hCountry">${META.countries.filter(c=>c.enabled).map(c=>`<option value="${c.code}" ${COUNTRY===c.code?'selected':''}>${c.name}</option>`).join('')}</select>
 <select id="hLang"><option value="bn" ${LANG==='bn'?'selected':''}>বাংলা</option><option value="en" ${LANG==='en'?'selected':''}>English</option></select>
 <span class="badge">${CURRENCY}</span>
 <a class="btn ghost" href="#/cart">🛒 ${t('cart')} <b id="cartN">0</b></a><span id="authArea"></span></div>`;
 $('#ftr').innerHTML=`<b>GlobalWholesale</b><div><a href="#/about">About</a> · <a href="#/help">${t('help')}</a> · <a href="#/protection">Buyer Protection</a> · <a href="#/contact">Contact</a></div>
 <small>${LANG==='bn'?'পেমেন্ট, OTP ও কুরিয়ার এখনো যুক্ত নয় — ভুয়া পেমেন্ট সফল দেখানো হয় না।':'Payment, OTP and carrier integrations are NOT CONNECTED until provider credentials are configured — no fake payment success.'}</small>`;
 $('#hCountry').onchange=e=>{COUNTRY=e.target.value;const c=META.countries.find(x=>x.code===COUNTRY);
  LANG=COUNTRY==='BD'?'bn':'en';CURRENCY=c?c.currency:'USD';
  localStorage.country=COUNTRY;localStorage.lang=LANG;localStorage.currency=CURRENCY;
  renderChrome();authUI();saveCart();location.hash='#/suppliers?country='+COUNTRY;route();};
 $('#hLang').onchange=e=>{LANG=e.target.value;localStorage.lang=LANG;renderChrome();authUI();saveCart();route();};
}

let META=null,USER=JSON.parse(localStorage.user||'null'),TOKEN=localStorage.token||'';
let cart=JSON.parse(localStorage.cart||'[]'), wishlist=JSON.parse(localStorage.wishlist||'[]');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function api(p,opt={}){const r=await fetch(p,{headers:{'Content-Type':'application/json',Authorization:'Bearer '+TOKEN},...opt});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||r.status);return d}
const money=n=>'$'+Number(n).toLocaleString(undefined,{maximumFractionDigits:2});
const cname=c=>(META?.countries.find(x=>x.code===c)||{}).name||c;
function saveCart(){localStorage.cart=JSON.stringify(cart);$('#cartN').textContent=cart.reduce((a,i)=>a+i.qty,0)}
function authUI(){const el=$('#authArea');if(!el)return;el.innerHTML=USER?`<a class="btn ghost" href="#/${USER.role}">${esc(USER.name)} (${USER.role})</a> <button class="btn ghost" onclick="logout()">${t('logout')}</button>`
 :`<span class="dropdown"><button class="btn ghost">${t('login')} ▾</button><span class="menu">
 <a href="#/login-seller">${t('sellerLogin')}</a><a href="#/login-buyer">${t('buyerLogin')}</a></span></span>
 <a class="btn" href="#/register">${t('join')}</a>`}
window.logout=()=>{USER=null;TOKEN='';localStorage.removeItem('user');localStorage.removeItem('token');authUI();location.hash='#/'};
window.addCart=(id,moq,name,price)=>{const q=Math.max(moq,parseInt(prompt('Quantity (MOQ '+moq+')',moq)||moq));const ex=cart.find(i=>i.productId===id);
 if(ex)ex.qty+=q;else cart.push({productId:id,qty:q,name,price});saveCart();alert('Added to cart: '+name)};
window.wish=id=>{wishlist=wishlist.includes(id)?wishlist.filter(x=>x!==id):[...wishlist,id];localStorage.wishlist=JSON.stringify(wishlist);alert('Wishlist updated')};
function pcard(p){return `<div class="card"><div class="img">${p.image}</div><h3><a href="#/product/${p.id}">${esc(p.name)}</a></h3>
 ${p.verified==='verified'?`<span class="badge">${t('verified')}</span>`:''} <span class="badge score">${t('score')} ${num(p.serviceScore||0)}/১০০ · ${t('rank')} #${num(p.serviceRank||'-')}</span>
 <p class="price">${money(p.price)} <span class="muted">/ lot · MOQ ${p.moq}</span></p>
 <p class="muted">⭐ ${p.rating} (${p.reviews}) · Stock ${p.stock}<br>Supplier: <a href="#/supplier/${p.seller_id}">${esc(p.seller_name)}</a> (${cname(p.seller_country)})<br>
 ${t('sellsTo')}: ${(p.destinations||[]).map(cname).join(', ')}</p>
 <button class="btn small" onclick="addCart(${p.id},${p.moq},'${esc(p.name).replaceAll("'","")}','${p.price}')">${t('addCart')}</button>
 <button class="btn small light" onclick="wish(${p.id})">♡ Wishlist</button></div>`}
async function home(){const ps=await api('/api/products');const sup=await api('/api/suppliers');
 app.innerHTML=`<section class="hero"><h1>${t('hero')}</h1>
 <p>Manufacturers, factories, importers and wholesalers in every enabled country can sell <b>domestically and internationally</b> — India→Bangladesh, Bangladesh→USA, China→UAE and every configured route.</p>
 <form class="searchbar" onsubmit="event.preventDefault();location.hash='#/products?search='+encodeURIComponent(this.q.value)+'&destination='+this.d.value">
 <input name="q" placeholder="Search products, e.g. cotton, earbuds, rice…"><select name="d">${META.countries.filter(c=>c.enabled).map(c=>`<option value="${c.code}">Ship to ${c.name}</option>`).join('')}</select>
 <button class="btn">Search</button></form></section>
 <h2>Categories</h2><div class="grid">${META.categories.map(c=>`<a class="card" style="text-decoration:none;color:inherit" href="#/products?category=${encodeURIComponent(c.name)}"><div class="img">${c.icon}</div><h3>${c.name}</h3></a>`).join('')}</div>
 <h2>${t('whichCountry')}</h2><div class="chips">${META.countries.filter(c=>c.enabled).map(c=>`<button class="chip" onclick="location.hash='#/suppliers?country=${c.code}'">${c.name}</button>`).join('')}</div>
 <h2>${t('products')} — ${t('best')}</h2>${ps.length?`<div class="grid">${ps.slice(0,8).map(pcard).join('')}</div>`:`<div class="panel"><p>${t('empty')}</p><a class="btn" href="#/register-seller">${t('sellerLogin')} / Register</a></div>`}
 <h2>Verified Manufacturers & Suppliers</h2><div class="grid">${sup.map(s=>`<div class="card"><h3><a href="#/supplier/${s.id}">${esc(s.display)}</a></h3>
 <p class="muted">${s.biz_type} · ${cname(s.country)} · ${s.products} products</p>${s.verification==='verified'?`<span class="badge">${t('verified')}</span>`:'<span class="badge warn">'+s.verification+'</span>'} <span class="badge score">${t('score')} ${num(s.score||0)}/100 · ${t('rank')} #${num(s.serviceRank||'-')}</span>
 <p class="muted">${t('sellsTo')}: ${(s.destinations||[]).map(cname).join(', ')}</p></div>`).join('')}</div>`}
async function products(qs){const q=new URLSearchParams(qs||'');
 const get=k=>q.get(k)||'';
 app.innerHTML=`<h1>Wholesale Products</h1><form class="filters" id="f">
 <input name="search" placeholder="Search" value="${esc(get('search'))}">
 <select name="category"><option value="">All categories</option>${META.categories.map(c=>`<option ${get('category')===c.name?'selected':''}>${c.name}</option>`).join('')}</select>
 <select name="sellerCountry"><option value="">Seller country</option>${META.countries.map(c=>`<option value="${c.code}" ${get('sellerCountry')===c.code?'selected':''}>${c.name}</option>`).join('')}</select>
 <select name="destination"><option value="">Ship to…</option>${META.countries.filter(c=>c.enabled).map(c=>`<option value="${c.code}" ${get('destination')===c.code?'selected':''}>${c.name}</option>`).join('')}</select>
 <input name="maxPrice" type="number" placeholder="Max price $" value="${get('maxPrice')}" style="width:110px">
 <input name="moq" type="number" placeholder="MOQ ≤" value="${get('moq')}" style="width:90px">
 <label><input type="checkbox" name="verified" ${get('verified')?'checked':''}> Verified only</label>
 <select name="sort"><option value="">Sort</option><option value="price">Price low</option><option value="rating">Rating</option></select>
 <button class="btn">Filter</button></form><div id="list">Loading…</div>`;
 $('#f').onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target);const p=new URLSearchParams();
  for(const[k,v]of fd)if(v)p.set(k,k==='verified'?'1':v);location.hash='#/products?'+p};
 const ps=await api('/api/products?'+q);$('#list').innerHTML=ps.length?`<div class="grid">${ps.map(pcard).join('')}</div>`:'<p>No products match these filters.</p>'}
async function product(id){const p=await api('/api/products/'+id);
 app.innerHTML=`<div class="panel" style="max-width:980px"><div class="img" style="font-size:110px;text-align:center;background:#f0fdfa;border-radius:16px;padding:30px">${p.image}</div>
 <h1>${esc(p.name)}</h1>
 <p class="price">${money(p.price)} per lot · MOQ ${p.moq} · Stock ${p.stock}</p>
 <p>${esc(p.description)}</p><p class="muted">Specs: ${esc(p.specs)}<br>Country of origin: ${cname(p.origin)} · Ship from: ${cname(p.ship_from)}<br>
 Supplier: <a href="#/supplier/${p.seller_id}">${esc(p.seller_name)}</a> (${cname(p.seller_country)}, ${p.verified})<br>
 Domestic sales in ${cname(p.seller_country)}: ${p.domestic?'Yes':'No'} · Export destinations: ${p.destinations.map(cname).join(', ')||'None'}</p>
 <p><b>Bulk tiers:</b> MOQ ${p.moq} = ${money(p.price)} · ${p.moq*5}+ lots = ${money(p.price*0.95)} · ${p.moq*10}+ lots = ${money(p.price*0.9)} (confirm by quotation)</p>
 <button class="btn" onclick="addCart(${p.id},${p.moq},'${esc(p.name).replaceAll("'","")}','${p.price}')">${t('addCart')}</button>
 <button class="btn light" onclick="quote(${p.id})">Request Quotation</button>
 <button class="btn light" onclick="alert('Supplier messaging: use Request Quotation — seller sees it in dashboard.')">Contact Supplier</button>
 <h3>Reviews</h3>${p.reviews_list.length?p.reviews_list.map(r=>`<p>⭐${r.rating} <b>${esc(r.name)}</b>: ${esc(r.text)}</p>`).join(''):'<p class="muted">No reviews yet.</p>'}
 ${USER?`<form onsubmit="event.preventDefault();review(${p.id},this)"><select name="rating"><option>5</option><option>4</option><option>3</option></select>
 <input name="text" placeholder="Your review" required> <button class="btn small">Post review</button></form>`:''}</div>`}
window.quote=async id=>{if(!USER)return location.hash='#/login-buyer';const qty=prompt('Quantity','100');const msg=prompt('Message to supplier','Please quote best export price.');
 await api('/api/quotations',{method:'POST',body:JSON.stringify({productId:id,qty:+qty,message:msg})});alert('Quotation request sent to supplier dashboard.')};
window.review=async(id,f)=>{await api('/api/reviews',{method:'POST',body:JSON.stringify({productId:id,rating:+f.rating.value,text:f.text.value})});route()};
async function suppliers(qs){const c=new URLSearchParams(qs||'').get('country');const sup=await api('/api/suppliers'+(c?'?country='+c:''));
 app.innerHTML=`<h1>${c?cname(c)+' — ':''}${t('suppliers')} (${t('best')})</h1><div class="chips">${META.countries.filter(x=>x.enabled).map(x=>`<button class="chip ${c===x.code?'on':''}" onclick="location.hash='#/suppliers?country=${x.code}'">${x.name}</button>`).join('')}</div><div class="grid">${sup.map(s=>`<div class="card"><h3><a href="#/supplier/${s.id}">${esc(s.display)}</a></h3>
 <p class="muted">${s.biz_type} · ${cname(s.country)} · ${s.products} products<br>Factory: ${esc(s.factory)}<br>${t('sellsTo')}: ${(s.destinations||[]).map(cname).join(', ')} · ${t('score')} ${num(s.score||0)}/100 · ${t('rank')} #${num(s.serviceRank||'-')}</p>
 ${s.verification==='verified'?`<span class="badge">${t('verified')}</span>`:'<span class="badge warn">'+s.verification+'</span>'} <span class="badge score">${t('score')} ${num(s.score||0)}/100 · ${t('rank')} #${num(s.serviceRank||'-')}</span></div>`).join('')}</div>`}
async function supplier(id){const s=await api('/api/suppliers/'+id);
 app.innerHTML=`<h1>${esc(s.display)} ${s.verification==='verified'?'<span class="badge">✓ Verified</span>':''}</h1>
 <p class="muted">${s.biz_type} · Registered in ${cname(s.country)} · Factory: ${esc(s.factory)} · Warehouse: ${esc(s.warehouse)}<br>
 Domestic selling: ${s.domestic?'Enabled':'Disabled'} · International: ${s.international?'Enabled':'Disabled'} · Destinations: ${JSON.parse(s.destinations||'[]').map(cname).join(', ')}</p>
 <div class="grid">${s.products.map(pcard).join('')||'No approved products yet.'}</div>`}
function countries(){app.innerHTML=`<h1>Country Directory</h1><p>Every enabled country can be a seller home country and a buyer destination. Admin can enable/disable countries.</p>
 <table><tr><th>Country</th><th>Code</th><th>Currency</th><th>Status</th><th></th></tr>
 ${META.countries.map(c=>`<tr><td>${c.name}</td><td>${c.code}</td><td>${c.currency}</td><td>${c.enabled?'✅ Enabled':'⛔ Disabled'}</td>
 <td><a href="#/products?destination=${c.code}">Products shipping here</a> · <a href="#/products?sellerCountry=${c.code}">Sellers here</a></td></tr>`).join('')}</table>`}
function simple(title,html){app.innerHTML=`<div class="panel"><h1>${title}</h1>${html}</div>`}
function cartView(){app.innerHTML=`<h1>Shopping Cart</h1>${cart.length?`<table><tr><th>Product</th><th>Qty</th><th>Unit lot price</th><th></th></tr>
 ${cart.map((i,x)=>`<tr><td>${esc(i.name)}</td><td><input type="number" value="${i.qty}" min="1" style="width:90px" onchange="cart[${x}].qty=+this.value;saveCart();cartView()"></td>
 <td>${money(i.price)}</td><td><button class="btn small danger" onclick="cart.splice(${x},1);saveCart();cartView()">Remove</button></td></tr>`).join('')}</table>
 <p><a class="btn" href="#/checkout">Proceed to Checkout</a></p>`:'<p>Cart is empty. <a href="#/products">Browse products</a></p>'}
 <h3>Wishlist</h3><p class="muted">${wishlist.length} saved product(s): ${wishlist.join(', ')||'none'}</p>`}
window.cartView=cartView;
function checkout(){if(!USER)return location.hash='#/login-buyer';
 app.innerHTML=`<form class="panel" id="co"><h1>Checkout</h1>
 <div class="notice">⚠️ Payment providers are <b>NOT CONNECTED</b>. Your order will be created in the database with payment status <b>pending / manual</b> — no fake payment success. Multi-seller carts split into one order per seller, with shipping estimate, tax estimate and ${META.commission}% platform commission calculated.</div>
 <label>Destination country</label><select name="country">${META.countries.filter(c=>c.enabled).map(c=>`<option value="${c.code}" ${USER.country===c.code?'selected':''}>${c.name}</option>`).join('')}</select>
 <label>Delivery address</label><input name="address" required placeholder="Street, city">
 <label>Shop address (optional)</label><input name="shop_address">
 <label>Payment method (manual until connected)</label><select name="payment_method">${META.payments.map(p=>`<option>${p.name}</option>`).join('')}</select>
 <p class="muted">Items: ${cart.map(i=>esc(i.name)+' × '+i.qty).join('<br>')}</p>
 <button class="btn">Place Order</button><p id="err" style="color:red"></p></form>`;
 $('#co').onsubmit=async e=>{e.preventDefault();const fd=Object.fromEntries(new FormData(e.target));
  try{const r=await api('/api/orders',{method:'POST',body:JSON.stringify({...fd,items:cart})});cart=[];saveCart();
   app.innerHTML=`<div class="panel"><h1>✅ Order(s) created</h1>${r.orders.map(o=>`<p><b>Order #${o.id}</b> · Tracking ${o.tracking}<br>
   Subtotal ${money(o.subtotal)} · Shipping est. ${money(o.shipping)} · Tax est. ${money(o.tax)} · <b>Total ${money(o.total)}</b><br>
   Platform commission (${META.commission}%): ${money(o.commission)} · Seller receives: ${money(o.seller_amount)}<br>
   Status: ${o.status} · Payment: ${o.payment_status}</p>`).join('')}<p>${r.note}</p><a class="btn" href="#/buyer">Track my orders</a></div>`}
  catch(err){$('#err').textContent=err.message}}}

function loginView(role){app.innerHTML=`<form class="panel" id="f"><h1>${role==='seller'?t('sellerLogin'):t('buyerLogin')}</h1>
 <label>Email</label><input name="email" required><label>Password</label><input name="password" type="password" required>
 <button class="btn">Login</button><p id="err" style="color:red"></p>
 <div class="notice">Phone OTP login: <b>NOT CONNECTED</b> (OTP provider credentials required).</div>
 <p>No account? <a href="#/register">Register as buyer</a> · <a href="#/register-seller">Register as seller</a></p></form>`;
 $('#f').onsubmit=async e=>{e.preventDefault();try{const r=await api('/api/auth/login',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});
  TOKEN=r.token;USER=r.user;localStorage.token=TOKEN;localStorage.user=JSON.stringify(USER);authUI();location.hash='#/'+USER.role}catch(err){$('#err').textContent=err.message}}}
function registerView(seller){app.innerHTML=`<form class="panel" id="f"><h1>${seller?'Seller Registration':'Buyer Registration'}</h1>
 <div class="notice">Phone OTP verification: <b>NOT CONNECTED</b> — account is created with password; OTP activates when a provider (e.g. Twilio) is configured.</div>
 <label>Full name</label><input name="name" required><label>Email</label><input name="email" required>
 <label>Phone (with country code)</label><input name="phone" placeholder="+8801…">
 <label>Password</label><input name="password" type="password" required>
 <label>Country</label><select name="country">${META.countries.filter(c=>c.enabled).map(c=>`<option value="${c.code}">${c.name}</option>`).join('')}</select>
 ${seller?`<label>Company legal/display name</label><input name="company" required>
 <label>Business type</label><select name="biz_type"><option>Manufacturer</option><option>Factory</option><option>Importer</option><option>Distributor</option><option>Wholesaler</option></select>
 <label>Company registration number</label><input name="reg_no"><label>Factory address</label><input name="factory">
 <label>Warehouse address</label><input name="warehouse"><label>Trade license no.</label><input name="trade_license">
 <label>Tax registration</label><input name="tax_id"><label>Import/Export license</label><input name="ie_license">
 <label>Documents (file names / notes)</label><input name="documents" placeholder="trade-license.pdf, tax-cert.pdf">
 <p class="muted">Verification starts as <b>pending</b>; admin reviews documents. You can configure domestic + export destinations in your dashboard.</p>`:''}
 <button class="btn">Create Account</button><p id="err" style="color:red"></p></form>`;
 $('#f').onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(e.target));b.role=seller?'seller':'buyer';
  try{const r=await api('/api/auth/register',{method:'POST',body:JSON.stringify(b)});TOKEN=r.token;USER=r.user;
   localStorage.token=TOKEN;localStorage.user=JSON.stringify(USER);authUI();alert(r.note);location.hash='#/'+USER.role}
  catch(err){$('#err').textContent=err.message}}}
const orderTable=os=>os.length?`<table><tr><th>#</th><th>Items</th><th>Route</th><th>Total</th><th>Commission</th><th>Status</th><th>Payment</th><th>Tracking</th></tr>
 ${os.map(o=>`<tr><td>${o.id}</td><td>${(o.items||[]).map(i=>esc(i.name)+' ×'+i.qty).join('<br>')}</td><td>${o.buyer_country}</td>
 <td>${money(o.total)}</td><td>${money(o.commission)}</td><td>${o.status}</td><td>${o.payment_status}</td><td>${o.tracking}</td></tr>`).join('')}</table>`:'<p>No orders yet.</p>';
async function buyerDash(){if(!USER)return location.hash='#/login-buyer';const os=await api('/api/my/orders');
 app.innerHTML=`<h1>Buyer Dashboard — ${esc(USER.name)}</h1><div class="stats">
 <div class="stat"><b>${os.length}</b>My orders</div><div class="stat"><b>${money(os.reduce((a,o)=>a+o.total,0))}</b>Total spent</div>
 <div class="stat"><b>${cart.length}</b>Cart items</div><div class="stat"><b>${wishlist.length}</b>Wishlist</div></div>
 <h2>My Orders & Tracking</h2>${orderTable(os)}
 <h2>Profile</h2><p class="muted">${esc(USER.email)} · Country ${cname(USER.country)} · Saved addresses / shop location are entered at checkout. Invoices = order records above; returns/refunds & disputes are handled by admin (see Help).</p>
 <p><a class="btn" href="#/products">Continue shopping</a> <a class="btn light" href="#/cart">Cart</a></p>`}
async function sellerDash(){if(!USER||USER.role!=='seller')return location.hash='#/login-buyer';
 const d=await api('/api/seller/dashboard'),os=await api('/api/seller/orders'),qs=await api('/api/seller/quotations'),s=d.seller;
 app.innerHTML=`<h1>Seller Dashboard — ${esc(s.display)}</h1>
 <p>Verification: <span class="badge ${s.verification==='verified'?'':'warn'}">${s.verification}</span> · Home country ${cname(s.country)} · Wallet ${money(s.wallet)}</p>
 <div class="stats"><div class="stat"><b>${money(d.revenue)}</b>Revenue (subtotal)</div><div class="stat"><b>${d.orders}</b>Orders</div>
 <div class="stat"><b>${d.pending}</b>Pending</div><div class="stat"><b>${d.completed}</b>Completed</div>
 <div class="stat"><b>${d.domestic} / ${d.international}</b>Domestic / Intl orders</div></div>
 <h2>Sales by Buyer Country</h2><canvas id="ch" width="700" height="240" style="background:#fff;border-radius:12px;max-width:100%"></canvas>
 <h2>Orders</h2>${os.length?`<table><tr><th>#</th><th>Buyer</th><th>Dest</th><th>Items</th><th>Total</th><th>Status</th><th>Update</th></tr>
 ${os.map(o=>`<tr><td>${o.id}</td><td>${esc(o.buyer_name)}</td><td>${o.buyer_country}</td><td>${o.items.map(i=>esc(i.name)+' ×'+i.qty).join('<br>')}</td>
 <td>${money(o.total)}</td><td>${o.status}</td><td><select onchange="setOrder(${o.id},this.value)">
 ${['pending','confirmed','shipped','completed','cancelled','refunded'].map(x=>`<option ${o.status===x?'selected':''}>${x}</option>`).join('')}</select></td></tr>`).join('')}</table>`:'<p>No orders yet.</p>'}
 <h2>My Products & Inventory</h2><table><tr><th>Product</th><th>Category</th><th>Price</th><th>MOQ</th><th>Stock</th><th>Approved</th><th></th></tr>
 ${d.products.map(p=>`<tr><td>${esc(p.name)}</td><td>${p.category}</td><td>${money(p.price)}</td><td>${p.moq}</td><td>${p.stock}</td><td>${p.approved?'Yes':'Pending'}</td>
 <td><button class="btn small light" onclick="editProduct(${p.id},'${esc(p.name).replaceAll("'","")}','${p.category}',${p.price},${p.moq},${p.stock})">Edit</button>
 <button class="btn small danger" onclick="delProduct(${p.id})">Delete</button></td></tr>`).join('')}</table>
 <form class="panel" id="np"><h3>Add Product</h3><label>Name</label><input name="name" required>
 <label>Category</label><select name="category">${META.categories.map(c=>`<option>${c.name}</option>`).join('')}</select>
 <label>Wholesale price (USD per lot)</label><input name="price" type="number" step="0.01" required>
 <label>MOQ</label><input name="moq" type="number" value="10"><label>Stock</label><input name="stock" type="number" value="1000">
 <label>${LANG==='bn'?'এই পণ্য কোন কোন দেশে বিক্রি করবেন?':'Selling countries for this product'}</label>
 <div>${META.countries.filter(c=>c.enabled).map(c=>`<label style="display:inline-block;margin:4px"><input type="checkbox" name="dest" value="${c.code}" ${c.code===s.country?'checked':''} style="width:auto"> ${c.name}</label>`).join('')}</div>
 <label>Description</label><textarea name="description"></textarea><button class="btn">Publish Product</button></form>
 <form class="panel" id="set"><h3>Domestic & International Selling</h3>
 <label><input type="checkbox" name="domestic" ${s.domestic?'checked':''} style="width:auto"> Sell domestically in ${cname(s.country)}</label>
 <label><input type="checkbox" name="international" ${s.international?'checked':''} style="width:auto"> Sell internationally (export)</label>
 <label>Export destinations</label><div>${META.countries.filter(c=>c.code!==s.country).map(c=>`<label style="display:inline-block;margin:4px"><input type="checkbox" name="dest" value="${c.code}" ${JSON.parse(s.destinations||'[]').includes(c.code)?'checked':''} style="width:auto"> ${c.name}</label>`).join('')}</div>
 <button class="btn">Save Settings</button></form>
 <form class="panel" id="po"><h3>Wallet & Payout Request</h3><p class="muted">Balance ${money(s.wallet)} (credited when orders complete, after ${META.commission}% commission)</p>
 <label>Amount</label><input name="amount" type="number" step="0.01"><label>Method</label><select name="method"><option>Bank Transfer</option><option>bKash</option><option>Nagad</option></select>
 <button class="btn">Request Payout</button></form>
 <h2>Quotation Requests</h2>${qs.length?qs.map(q=>`<p><b>${esc(q.buyer)}</b> · ${esc(q.name)} × ${q.qty} — ${esc(q.message)} (${q.status})</p>`).join(''):'<p class="muted">None yet.</p>'}`;
 drawChart($('#ch'),d.byCountry.map(x=>x.country),d.byCountry.map(x=>x.sales||0));
 $('#np').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target);const r=await api('/api/seller/products',{method:'POST',body:JSON.stringify({...Object.fromEntries(fd),destinations:fd.getAll('dest')})});alert('Product '+r.note);route()};
 $('#set').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target);
  await api('/api/seller/settings',{method:'PUT',body:JSON.stringify({domestic:!!fd.get('domestic'),international:!!fd.get('international'),destinations:fd.getAll('dest')})});alert('Selling settings saved')};
 $('#po').onsubmit=async e=>{e.preventDefault();try{await api('/api/seller/payout',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});alert('Payout requested — pending admin approval');route()}catch(err){alert(err.message)}}}
window.setOrder=async(id,v)=>{await api('/api/seller/orders/'+id,{method:'PATCH',body:JSON.stringify({status:v})});route()};
window.delProduct=async id=>{if(confirm('Delete product?')){await api('/api/seller/products/'+id,{method:'DELETE'});route()}};
window.editProduct=async(id,name,cat,price,moq,stock)=>{const n=prompt('Name',name);if(!n)return;
 await api('/api/seller/products/'+id,{method:'PUT',body:JSON.stringify({name:n,category:cat,price:prompt('Price',price),moq:prompt('MOQ',moq),stock:prompt('Stock',stock)})});route()};
function drawChart(cv,labels,vals){if(!cv)return;const x=cv.getContext('2d');x.clearRect(0,0,cv.width,cv.height);
 const max=Math.max(1,...vals);x.fillStyle='#0a2540';x.font='13px Arial';
 if(!labels.length){x.fillText('No sales data yet — chart fills as orders arrive.',20,40);return}
 labels.forEach((l,i)=>{const h=(vals[i]/max)*160;x.fillStyle='#0d9488';x.fillRect(40+i*90,190-h,54,h);
  x.fillStyle='#0a2540';x.fillText(l,44+i*90,212);x.fillText('$'+Math.round(vals[i]),40+i*90,182-h)})}
async function adminDash(){if(!USER||USER.role!=='admin')return location.hash='#/login-buyer';
 const d=await api('/api/admin/dashboard'),sellers=await api('/api/admin/sellers'),prods=await api('/api/admin/products'),
  orders=await api('/api/admin/orders'),payouts=await api('/api/admin/payouts'),disputes=await api('/api/admin/disputes');
 app.innerHTML=`<h1>Super Admin Dashboard</h1><div class="stats">
 <div class="stat"><b>${money(d.sales)}</b>Platform sales</div><div class="stat"><b>${money(d.commission)}</b>Commission earned</div>
 <div class="stat"><b>${d.buyers}</b>Buyers</div><div class="stat"><b>${d.sellers} (${d.verified} verified)</b>Sellers</div>
 <div class="stat"><b>${d.products}</b>Products</div><div class="stat"><b>${d.orders}</b>Orders</div></div>
 <h2>Sales by Buyer Country</h2><canvas id="ch" width="700" height="240" style="background:#fff;border-radius:12px;max-width:100%"></canvas>
 <p><button class="btn" onclick="exportCsv()">⬇ Export Orders CSV</button></p>
 <form class="panel" id="comm"><h3>Commission Setting</h3><label>Platform commission %</label>
 <input name="commission" type="number" step="0.1" value="${META.commission}"><button class="btn">Save</button>
 <p class="muted">Example: $10,000 sale at 5% = $500 platform, $9,500 seller before other fees.</p></form>
 <h2>Seller Verification</h2><table><tr><th>Company</th><th>Country</th><th>Type</th><th>Documents</th><th>Status</th><th>Set</th></tr>
 ${sellers.map(s=>`<tr><td>${esc(s.company)}</td><td>${cname(s.country)}</td><td>${s.biz_type}</td><td>${esc(s.documents||'—')}</td><td>${s.verification}</td>
 <td><select onchange="verifySeller(${s.id},this.value)">${['pending','under_review','documents_required','verified','rejected','suspended'].map(x=>`<option ${s.verification===x?'selected':''}>${x}</option>`).join('')}</select></td></tr>`).join('')}</table>
 <h2>Products</h2><table><tr><th>Product</th><th>Seller</th><th>Price</th><th>Approved</th><th></th></tr>
 ${prods.map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.seller_name)}</td><td>${money(p.price)}</td><td>${p.approved?'Yes':'No'}</td>
 <td><button class="btn small light" onclick="approve(${p.id},${p.approved?0:1})">${p.approved?'Unapprove':'Approve'}</button>
 <button class="btn small danger" onclick="adminDel(${p.id})">Delete</button></td></tr>`).join('')}</table>
 <form class="panel" id="cat"><h3>Add Category</h3><label>Name</label><input name="name" required><label>Icon emoji</label><input name="icon"><button class="btn">Add</button></form>
 <h2>Countries</h2><table><tr><th>Country</th><th>Currency</th><th>Enabled</th></tr>
 ${META.countries.map(c=>`<tr><td>${c.name}</td><td>${c.currency}</td><td><input type="checkbox" ${c.enabled?'checked':''} onchange="toggleCountry('${c.code}',this.checked)"></td></tr>`).join('')}</table>
 <h2>All Orders / Refunds</h2>${orderTable(orders)}
 <h2>Payout Requests</h2>${payouts.length?payouts.map(p=>`<p>#${p.id} ${esc(p.display)} — ${money(p.amount)} via ${p.method} (${p.status})
 <button class="btn small" onclick="payout(${p.id},'approved')">Approve</button> <button class="btn small danger" onclick="payout(${p.id},'rejected')">Reject</button></p>`).join(''):'<p class="muted">None.</p>'}
 <h2>Disputes</h2>${disputes.length?disputes.map(x=>`<p>#${x.id} order ${x.order_id}: ${esc(x.reason)} (${x.status})</p>`).join(''):'<p class="muted">No disputes.</p>'}`;
 drawChart($('#ch'),d.byBuyerCountry.map(x=>x.country),d.byBuyerCountry.map(x=>x.sales||0));
 $('#comm').onsubmit=async e=>{e.preventDefault();await api('/api/admin/settings',{method:'PUT',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});META=await api('/api/meta');alert('Commission updated')};
 $('#cat').onsubmit=async e=>{e.preventDefault();await api('/api/admin/categories',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});META=await api('/api/meta');route()}}
window.verifySeller=async(id,v)=>{await api('/api/admin/sellers/'+id,{method:'PATCH',body:JSON.stringify({verification:v})});route()};
window.approve=async(id,v)=>{await api('/api/admin/products/'+id,{method:'PATCH',body:JSON.stringify({approved:v})});route()};
window.adminDel=async id=>{if(confirm('Delete?')){await api('/api/admin/products/'+id,{method:'DELETE'});route()}};
window.toggleCountry=async(code,on)=>{await api('/api/admin/countries/'+code,{method:'PATCH',body:JSON.stringify({enabled:on})});META=await api('/api/meta')};
window.payout=async(id,v)=>{await api('/api/admin/payouts/'+id,{method:'PATCH',body:JSON.stringify({status:v})});route()};
window.exportCsv=async()=>{const r=await fetch('/api/admin/export.csv',{headers:{Authorization:'Bearer '+TOKEN}});
 const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());a.download='orders.csv';a.click()};
function payments(){app.innerHTML=`<h1>Payment Methods & Integrations</h1>
 <div class="notice">No payment provider credentials are configured yet, so every method below is <b>NOT CONNECTED</b>. Checkout creates real orders with payment status <b>pending / manual</b> — the platform never fakes payment success and never stores card numbers.</div>
 <table><tr><th>Method</th><th>Region</th><th>Status</th></tr>${META.payments.map(p=>`<tr><td>${p.name}</td><td>${p.region}</td><td>⚠️ ${p.status}</td></tr>`).join('')}</table>
 <h2>Other integrations</h2><table><tr><th>Service</th><th>Status</th></tr>
 <tr><td>Phone OTP (Twilio etc.)</td><td>⚠️ NOT CONNECTED</td></tr>
 <tr><td>Carrier shipping APIs / live tracking</td><td>⚠️ NOT CONNECTED — estimates + tracking numbers only</td></tr>
 <tr><td>Customs / duty calculation</td><td>⚠️ Estimate only — configure per-country rules before launch</td></tr></table>`}
async function route(){const h=location.hash.slice(2)||'';const[path,qs]=h.split('?');const seg=path.split('/');
 try{
  if(path===''||path==='/')await home();
  else if(seg[0]==='products')await products(qs);
  else if(seg[0]==='product')await product(seg[1]);
  else if(seg[0]==='categories')app.innerHTML=`<h1>All Categories</h1><div class="grid">${META.categories.map(c=>`<a class="card" style="text-decoration:none;color:inherit" href="#/products?category=${encodeURIComponent(c.name)}"><div class="img">${c.icon}</div><h3>${c.name}</h3></a>`).join('')}</div>`;
  else if(seg[0]==='suppliers')await suppliers(qs);
  else if(seg[0]==='supplier')await supplier(seg[1]);
  else if(seg[0]==='countries')countries();
  else if(seg[0]==='cart')cartView();
  else if(seg[0]==='checkout')checkout();
  else if(seg[0]==='login'||seg[0]==='login-buyer')loginView('buyer');
  else if(seg[0]==='login-seller')loginView('seller');
  else if(seg[0]==='register')registerView(false);
  else if(seg[0]==='register-seller')registerView(true);
  else if(seg[0]==='buyer')await buyerDash();
  else if(seg[0]==='seller')await sellerDash();
  else if(seg[0]==='admin')await adminDash();
  else if(seg[0]==='payments')payments();
  else if(seg[0]==='about')simple('About Us','<p>An international multi-vendor B2B wholesale marketplace. Sellers in every enabled country sell domestically and export internationally; buyers purchase from local and foreign suppliers.</p>');
  else if(seg[0]==='help')simple('Help Center','<p>Buyers: browse → add to cart (respect MOQ) → checkout → track orders in your dashboard.</p><p>Sellers: register → admin verifies documents → publish products → set domestic/export destinations → fulfil orders → request payouts.</p><p>Support tickets & disputes are reviewed by admin.</p>');
  else if(seg[0]==='protection')simple('Buyer Protection','<p>Verified supplier badges, order records with tracking numbers, commission-protected seller payouts after completion, and admin dispute handling. Payment protection activates fully once a licensed payment provider is connected.</p>');
  else if(seg[0]==='contact')simple('Contact Us','<p>Email: configure a real support inbox before launch.</p>');
  else app.innerHTML='<h1>Page not found</h1>';
 }catch(e){app.innerHTML=`<div class="notice">⚠️ ${esc(e.message)}</div>`}
 window.scrollTo(0,0)}
(async()=>{META=await api('/api/meta');renderChrome();authUI();saveCart();addEventListener('hashchange',route);route()})();
