// ShareMate Pickle-style designated-account model (2027-01-01)
// Platform is host. Participant: choose service -> pay (test) -> immediate access or reservation.
const SERVICES=[
 {id:"netflix",name:"Netflix",cat:"영화·영상",price:9.93,orig:"프리미엄 A$28.99/월",capacity:3,domain:"netflix.com",desc:"광고 없는 프리미엄 프로필 자리",warn:"넷플릭스가 같은 집이 아니라고 판단하면 시청이 멈출 수 있습니다."},
 {id:"youtube",name:"YouTube Premium",cat:"영화·영상",price:9.48,orig:"가족 요금제 A$39.99/월",capacity:5,domain:"youtube.com",desc:"광고 없는 유튜브·유튜브 뮤직",warn:"유튜브가 같은 집이 아니라고 판단하면 프리미엄이 멈출 수 있습니다."},
 {id:"spotify",name:"Spotify",cat:"음악",price:7.14,orig:"Family A$27.99/월",capacity:5,domain:"spotify.com",desc:"프리미엄 개인 계정 자리",warn:"스포티파이가 같은 주소가 아니라고 판단하면 프리미엄이 멈출 수 있습니다."},
 {id:"disney",name:"Disney+",cat:"영화·영상",price:7.77,orig:"프리미엄 A$24.99/월",capacity:1,domain:"disneyplus.com",desc:"디즈니·픽사·마블 프리미엄 자리",warn:"디즈니+ 정책에 따라 이용이 제한될 수 있습니다."},
 {id:"apple-music",name:"Apple Music",cat:"음악",price:11.09,orig:"가족 요금제",capacity:5,domain:"music.apple.com",desc:"애플 뮤직 가족 자리",warn:"애플 가족 공유 정책에 따라 이용이 제한될 수 있습니다."},
];
const byId=id=>SERVICES.find(s=>s.id===id);
const aud=n=>"A$"+Number(n).toFixed(2);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=p=>p+"_"+crypto.randomUUID().replace(/-/g,"").slice(0,20);
const json=(o,st=200)=>new Response(JSON.stringify(o),{status:st,headers:{"content-type":"application/json;charset=utf-8"}});
const html=(body,st=200)=>new Response(body,{status:st,headers:{"content-type":"text/html;charset=utf-8"}});

async function ensure(env){
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS pickle_orders (id TEXT PRIMARY KEY, service_id TEXT NOT NULL, name TEXT, email TEXT NOT NULL, amount REAL NOT NULL, status TEXT NOT NULL, access_key TEXT UNIQUE, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS pickle_waitlist (id TEXT PRIMARY KEY, service_id TEXT NOT NULL, name TEXT, email TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(service_id,email))").run();
}
async function counts(env){
 const out={};
 for(const s of SERVICES){
  let used=0,wait=0;
  try{used=(await env.DB.prepare("SELECT COUNT(*) n FROM pickle_orders WHERE service_id=? AND status IN ('paid_test','confirmed')").bind(s.id).first()).n;}catch(e){}
  try{wait=(await env.DB.prepare("SELECT COUNT(*) n FROM pickle_waitlist WHERE service_id=?").bind(s.id).first()).n;}catch(e){}
  out[s.id]={used,remaining:Math.max(0,s.capacity-used),wait};
 }
 return out;
}
function layout(title,body){
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} — ShareMate</title>
 <style>
 :root{color-scheme:dark;--bg:#0f1020;--card:#1a1c33;--line:#2c2f52;--txt:#f4f4fb;--mut:#a7a9c4;--acc:#7c5cff;--mint:#2ee6a8}
 body[data-theme=light]{color-scheme:light;--bg:#f5f5fb;--card:#fff;--line:#e2e2f0;--txt:#17182b;--mut:#5c5e78}
 *{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:var(--bg);color:var(--txt)}
 a{color:inherit;text-decoration:none}.wrap{max-width:1080px;margin:0 auto;padding:20px}
 .bar{background:#ffb020;color:#1a1400;text-align:center;padding:8px;font-weight:700;font-size:14px}
 header{display:flex;justify-content:space-between;align-items:center;padding:14px 0}.logo{font-size:26px;font-weight:900}.logo span{color:var(--acc)}
 .btn{display:inline-block;background:var(--acc);color:#fff;border:0;border-radius:12px;padding:13px 20px;font-weight:800;cursor:pointer;font-size:16px}
 .btn.sub{background:transparent;border:1px solid var(--line);color:var(--txt)}.btn:disabled{opacity:.45;cursor:not-allowed}
 .hero{padding:34px 0 10px}.hero h1{font-size:40px;margin:0 0 10px;line-height:1.15}.mut{color:var(--mut)}
 .steps{display:flex;gap:10px;flex-wrap:wrap;margin:20px 0}.step{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;flex:1;min-width:200px}
 .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px;margin:20px 0}
 .card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px;display:block}
 .card:hover{border-color:var(--acc)}.logoimg{width:52px;height:52px;border-radius:14px;background:#fff;padding:6px}
 .price{font-size:28px;font-weight:900;margin:8px 0 2px}.badge{display:inline-block;border-radius:999px;padding:4px 10px;font-size:13px;font-weight:800}
 .now{background:rgba(46,230,168,.16);color:var(--mint)}.waitb{background:rgba(255,176,32,.16);color:#ffb020}
 input{width:100%;padding:13px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--txt);margin:6px 0 14px;font-size:16px}
 label{font-weight:700}.panel{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:24px;margin:18px 0}
 table{width:100%;border-collapse:collapse}td,th{padding:10px;border-bottom:1px solid var(--line);text-align:left}
 .warn{background:rgba(255,176,32,.12);border:1px solid rgba(255,176,32,.4);border-radius:12px;padding:14px;margin:14px 0}
 footer{color:var(--mut);padding:30px 0;font-size:14px}
 </style></head><body>
 <div class="bar">런칭 전 테스트 모델 · 실제 결제·실제 계정 공유 없음</div>
 <div class="wrap"><header><a class="logo" href="/">Share<span>Mate</span></a>
 <button type="button" class="btn sub" data-action="theme">다크/라이트</button></header>
 ${body}
 <footer>ShareMate가 지정 계정을 준비하는 방식입니다. 주최자를 찾을 필요가 없습니다. 막히면 24시간 내 미해결 시 남은 기간을 일할 계산해 환불합니다 (30일 기준, 사용한 일수 제외). 테스트 단계에서는 실제 카드 청구가 없습니다.</footer></div>
 <script>
 document.body.dataset.theme=localStorage.getItem('sm-theme')||'dark';
 document.addEventListener('click',e=>{const b=e.target.closest('[data-action="theme"]');if(b){const t=document.body.dataset.theme==='dark'?'light':'dark';document.body.dataset.theme=t;localStorage.setItem('sm-theme',t);}});
 </script></body></html>`;
}
function card(s,c){
 const now=c.remaining>0;
 return `<a class="card" href="/service/${s.id}" target="_blank" rel="noopener">
 <img class="logoimg" src="https://www.google.com/s2/favicons?domain=${s.domain}&sz=128" alt="${esc(s.name)} 로고" onerror="this.style.display='none'">
 <div class="mut">${esc(s.cat)}</div><h2 style="margin:6px 0">${esc(s.name)}</h2>
 <div class="price">${aud(s.price)}<span class="mut" style="font-size:15px">/월</span></div>
 <div class="mut">수수료 포함 · 약정 없음</div>
 <p>${now?`<span class="badge now">⚡ 즉시 이용 · ${c.remaining}자리 남음</span>`:`<span class="badge waitb">대기 안내 · 대기 ${c.wait}명</span>`}</p>
 <span class="btn" style="width:100%;text-align:center">${now?"바로 시작하기":"대기 안내 보기"}</span></a>`;
}
async function home(env){
 await ensure(env);const c=await counts(env);
 return html(layout("호주 구독 공유",`
 <section class="hero"><h1>구독, 혼자 내지 마세요</h1>
 <p class="mut" style="font-size:18px">ShareMate가 계정을 미리 준비합니다. 서비스만 고르고 결제하면 바로 이용할 수 있어요. 주최자를 찾을 필요가 없습니다.</p></section>
 <div class="steps">
  <div class="step"><b>1. 서비스 선택</b><br><span class="mut">원하는 서비스를 고르세요</span></div>
  <div class="step"><b>2. 결제</b><br><span class="mut">수수료 포함 월 금액, 약정 없음</span></div>
  <div class="step"><b>3. 즉시 이용</b><br><span class="mut">자리가 있으면 바로 이용</span></div>
 </div>
 <div class="grid">${SERVICES.map(s=>card(s,c[s.id])).join("")}</div>
 <div class="panel"><h2>환불은요?</h2>
 <p class="mut">이용이 막히면 신고해 주세요. 24시간 안에 해결되지 않으면 취소하고, 사용한 일수를 뺀 남은 기간을 일할 계산해 환불합니다 (30일 기준).</p></div>`));
}
async function detail(env,id){
 const s=byId(id);if(!s)return html(layout("없음","<h1>없는 서비스입니다</h1><p><a class='btn' href='/'>홈으로</a></p>"),404);
 await ensure(env);const c=(await counts(env))[id];const now=c.remaining>0;
 return html(layout(s.name,`
 <p><a href="/">← 전체 서비스</a></p>
 <div class="panel">
 <img class="logoimg" src="https://www.google.com/s2/favicons?domain=${s.domain}&sz=128" alt="${esc(s.name)} 로고" onerror="this.style.display='none'">
 <h1>${esc(s.name)}</h1><p class="mut">${esc(s.desc)}</p>
 <p>${now?`<span class="badge now">⚡ 즉시 이용 · ${c.remaining}자리 남음</span>`:`<span class="badge waitb">자리 마감 · 대기 ${c.wait}명</span>`}</p>
 <table>
 <tr><td>월 금액 (수수료 포함)</td><td><b>${aud(s.price)}/월</b></td></tr>
 <tr><td>혼자 가입하면</td><td>${esc(s.orig)}</td></tr>
 <tr><td>계정 준비</td><td>ShareMate 지정 계정 (주최자 모집 없음)</td></tr>
 <tr><td>약정</td><td>없음 · 이번 달만 부담</td></tr>
 <tr><td>환불</td><td>24시간 내 미해결 시 남은 기간 일할 계산 환불</td></tr>
 </table>
 <div class="warn">⚠️ ${esc(s.warn)} 막히면 신고해 주세요. 24시간 내 미해결 시 취소하고 남은 기간을 일할 계산해 환불합니다.</div>
 ${now?`
 <h2>바로 시작하기</h2>
 <form id="payForm">
  <label>이름<input name="name" required placeholder="이름"></label>
  <label>이메일<input name="email" type="email" required placeholder="you@example.com"></label>
  <label style="font-weight:400"><input type="checkbox" name="agree" style="width:auto" required> 막힐 수 있다는 안내와 일할 계산 환불 조건을 확인했습니다</label>
  <p><button type="submit" class="btn" data-action="pay" style="width:100%">${aud(s.price)} 결제하기 (Google Pay·Apple Pay·카드 · Stripe 테스트 · 실제 청구 없음)</button></p>
  <p id="msg" class="mut"></p>
 </form>`:`
 <h2>지금은 자리가 없습니다</h2>
 <p class="mut">자리가 나면 이 화면에서 바로 시작할 수 있습니다.</p>
`}
 </div>
 <script>
 const sid=${JSON.stringify(id)};
 const pf=document.getElementById('payForm');
 if(pf)pf.addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(pf);const msg=document.getElementById('msg');msg.textContent='처리 중…';
  const r=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({serviceId:sid,name:f.get('name'),email:f.get('email')})});
  const d=await r.json();if(!r.ok){msg.textContent=d.error||'실패했습니다';return;}
  if(d.status==='waiting'){msg.textContent='자리가 마감됐습니다. 현재 대기 '+d.waiting+'명';return;}
  if(d.checkoutUrl){location.href=d.checkoutUrl;return;} location.href='/my/'+d.accessKey;});
 </script>`));
}
async function myPage(env,key,reqUrl){
 await ensure(env);
 let o=await env.DB.prepare("SELECT * FROM pickle_orders WHERE access_key=?").bind(key).first();
 if(!o)return html(layout("없음","<h1>주문을 찾을 수 없습니다</h1>"),404);
 const sid=reqUrl&&reqUrl.searchParams.get("session_id");
 if(sid&&env.STRIPE_SECRET_KEY&&o.status!=="confirmed"){
  try{const sr=await fetch("https://api.stripe.com/v1/checkout/sessions/"+encodeURIComponent(sid),{headers:{authorization:"Bearer "+env.STRIPE_SECRET_KEY}});
   const sd=await sr.json();
   if(sd&&sd.payment_status==="paid"&&sd.metadata&&sd.metadata.access_key===key){await env.DB.prepare("UPDATE pickle_orders SET status='confirmed' WHERE id=?").bind(o.id).run();o={...o,status:"confirmed"};}
  }catch(e){}
 }
 const s=byId(o.service_id);
 const days=Math.max(0,Math.floor((Date.now()-new Date(o.created_at.replace(" ","T")+"Z").getTime())/86400000));
 const refund=Math.round(o.amount*Math.max(0,30-days)/30*100)/100;
 return html(layout("내 자리",`
 <div class="panel"><h1>${esc(s?s.name:o.service_id)} 이용 준비 완료</h1>
 <p><span class="badge now">⚡ 즉시 이용</span></p>
 <table>
 <tr><td>결제 금액 (테스트)</td><td>${aud(o.amount)}/월 · 실제 청구 없음</td></tr>
 <tr><td>계정</td><td>ShareMate 지정 계정 자리 배정 완료</td></tr>
 <tr><td>이용 안내</td><td>테스트 단계에서는 실제 로그인 정보가 전달되지 않습니다. 정식 오픈 시 이 화면에서 이용 정보를 안내합니다.</td></tr>
 <tr><td>사용 일수</td><td>${days}일 / 30일 · 지금 취소하면 일할 계산 환불 예정 ${aud(refund)}</td></tr>
 </table>
 <div class="warn">이용이 막히면 아래 버튼으로 신고해 주세요. 24시간 내 미해결 시 남은 기간을 일할 계산해 환불합니다.</div>
 <button type="button" class="btn sub" data-action="problem" id="problemBtn">이용이 안 돼요</button>
 <p id="msg" class="mut"></p></div>
 <script>
 document.getElementById('problemBtn').addEventListener('click',async()=>{
  const r=await fetch('/api/problem',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({accessKey:${JSON.stringify(key)}})});
  const d=await r.json();document.getElementById('msg').textContent=r.ok?('신고 접수됐습니다. 24시간 내 미해결 시 일할 계산 환불 예정액 '+d.refundText):(d.error||'실패');});
 </script>`));
}
export default{
 async fetch(req,env){
  const u=new URL(req.url);const p=u.pathname;
  try{
   if(p==="/")return home(env);
   if(p.startsWith("/service/"))return detail(env,decodeURIComponent(p.slice(9)));
   if(p.startsWith("/my/"))return myPage(env,decodeURIComponent(p.slice(4)),u);
   if(p==="/api/orders"&&req.method==="POST"){
    await ensure(env);const b=await req.json();const s=byId(b.serviceId);
    if(!s)return json({error:"없는 서비스입니다"},404);
    const email=String(b.email||"").trim().toLowerCase(),name=String(b.name||"").trim();
    if(!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return json({error:"이름과 이메일을 확인해 주세요"},400);
    const dup=await env.DB.prepare("SELECT access_key FROM pickle_orders WHERE service_id=? AND email=? AND status IN ('paid_test','confirmed')").bind(s.id,email).first();
    if(dup)return json({status:"paid_test",accessKey:dup.access_key,amount:s.price,duplicate:true});
    const c=(await counts(env))[s.id];
    if(c.remaining<=0)return json({status:"waiting",waiting:c.wait});
    const key=uid("my");const oid=uid("ord");
    if(env.STRIPE_SECRET_KEY){
     const origin=u.origin;
     const form=new URLSearchParams();
     form.set("mode","payment");form.set("managed_payments[enabled]","false");form.set("allowed_payment_method_types[0]","card");form.set("wallet_options[link][display]","never");form.set("success_url",origin+"/my/"+key+"?session_id={CHECKOUT_SESSION_ID}");form.set("cancel_url",origin+"/service/"+s.id);
     form.set("customer_email",email);form.set("metadata[access_key]",key);form.set("metadata[service_id]",s.id);
     form.set("line_items[0][quantity]","1");form.set("line_items[0][price_data][currency]","aud");
     form.set("line_items[0][price_data][unit_amount]",String(Math.round(s.price*100)));
     form.set("line_items[0][price_data][product_data][name]","ShareMate "+s.name+" 월 자리");
     const sr=await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",headers:{authorization:"Bearer "+env.STRIPE_SECRET_KEY,"content-type":"application/x-www-form-urlencoded"},body:form});
     const sd=await sr.json();
     if(!sr.ok||!sd.url)return json({error:"Stripe 결제창을 열 수 없습니다",detail:sd&&sd.error&&sd.error.message},502);
     await env.DB.prepare("INSERT INTO pickle_orders (id,service_id,name,email,amount,status,access_key) VALUES (?,?,?,?,?,'pending',?)").bind(oid,s.id,name,email,s.price,key).run();
     return json({status:"checkout",checkoutUrl:sd.url,accessKey:key,amount:s.price});
    }
    await env.DB.prepare("INSERT INTO pickle_orders (id,service_id,name,email,amount,status,access_key) VALUES (?,?,?,?,?,'paid_test',?)").bind(oid,s.id,name,email,s.price,key).run();
    return json({status:"paid_test",accessKey:key,amount:s.price});
   }
   if(p==="/api/problem"&&req.method==="POST"){
    await ensure(env);const b=await req.json();
    const o=await env.DB.prepare("SELECT * FROM pickle_orders WHERE access_key=?").bind(String(b.accessKey||"")).first();
    if(!o)return json({error:"주문을 찾을 수 없습니다"},404);
    await env.DB.prepare("UPDATE pickle_orders SET status='problem' WHERE id=?").bind(o.id).run();
    const days=Math.max(0,Math.floor((Date.now()-new Date(o.created_at.replace(" ","T")+"Z").getTime())/86400000));
    const refund=Math.round(o.amount*Math.max(0,30-days)/30*100)/100;
    return json({ok:true,refund,refundText:aud(refund),usedDays:days});
   }
   if(p==="/api/services"){await ensure(env);const c=await counts(env);return json({services:SERVICES.map(s=>({...s,...c[s.id]}))});}
   return html(layout("없음","<h1>페이지를 찾을 수 없습니다</h1><p><a class='btn' href='/'>홈으로</a></p>"),404);
  }catch(e){return json({error:String(e&&e.message||e)},500);}
 }
};
