// ShareMate Cloudflare Worker v1 (2026-12-27) - latest MVP screen + D1 DB
// Deployed: https://sharemate.youngjojo062.workers.dev/
const DETAIL = {
  netflix:{orig:"프리미엄 A$28.99/월",seats:"추가 멤버 최대 2명",invite:"초대 링크 사전 저장 후 자동 전달",addr:"추가 멤버는 다른 거주지 가능",domain:"netflix.com",official:"https://www.netflix.com/account"},
  youtube:{orig:"가족 요금제 A$39.99/월",seats:"최대 6명",invite:"가족 그룹 이메일 초대",addr:"같은 거주지 필수 · 낯선 사람 자리 등록 차단",domain:"youtube.com",official:"https://www.youtube.com/premium"},
  spotify:{orig:"Family A$27.99/월",seats:"최대 6계정",invite:"초대 링크",addr:"같은 주소 필수",domain:"spotify.com",official:"https://www.spotify.com/premium"},
  disney:{orig:"프리미엄 A$24.99/월",seats:"추가 멤버 1명",invite:"공식 추가 멤버 초대",addr:"추가 멤버는 다른 거주지 가능",domain:"disneyplus.com",official:"https://www.disneyplus.com"},
  "google-ai":{orig:"A$32.99/월",seats:"가족 그룹 최대 6명",invite:"가족 그룹 초대",addr:"같은 국가 · 그룹 변경 12개월 제한",domain:"gemini.google.com",official:"https://one.google.com"},
  ms365:{orig:"Family A$18/월 (연 A$179)",seats:"최대 6명",invite:"이메일 초대",addr:"각자 Microsoft 계정 사용",domain:"microsoft.com",official:"https://www.microsoft.com/microsoft-365"},
  nordpass:{orig:"Family 6계정 (USD 프로모션 가격)",seats:"최대 6계정",invite:"이메일 초대",addr:"각자 독립 계정",domain:"nordpass.com",official:"https://nordpass.com"},
  duolingo:{orig:"Super Family 연 A$174.99",seats:"최대 6명",invite:"초대 링크",addr:"친구 포함 가능",domain:"duolingo.com",official:"https://www.duolingo.com"},
  quizlet:{orig:"Family 연 US$83.99",seats:"최대 5계정",invite:"초대 링크/이메일",addr:"친구 포함 가능",domain:"quizlet.com",official:"https://quizlet.com"},
  nintendo:{orig:"Family 연 A$54.95",seats:"최대 8계정",invite:"가족 그룹 초대",addr:"각자 Nintendo 계정",domain:"nintendo.com",official:"https://www.nintendo.com"}
};

// 최대 공유 요금제 기준 (호주 AUD, 2026-12-27 확인). total=주최자가 내는 월 총액, maxPeople=주최자 포함 최대 인원, solo=혼자 낼 때 월 요금
const FEE=1.15; // 플랫폼 수수료 15% 포함
const PLANS={
 netflix:{plan:"Premium + 추가 멤버 2명",total:46.97,maxPeople:3,solo:28.99},
 youtube:{plan:"YouTube Premium Family",total:39.99,maxPeople:6,solo:16.99},
 spotify:{plan:"Spotify Premium Family",total:27.99,maxPeople:6,solo:15.99},
 disney:{plan:"Disney+ Premium + 추가 멤버 1명",total:32.98,maxPeople:2,solo:24.99},
 "google-ai":{plan:"Google AI Pro 가족 그룹",total:32.99,maxPeople:6,solo:32.99},
 ms365:{plan:"Microsoft 365 Family",total:18,maxPeople:6,solo:12},
 nordpass:{plan:"NordPass Family (프로모션)",total:3.39,maxPeople:6,solo:3.39},
 duolingo:{plan:"Duolingo Super Family (연 A$174.99)",total:14.58,maxPeople:6,solo:12.99},
 quizlet:{plan:"Quizlet Family (연 US$83.99)",total:10.50,maxPeople:5,solo:10.50},
 nintendo:{plan:"Nintendo Switch Online Family (연 A$54.95)",total:4.58,maxPeople:8,solo:2.50}
};
const perPerson=(id,people)=>{const pl=PLANS[id];if(!pl)return null;const n=Math.max(2,Math.min(pl.maxPeople,people||pl.maxPeople));return pl.total/n*FEE;};
const aud=v=>"A$"+Number(v).toFixed(2);
const savingOf=id=>{const pl=PLANS[id];const pp=perPerson(id,pl.maxPeople);return {pp,save:pl.solo-pp,rate:pl.solo>0?Math.round((pl.solo-pp)/pl.solo*100):0};};
function peopleTable(id){
 const pl=PLANS[id];let rows="";
 for(let n=2;n<=pl.maxPeople;n++){const pp=perPerson(id,n);rows+=`<tr${n===pl.maxPeople?' style="font-weight:800"':''}><td>${n}명${n===pl.maxPeople?" (최대)":""}</td><td>${aud(pp)}/월</td><td>혼자 대비 ${aud(Math.max(0,pl.solo-pp))} 절약</td></tr>`;}
 return `<table><tr><th>공유 인원 (주최자 포함)</th><th>1인당 (수수료 포함)</th><th>절약</th></tr>${rows}</table><p class="muted" style="font-size:12px">인원이 늘어날수록 1인당 요금이 내려갑니다. 1인당 = 요금제 총액 ÷ 현재 인원 × 수수료 15% 포함.</p>`;
}
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));


const ICONS = {
  "전체":'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  "스트리밍":'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 8.5v7l6-3.5z"/></svg>',
  "음악":'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  "영상·음악":'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor" stroke="none"/></svg>',
  "AI·업무":'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z"/><path d="M19 15l.9 3.1L23 19l-3.1.9L19 23l-.9-3.1L15 19l3.1-.9z"/></svg>',
  "업무":'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  "보안":'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l8 3v6c0 5-3.5 9.3-8 11-4.5-1.7-8-6-8-11V5z"/><path d="M9 12l2 2 4-4"/></svg>',
  "학습":'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>',
  "게임":'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 12h4M8 10v4"/><circle cx="16" cy="11" r="1" fill="currentColor"/><circle cx="18.5" cy="13.5" r="1" fill="currentColor"/><path d="M17.3 5H6.7a4.7 4.7 0 0 0-4.6 5.6l.9 4.8A2.5 2.5 0 0 0 5.5 17c.6 0 1.2-.3 1.6-.8L8.6 14h6.8l1.5 2.2c.4.5 1 .8 1.6.8a2.5 2.5 0 0 0 2.5-1.6l.9-4.8A4.7 4.7 0 0 0 17.3 5z"/></svg>'
};
const catIcon = c => '<span class="catIcon" aria-hidden="true">'+(ICONS[c]||ICONS["전체"])+'</span>';


const DEMO_SEATS = {
  netflix:{host:"민준 K.",remaining:2,total:2,instant:true},
  youtube:{host:"같은 거주지 가족만",remaining:0,total:5,instant:false},
  spotify:{host:"같은 주소 가족만",remaining:0,total:5,instant:false},
  disney:{host:"Sarah M.",remaining:1,total:1,instant:true},
  "google-ai":{host:"대기 중",remaining:0,total:5,instant:false},
  ms365:{host:"지현 P.",remaining:3,total:5,instant:true},
  nordpass:{host:"Alex T.",remaining:4,total:5,instant:true},
  duolingo:{host:"수아 L.",remaining:3,total:5,instant:true},
  quizlet:{host:"현우 J.",remaining:2,total:4,instant:true},
  nintendo:{host:"Emma W.",remaining:5,total:7,instant:true}
};
const num = v => { const m=String(v||"").match(/[0-9]+(\.[0-9]+)?/); return m?parseFloat(m[0]):null; };
// 여러 명이 공유 가능한 시작 10개 서비스만 주최자 등록 가능
const SHAREABLE = {
  netflix:{max:2,total:28.99,seat:9.93}, youtube:{max:5,total:39.99,seat:6.24,sameHousehold:true},
  spotify:{max:5,total:27.99,seat:7.14,sameHousehold:true}, disney:{max:1,total:24.99,seat:7.49},
  "google-ai":{max:5,total:32.99,seat:8.04}, ms365:{max:5,total:18,seat:4.72},
  nordpass:{max:5,total:15,seat:3.85}, duolingo:{max:5,total:14.58,seat:4.71},
  quizlet:{max:4,total:10.5,seat:4.00}, nintendo:{max:7,total:4.58,seat:2.91}
};
const json = (obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{"content-type":"application/json;charset=utf-8"}});
const uid = pfx => pfx+"_"+crypto.randomUUID();
async function ensureSchema(env){
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS seat_invite_links (id TEXT PRIMARY KEY, host_seat_id TEXT NOT NULL, invite_link TEXT NOT NULL, assigned_order_id TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
  for(const [t,c,ty] of [["host_seats","host_name","TEXT"],["host_seats","host_email","TEXT"],["host_seats","visibility","TEXT"],["host_seats","country","TEXT"],["orders","participant_email","TEXT"],["orders","participant_name","TEXT"],["orders","service_id","TEXT"],["orders","stripe_session_id","TEXT"]]){
    try{ await env.DB.prepare(`ALTER TABLE ${t} ADD COLUMN ${c} ${ty}`).run(); }catch(e){}
  }
}
async function upsertUser(env,email,name,role){
  const ex=await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();
  if(ex) return ex.id;
  const id=uid("user");
  await env.DB.prepare("INSERT INTO users (id,email,name,role) VALUES (?,?,?,?)").bind(id,email,name||"",role).run();
  return id;
}
async function handleApi(request,env,url){
  // 스키마 마이그레이션은 배포 시 1회 실행 완료 (seat_invite_links, host_seats/orders 추가 컬럼)
  let body={}; try{ body=await request.json(); }catch(e){}
  if(url.pathname==="/api/host-seats" && request.method==="POST"){
    const cfg=SHAREABLE[body.serviceId];
    if(!cfg) return json({error:"공유 가능한 서비스만 등록할 수 있습니다."},400);
    const seats=parseInt(body.seats)||0;
    if(seats<1||seats>cfg.max) return json({error:`이 서비스는 최대 ${cfg.max}자리까지 등록할 수 있습니다.`},400);
    if(cfg.sameHousehold && !body.sameHousehold) return json({error:"같은 거주지 가족만 참여할 수 있는 서비스입니다. 같은 거주지 확인이 필요합니다."},400);
    if(!body.email||!String(body.email).includes("@")) return json({error:"이메일을 입력해주세요."},400);
    const links=(body.inviteLinks||[]).map(x=>String(x||"").trim()).filter(Boolean);
    if(links.length<seats) return json({error:`초대 링크를 자리 수(${seats}개)만큼 미리 저장해야 공개·결제가 가능합니다.`},400);
    if(!body.terms) return json({error:"약관 준수 확인이 필요합니다."},400);
    const hostId=await upsertUser(env,body.email,body.name,"host");
    const seatId=uid("seat");
    const seatPrice=Number(body.seatPrice)||cfg.seat;
    await env.DB.prepare("INSERT INTO host_seats (id,host_id,service_id,seat_price_aud,seats_total,seats_remaining,status,host_name,host_email,visibility,country) VALUES (?,?,?,?,?,?,'open',?,?,?,?)")
      .bind(seatId,hostId,body.serviceId,seatPrice,seats,seats,body.name||"",body.email,body.visibility||"public",body.country||"AU").run();
    for(const link of links.slice(0,seats)){
      await env.DB.prepare("INSERT INTO seat_invite_links (id,host_seat_id,invite_link) VALUES (?,?,?)").bind(uid("link"),seatId,link).run();
    }
    // 초대 링크 값은 응답에 노출하지 않음
    return json({ok:true,hostSeatId:seatId,serviceId:body.serviceId,seatsTotal:seats,seatsRemaining:seats,status:"open",testData:!!body.testData});
  }
  if(url.pathname==="/api/orders" && request.method==="POST"){
    const cfg=SHAREABLE[body.serviceId];
    if(!cfg) return json({error:"공유 가능한 서비스만 참여할 수 있습니다."},400);
    if(!body.email||!String(body.email).includes("@")) return json({error:"이메일을 입력해주세요."},400);
    if(!body.terms) return json({error:"제약사항 확인이 필요합니다."},400);
    // 금액은 서버 기준 자리 가격 사용 (클라이언트 금액 신뢰 안 함)
    let amount=perPerson(body.serviceId,PLANS[body.serviceId].maxPeople);
    try{ const svc=await env.DB.prepare("SELECT name FROM services WHERE id=?").bind(body.serviceId).first();
      if(svc) body._svcName=svc.name; }catch(e){}
    const participantId=await upsertUser(env,body.email,body.name,"participant");
    const orderId=uid("order");
    // 열린 자리 + 미사용 초대 링크 찾기
    const seat=await env.DB.prepare("SELECT * FROM host_seats WHERE service_id=? AND status='open' AND seats_remaining>0 ORDER BY created_at ASC").bind(body.serviceId).first();
    const hostSeatId=seat?seat.id:("demo-"+body.serviceId);
    if(seat){const joined=(seat.seats_total-seat.seats_remaining);const people=Math.min(PLANS[body.serviceId].maxPeople,joined+2);amount=Math.round(perPerson(body.serviceId,people)*100)/100;}
    // TODO: Stripe 연결 후 실제 결제로 교체. env.STRIPE_SECRET_KEY가 있으면 Stripe Checkout으로 보낸다. 키는 코드/GitHub에 넣지 않고 Worker 비밀 변수로만 등록.
    if(env.STRIPE_SECRET_KEY){
      await env.DB.prepare("INSERT INTO orders (id,participant_id,host_seat_id,amount_aud,status,participant_email,participant_name,service_id) VALUES (?,?,?,?, 'pending',?,?,?)")
        .bind(orderId,participantId,hostSeatId,amount,body.email,body.name||"",body.serviceId).run();
      const origin=url.origin;
      const form=new URLSearchParams();
      form.set("mode","payment");
      form.set("success_url",origin+"/?payment=success&order="+orderId);
      form.set("cancel_url",origin+"/?payment=cancel&order="+orderId);
      form.set("customer_email",body.email);
      form.set("line_items[0][quantity]","1");
      form.set("line_items[0][price_data][currency]","aud");
      form.set("line_items[0][price_data][unit_amount]",String(Math.round(amount*100)));
      form.set("line_items[0][price_data][product_data][name]","ShareMate "+(body._svcName||body.serviceId)+" 자리 (1개월)");
      form.set("metadata[order_id]",orderId);
      form.set("metadata[service_id]",body.serviceId);
      const res=await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",
        headers:{Authorization:"Bearer "+env.STRIPE_SECRET_KEY,"content-type":"application/x-www-form-urlencoded"},body:form});
      const data=await res.json().catch(()=>({}));
      if(!res.ok||!data.url) return json({error:"Stripe 결제 페이지를 만들지 못했습니다.",detail:data&&data.error?data.error.message:res.status},502);
      try{ await env.DB.prepare("UPDATE orders SET stripe_session_id=? WHERE id=?").bind(data.id,orderId).run(); }catch(e){}
      return json({ok:true,mode:"stripe",orderId,checkoutUrl:data.url,amountAud:amount});
    }
    // 테스트 결제: 실제 카드 청구 없음
    let inviteLink=null, remaining=null;
    if(seat){
      const link=await env.DB.prepare("SELECT * FROM seat_invite_links WHERE host_seat_id=? AND assigned_order_id IS NULL ORDER BY created_at ASC").bind(seat.id).first();
      await env.DB.prepare("INSERT INTO orders (id,participant_id,host_seat_id,amount_aud,status,participant_email,participant_name,service_id) VALUES (?,?,?,?, 'paid_test',?,?,?)")
        .bind(orderId,participantId,hostSeatId,amount,body.email,body.name||"",body.serviceId).run();
      if(link){
        await env.DB.prepare("UPDATE seat_invite_links SET assigned_order_id=? WHERE id=?").bind(orderId,link.id).run();
        inviteLink=link.invite_link;
      }
      await env.DB.prepare("UPDATE host_seats SET seats_remaining=seats_remaining-1 WHERE id=? AND seats_remaining>0").bind(seat.id).run();
      const after=await env.DB.prepare("SELECT seats_remaining FROM host_seats WHERE id=?").bind(seat.id).first();
      remaining=after?after.seats_remaining:null;
    }else{
      await env.DB.prepare("INSERT INTO orders (id,participant_id,host_seat_id,amount_aud,status,participant_email,participant_name,service_id) VALUES (?,?,?,?, 'paid_test',?,?,?)")
        .bind(orderId,participantId,hostSeatId,amount,body.email,body.name||"",body.serviceId).run();
      inviteLink="https://sharemate.example/invite/test-"+body.serviceId+"-"+orderId.slice(-6);
    }
    return json({ok:true,mode:"test",orderId,amountAud:amount,inviteLink,seatsRemaining:remaining,
      message:"테스트 결제 완료 · 실제 카드 청구 없음 · 초대 링크가 자동 전달됐습니다.",testData:true});
  }
  return json({error:"not found"},404);
}


export default {
  async fetch(request, env) {
    const url=new URL(request.url);
    if(url.pathname.startsWith('/api/')) return handleApi(request,env,url);

    if(url.pathname.startsWith('/service/')){
      const id=decodeURIComponent(url.pathname.slice(9));
      const pl=PLANS[id], d=DETAIL[id];
      if(!pl||!d) return new Response("서비스를 찾을 수 없습니다.",{status:404,headers:{"content-type":"text/plain;charset=utf-8"}});
      let svc=null, seatRow=null;
      try{ svc=await env.DB.prepare("SELECT * FROM services WHERE id=?").bind(id).first(); }catch(e){}
      try{ seatRow=await env.DB.prepare("SELECT * FROM host_seats WHERE service_id=? AND status='open' AND seats_remaining>0 ORDER BY created_at ASC").bind(id).first(); }catch(e){}
      const name=svc?svc.name:id;
      const demo=DEMO_SEATS[id]||{host:"주최자 모집 중",remaining:0,instant:false};
      const hostName=seatRow?(seatRow.host_name||"등록된 주최자"):demo.host;
      const remaining=seatRow?seatRow.seats_remaining:demo.remaining;
      const joined=seatRow?(seatRow.seats_total-seatRow.seats_remaining):0;
      const people=Math.min(pl.maxPeople,joined+2);
      const pp=Math.round(perPerson(id,people)*100)/100;
      const sv=savingOf(id);
      const page=`<!doctype html><html lang="ko" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(name)} — ShareMate</title>
<style>:root{--bg:#0f1117;--surface:#1a1d27;--text:#eef1f6;--muted:#9aa3b2;--line:#2a2f3d;--accent:#2fd39a;--accent-soft:#123128}
*{box-sizing:border-box}body{font-family:system-ui,sans-serif;margin:0;background:var(--bg);color:var(--text);line-height:1.55}
.topbar{background:#080a0f;text-align:center;padding:10px;font-size:13px;font-weight:600}
main{max-width:860px;margin:auto;padding:32px 16px 56px}.card{background:var(--surface);border:1px solid var(--line);border-radius:22px;padding:26px;margin:18px 0}
h1{font-size:36px;margin:8px 0}h2{margin:0 0 10px}.muted{color:var(--muted)}table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid var(--line);padding:9px;text-align:left}
.price{font-size:34px;font-weight:800}.off{background:var(--accent-soft);color:var(--accent);border-radius:999px;padding:3px 11px;font-size:13px;font-weight:800}
.btn{background:#12b981;color:#fff;border:0;border-radius:999px;padding:14px 24px;font-weight:800;cursor:pointer;font-size:16px;width:100%}
.btn:disabled{opacity:.45}input{width:100%;padding:12px;border:1px solid var(--line);border-radius:12px;margin:6px 0 12px;background:var(--bg);color:var(--text)}
.logo{width:64px;height:64px;border-radius:18px;background:#fff;padding:8px;object-fit:contain}
a{color:var(--accent)}</style></head><body>
<div class="topbar">런칭 전 테스트 모델 · 실제 결제·실제 계정 공유 없음</div><main>
<p><a href="/" target="_blank" rel="noopener noreferrer">← ShareMate 홈 (새 탭)</a></p>
<img class="logo" src="https://www.google.com/s2/favicons?domain=${esc(d.domain)}&sz=128" alt="${esc(name)} 로고">
<h1>${esc(name)}</h1><p class="muted">${esc(pl.plan)} · 최대 ${pl.maxPeople}명 (주최자 포함) · 요금제 총 ${aud(pl.total)}/월</p>
<div class="price">${aud(pp)}<span style="font-size:15px;color:var(--muted)"> /월 1인당 · 현재 ${people}명 기준 · 수수료 포함</span> ${sv.rate>0?`<span class="off">최대 인원 시 혼자 대비 -${sv.rate}%</span>`:""}</div>
<div class="card"><h2>주최자 정보</h2><p><b>${esc(hostName)}</b>${seatRow?"":" <span class=off>테스트 데이터</span>"} · 남은 자리 <b>${remaining}개</b> · ${remaining>0?"결제 즉시 초대 링크 자동 전달":"대기 신청"}</p>
<p class="muted">주최자는 공식 사이트에서 먼저 구매한 구독의 빈자리를 등록합니다. <a href="${esc(d.official)}" target="_blank" rel="noopener noreferrer">공식 사이트 열기 ↗</a></p></div>
<div class="card"><h2>신청자가 지불할 금액 · 인원별 요금</h2>${peopleTable(id)}
<p>현재 신청 시 <b>${aud(pp)}/월</b> (현재 ${people}명 기준). 인원이 늘어나면 다음 달부터 더 낮은 1인당 요금이 적용됩니다. 약정 없음 · 해지 시 당월분만 부담.</p></div>
<div class="card"><h2>혜택</h2><p>혼자 낼 때 ${aud(pl.solo)}/월 대비 최대 인원 기준 1인당 ${aud(sv.pp)}/월, 월 ${aud(Math.max(0,sv.save))} · 연 ${aud(Math.max(0,sv.save*12))} 절약.</p><p>본인 계정으로 사용 · 비밀번호 공유 없음 · 공식 초대만 전달.</p></div>
<div class="card"><h2>제약사항</h2><p>· 초대 방식: ${esc(d.invite)} (${esc(d.seats)})</p><p>· 주소 조건: ${esc(d.addr)}</p>
${["youtube","spotify"].includes(id)?"<p>· 같은 거주지 조건이 있어 낯선 사람 자리 등록을 차단합니다.</p>":""}
<p>· 비밀번호 공유 금지 · 자리가 작동하지 않으면 24시간 내 신고 시 환불 검토</p></div>
<div class="card"><h2>참여하기 · ShareMate 안에서 결제</h2>
<p class="muted">주문 요약: ${esc(name)} · 주최자 ${esc(hostName)} · ${aud(pp)}/월 (수수료 포함)</p>
<label>이름</label><input id="coName" placeholder="이름">
<label>이메일</label><input id="coEmail" type="email" placeholder="you@example.com">
<label><input type="checkbox" id="coTerms" style="width:auto"> 제약사항(주소 조건·초대 방식·24시간 신고 환불·비밀번호 공유 금지)을 확인했습니다</label>
<p class="muted" style="font-size:13px">테스트 결제 · 실제 카드 청구 없음 (Stripe 비밀 키 등록 시 실제 결제 페이지로 이동)</p>
<button type="button" class="btn" id="coPay" disabled>결제하기 ${aud(pp)}</button>
<div id="coResult" style="margin-top:16px"></div></div>
</main><script>
var svcId=${JSON.stringify(id)};
function validate(){var ok=document.getElementById('coName').value.trim()&&document.getElementById('coEmail').value.includes('@')&&document.getElementById('coTerms').checked;document.getElementById('coPay').disabled=!ok;}
['coName','coEmail'].forEach(function(i){document.getElementById(i).addEventListener('input',validate);});
document.getElementById('coTerms').addEventListener('change',validate);
document.getElementById('coPay').addEventListener('click',async function(){
 var out=document.getElementById('coResult');out.textContent='결제 진행 중...';
 var res=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({serviceId:svcId,name:document.getElementById('coName').value,email:document.getElementById('coEmail').value,terms:true})});
 var data=await res.json().catch(function(){return{};});
 if(res.ok&&data.checkoutUrl){location.href=data.checkoutUrl;return;}
 if(res.ok){out.innerHTML='<b>결제 완료 (테스트 결제 · 실제 카드 청구 없음)</b><p>주문 '+data.orderId+' · A$'+Number(data.amountAud).toFixed(2)+'</p><p>초대 링크가 자동 전달됐습니다:</p><p><a href="'+data.inviteLink+'" target="_blank" rel="noopener noreferrer">'+data.inviteLink+'</a></p>';}
 else out.textContent='결제 실패: '+(data.error||res.status);
});
</`+`script></body></html>`;
      return new Response(page,{headers:{"content-type":"text/html;charset=utf-8"}});
    }
    let services = [];
    try {
      const r = await env.DB.prepare("SELECT id, category, name, seat_price, discount_rate FROM services").all();
      services = r.results || [];
    } catch (e) { services = []; }
    let seatRows = [];
    try {
      const hr = await env.DB.prepare("SELECT service_id, seats_total, seats_remaining, status, host_name FROM host_seats WHERE status='open'").all();
      seatRows = hr.results || [];
    } catch (e) { seatRows = []; }
    const order = ["netflix","youtube","spotify","disney","google-ai","ms365","nordpass","duolingo","quizlet","nintendo"];
    services.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
    const cards = services.map(s => {
      const d = DETAIL[s.id] || {};
      const real = seatRows.filter(r=>r.service_id===s.id);
      const isDemo = real.length===0;
      const demoSeat = DEMO_SEATS[s.id] || {host:"주최자 모집 중",remaining:0,total:0,instant:false};
      const remaining = isDemo ? demoSeat.remaining : real.reduce((a,r)=>a+(r.seats_remaining||0),0);
      const hostName = isDemo ? demoSeat.host : ((real[0]&&real[0].host_name)||"등록된 주최자 "+real.length+"명");
      const instant = isDemo ? demoSeat.instant : remaining>0;
      const origNum = num(d.orig), seatNum = num(s.seat_price);
      const saving = (origNum && seatNum && origNum>seatNum) ? "월 A$"+(origNum-seatNum).toFixed(2)+" · 연 A$"+((origNum-seatNum)*12).toFixed(2)+" 절약" : "원래 요금보다 저렴하게 이용";
      const logo = d.domain ? `<span class="logoWrap"><img class="svcLogo" src="https://www.google.com/s2/favicons?domain=${esc(d.domain)}&sz=128" alt="${esc(s.name)} 로고" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="logoFallback" style="display:none">${esc(s.name.charAt(0))}</span></span>` : "";
      const seatBadge = remaining>0 ? `<span class="seatBadge">${instant?"즉시 접근 · ":""}남은 자리 ${remaining}개</span>` : `<span class="seatBadge wait">대기 신청</span>`;
      const heart = '<button type="button" class="heart" data-action="heart" aria-label="찜하기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19.5 12.6L12 20l-7.5-7.4A5 5 0 1 1 12 6.2a5 5 0 1 1 7.5 6.4z"/></svg></button>';
      return `<article class="card svc" data-cat="${esc(s.category)}" data-name="${esc(s.name.toLowerCase())}">
        <div class="svcTop">${logo}${heart}</div>
        <h3>${esc(s.name)}</h3>
        <div class="cat">${catIcon(s.category)} ${esc(s.category)} · 미리보기</div>
        <div class="price">${PLANS[s.id]?aud(savingOf(s.id).pp):esc(s.seat_price)}<span> /월 · 최대 ${PLANS[s.id]?PLANS[s.id].maxPeople:"-"}명 기준 1인당</span>${PLANS[s.id]&&savingOf(s.id).rate>0?`<span class="off">혼자 대비 -${savingOf(s.id).rate}%</span>`:''}</div>
        <div class="cat">${PLANS[s.id]?esc(PLANS[s.id].plan)+" · 총 "+aud(PLANS[s.id].total)+"/월 · 최대 "+PLANS[s.id].maxPeople+"명":""}</div>
        <div class="hostMeta"><span class="hostName">${esc(hostName)}</span>${isDemo?'<span class="demoTag">테스트 데이터</span>':''}${seatBadge}</div>
        <a class="detailBtn" href="/service/${esc(s.id)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">${remaining>0?`잔여 ${remaining}자리 · 새 탭에서 자세히 보기`:'새 탭에서 자세히 보기'} <span aria-hidden="true">↗</span></a>
        <div class="detail" hidden>
          <div class="sec"><h4>주최자 정보</h4>
            <p><b>${esc(hostName)}</b> <span class="verify">인증 주최자</span>${isDemo?' <span class="demoTag">테스트 데이터</span>':''}</p>
            <p>남은 자리 <b>${remaining}개</b> · ${instant?"결제 즉시 초대 링크 자동 전달":"초대 준비 후 전달 / 대기 신청"}</p>
            <p class="muted">주최자는 공식 사이트에서 먼저 구매한 구독의 빈자리를 등록합니다.</p></div>
          <div class="sec"><h4>신청자가 지불할 금액</h4>
            <p class="payAmt">${esc(s.seat_price)}<span>/월</span></p>
            <p>플랫폼 수수료 포함 · 약정 없음 · 해지 시 당월분만 부담</p></div>
          <div class="sec"><h4>혜택</h4>
            <p>주최자 원래 요금 ${esc(d.orig||"-")} 대비 <b>${esc(s.discount_rate||"")}</b></p>
            <p>${saving}</p>
            <p>본인 계정으로 사용 · 비밀번호 공유 없음</p></div>
          <div class="sec"><h4>제약사항</h4>
            <p>· 초대 방식: ${esc(d.invite||"-")} (${esc(d.seats||"-")})</p>
            <p>· 주소 조건: ${esc(d.addr||"-")}</p>
            ${["youtube","spotify"].includes(s.id) ? "<p>· 같은 거주지 조건이 있어 낯선 사람 자리 등록을 차단합니다.</p>" : ""}
            <p>· 비밀번호 공유 금지, 공식 초대·라이선스 전달만 허용</p>
            <p>· 자리가 작동하지 않으면 24시간 내 신고 시 환불 검토</p></div>
          ${d.official ? `<div class="row" style="margin-top:14px">
            <button type="button" class="btn" data-action="checkout" data-id="${esc(s.id)}" data-name="${esc(s.name)}" data-price="${esc(s.seat_price)}" data-host="${esc(hostName)}" data-remain="${remaining}">참여하기</button>
            <a class="btn official" href="${esc(d.official)}" target="_blank" rel="noopener noreferrer">${logo} 공식 사이트 열기</a>
          </div><p class="muted" style="font-size:12px">참여·결제는 ShareMate 안에서 진행됩니다 · 테스트 결제에서는 실제 카드 청구가 없습니다.</p>` : ""}
        </div></article>`;
    }).join("");

    const html = `<!doctype html><html lang="ko" data-theme="dark"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>ShareMate — 호주 구독 공유</title>
<style>
:root{--bg:#fbfcfb;--surface:#ffffff;--text:#14201c;--muted:#6f7d78;--line:#e6ede9;--dark:#0f1f1a;--dark-text:#f2faf6;--accent:#0a7d5c;--accent-soft:#e2f4ec;--mint1:#dff5e9;--mint2:#bdeeda;--shadow:0 6px 24px rgba(20,60,45,.07)}
html[data-theme="dark"]{--bg:#0f1117;--surface:#1a1d27;--text:#eef1f6;--muted:#9aa3b2;--line:#2a2f3d;--dark:#080a0f;--dark-text:#eef1f6;--accent:#2fd39a;--accent-soft:#123128;--mint1:#16202b;--mint2:#10241d;--shadow:0 8px 28px rgba(0,0,0,.45)}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;margin:0;background:var(--bg);color:var(--text);line-height:1.55}
.topbar{position:sticky;top:0;z-index:20;background:var(--dark);color:var(--dark-text);text-align:center;padding:10px 14px;font-size:13px;font-weight:600}
header{background:var(--bg);color:var(--text);padding:22px 20px 8px}
.hwrap{max-width:1080px;margin:auto;display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap}
.logo{font-size:26px;font-weight:800;letter-spacing:-.5px;color:var(--accent)}.logo small{display:block;font-size:12px;font-weight:500;color:var(--muted);margin-top:2px}
#themeBtn{background:var(--surface);color:var(--text);border:1.5px solid var(--line);border-radius:999px;padding:8px 16px;cursor:pointer;font-weight:700;font-size:14px}
nav{display:flex;gap:8px;flex-wrap:wrap;margin:18px auto 0;max-width:1080px}
nav button{border:1.5px solid var(--line);background:var(--surface);color:var(--text);border-radius:999px;padding:8px 16px;cursor:pointer;font-size:14px;font-weight:600}
nav button.on{background:var(--text);color:var(--bg);border-color:var(--text)}
main{max-width:1080px;margin:auto;padding:32px 16px 48px}
.card{background:var(--surface);border-radius:22px;border:1px solid var(--line);padding:24px;box-shadow:var(--shadow)}
.hero{position:relative;overflow:hidden;background:linear-gradient(120deg,var(--mint1),var(--mint2));color:var(--text);border-radius:28px;padding:52px 44px;margin:28px 0;display:flex;gap:24px;align-items:center}
.heroText{position:relative;z-index:2;max-width:620px}
.heroArt{position:relative;flex:1;min-width:180px;height:220px}
.disc{position:absolute;right:10px;top:10px;width:200px;height:200px;border-radius:50%;background:radial-gradient(circle,#2b2b33 0 58%,#17171d 59% 100%);box-shadow:0 18px 40px rgba(0,0,0,.25)}
.discHole{position:absolute;right:82px;top:82px;width:56px;height:56px;border-radius:50%;background:var(--mint2);border:10px solid #f5b921}
.floatIcon{position:absolute;display:flex;align-items:center;justify-content:center;width:54px;height:54px;border-radius:16px;color:#fff;font-size:24px;box-shadow:0 10px 24px rgba(0,0,0,.18)}
.fi1{right:170px;top:6px;background:#7c4dff}.fi2{right:196px;bottom:18px;background:#12b981}.fi3{right:0;bottom:2px;background:#f5b921}
.searchBar{display:flex;align-items:center;gap:10px;background:var(--surface);border-radius:999px;padding:6px 6px 6px 18px;max-width:520px;box-shadow:var(--shadow)}
.searchBar svg{width:20px;height:20px;color:var(--muted);flex:none}
.searchBar input{border:0;margin:0;padding:10px 0;background:transparent}
.searchBar input:focus{outline:none}
.searchBar button{flex:none;width:44px;height:44px;border-radius:50%;border:0;background:var(--accent);color:#fff;font-size:20px;cursor:pointer}
.hero h1{margin:0 0 12px;font-size:44px;line-height:1.15;letter-spacing:-1.5px}.hero p{color:var(--muted);margin:0 0 24px;max-width:560px}
.btn{background:var(--accent);color:#fff;border:0;border-radius:999px;padding:12px 22px;font-weight:700;cursor:pointer;font-size:15px}
.hero .btn{background:var(--accent);color:#fff}
.btn.sub{background:transparent;color:var(--text);border:1.5px solid var(--line)}
.btn.ghost{background:var(--accent-soft);color:var(--accent)}
input,select,textarea{width:100%;padding:12px 14px;border:1px solid var(--line);border-radius:12px;margin:6px 0 12px;font-size:15px;background:var(--surface);color:var(--text)}
.hero input::placeholder{color:var(--muted)}
.row{display:flex;gap:12px;flex-wrap:wrap}.row>*{flex:1;min-width:160px}
.filters{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0 22px}
.filters button{display:inline-flex;align-items:center;gap:7px;border:1.5px solid var(--line);background:var(--surface);color:var(--text);border-radius:999px;padding:10px 18px;cursor:pointer;font-weight:600;font-size:14px;box-shadow:var(--shadow)}
.filters button svg{width:18px;height:18px}
.filters button.on{background:var(--text);color:var(--bg);border-color:var(--text)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:20px}
.count{color:var(--accent);font-size:20px}
.svc{cursor:pointer;transition:transform .15s,box-shadow .15s;display:flex;flex-direction:column}
.svcTop{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px}
.heart{background:none;border:0;cursor:pointer;color:var(--muted);padding:4px}.heart svg{width:22px;height:22px;display:block}
.heart.on{color:#e0245e}.heart.on svg{fill:#e0245e}
.detailBtn{margin-top:auto;width:100%;border:0;border-radius:14px;background:var(--accent-soft);color:var(--text);font-weight:700;font-size:14px;padding:13px;cursor:pointer;display:flex;justify-content:space-between;align-items:center}
.detailBtn:hover{background:var(--accent);color:#fff}
.svc:hover{transform:translateY(-3px);box-shadow:0 14px 34px rgba(20,60,45,.14)}
.cat{color:var(--muted);font-size:13px;display:flex;align-items:center;gap:6px}
.catIcon{display:inline-flex}.catIcon svg{width:16px;height:16px}
.svc h3{margin:0 0 2px;font-size:18px}
.price{font-size:26px;font-weight:800;margin:14px 0 4px;letter-spacing:-.5px;display:flex;align-items:center;gap:8px}.price span{font-size:13px;color:var(--muted);font-weight:500}
.off{display:inline-block;background:var(--accent-soft);color:var(--accent);font-weight:800;padding:3px 10px;border-radius:999px;font-size:12px}
.detail{margin-top:16px;border-top:1px solid var(--line);padding-top:12px;font-size:14px}.detail p{margin:6px 0}
details{background:var(--surface);border-radius:22px;border:1px solid var(--line);padding:20px 24px;margin:16px 0;box-shadow:var(--shadow)}
summary{font-weight:800;cursor:pointer;font-size:17px}
table{width:100%;border-collapse:collapse;margin:12px 0;font-size:14px}th,td{border-bottom:1px solid var(--line);padding:9px;text-align:left}
footer{background:var(--dark);color:var(--dark-text);font-size:13px;padding:36px 20px;line-height:1.7}
footer .fwrap{max-width:1080px;margin:auto;opacity:.85}
h2{margin:36px 0 8px;font-size:26px;letter-spacing:-.5px}.muted{color:var(--muted)}
.svcHead{display:flex;gap:14px;align-items:center}
.logoWrap{display:inline-flex;flex:none}
.svcLogo{width:52px;height:52px;border-radius:16px;object-fit:contain;background:#fff;border:1px solid var(--line);padding:7px;box-shadow:var(--shadow)}
.logoFallback{width:52px;height:52px;border-radius:16px;background:var(--accent);color:#fff;font-weight:800;font-size:20px;align-items:center;justify-content:center}
.btn.official{display:inline-flex;align-items:center;gap:8px;text-decoration:none;background:transparent;color:var(--text);border:2px solid var(--text)}
.btn.official .svcLogo{width:24px;height:24px;border-radius:6px;border:0;padding:0}
.btn.official .logoFallback{width:24px;height:24px;border-radius:6px;font-size:13px}
.policy{background:var(--accent-soft);border-radius:14px;padding:14px 16px;margin:12px 0;font-size:13px}
.policy p{margin:5px 0}
.hostMeta{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:14px;font-size:13px}
.hostName{font-weight:700}
.demoTag{background:var(--accent-soft);color:var(--accent);border-radius:999px;padding:2px 9px;font-size:11px;font-weight:800}
.seatBadge{background:#0a7d42;color:#fff;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:800}
.seatBadge.wait{background:var(--muted)}
.sec{border-top:1px solid var(--line);padding:12px 0 4px}
.sec h4{margin:0 0 6px;font-size:14px;letter-spacing:.2px}
.verify{background:#0a7d42;color:#fff;border-radius:999px;padding:2px 9px;font-size:11px;font-weight:800}
.payAmt{font-size:26px;font-weight:800;margin:2px 0}.payAmt span{font-size:13px;color:var(--muted);font-weight:500}
.detail .btn{text-decoration:none;text-align:center}
.wizard{display:grid;grid-template-columns:220px 1fr;gap:0;overflow:hidden;padding:0}
.wizSteps{background:#0d2b3e;color:#dff3ec;padding:28px 22px}
.wizSteps h3{color:#2fd39a;margin:0 0 22px;font-size:17px}
.wizSteps li{list-style:none;margin:14px 0;opacity:.65;font-weight:600}
.wizSteps li.on{opacity:1;color:#fff}.wizSteps li.done{opacity:1;color:#2fd39a}
.wizSteps ul{padding:0;margin:0}
.wizBody{padding:28px}
.svcPick{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:12px 0}
.svcPick button{border:1.5px solid var(--line);background:var(--surface);color:var(--text);border-radius:14px;padding:14px;cursor:pointer;font-weight:700;text-align:left}
.svcPick button.on{border-color:var(--accent);background:var(--accent-soft)}
.slotRow{display:flex;align-items:center;gap:14px;margin:14px 0}
.slotBtn{width:44px;height:44px;border-radius:50%;border:0;background:#12b981;color:#fff;font-size:24px;cursor:pointer}
.slotNum{font-size:26px;font-weight:800;min-width:70px;text-align:center;border:1.5px solid var(--line);border-radius:12px;padding:8px}
.calcBox{background:var(--bg);border:1px solid var(--line);border-radius:16px;padding:18px;margin:16px 0}
.calcBox .r{display:flex;justify-content:space-between;padding:7px 0}
.calcBox .save{background:#d9f7e3;color:#067647;border-radius:10px;padding:10px 12px;font-weight:800;margin-top:8px}
html[data-theme="dark"] .calcBox .save{background:#173a2e;color:#2fd39a}
.modalBg{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:50;display:flex;align-items:center;justify-content:center;padding:16px}
.modal{background:var(--surface);color:var(--text);border-radius:24px;max-width:520px;width:100%;max-height:92vh;overflow:auto;padding:28px}
@media(max-width:760px){.wizard{grid-template-columns:1fr}.wizSteps{padding:18px}.heroArt{display:none}.hero{padding:36px 24px}.hero h1{font-size:32px}}
</style></head><body>
<div class="topbar">런칭 전 테스트 모델 · 실제 결제·실제 계정 공유 없음 / 표시 가격은 예시이며 카드 청구는 이뤄지지 않습니다</div>
<header><div class="hwrap"><div class="logo">ShareMate<small>호주 구독 공유 · 공식 방식만</small></div><button type="button" id="themeBtn" data-action="theme">라이트 모드</button></div>
<nav id="tabs">
<button class="on" data-tab="home">홈·상품</button><button type="button" data-tab="check">테스트 체크리스트</button>
<button type="button" data-tab="dash">내 대시보드</button><button type="button" data-tab="noti">알림함</button><button type="button" data-tab="admin">관리자</button>
</nav></header>
<main>
<section id="tab-home">
  <div class="card"><h2 style="margin-top:0">테스트 참여자 시작</h2>
    <div class="row"><input id="tname" placeholder="이름"><input id="temail" type="email" placeholder="이메일"></div>
    <button type="button" class="btn" data-action="startTest">테스트 시작하기</button>
    <p class="muted" id="tmsg"></p></div>

  <div class="hero"><div class="heroText"><h1>함께 쓰는 구독,<br>가볍게 시작하세요.</h1>
    <p>관심 있는 서비스를 찾고 월 구독료를 비교해 보세요. 주최자가 먼저 구매한 구독의 빈자리를 나누고, 참여자는 수수료 포함 가격으로 공식 초대를 받습니다.</p>
    <div class="searchBar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><input id="q" placeholder="어떤 구독을 찾으세요?" ><button type="button" aria-label="검색" data-action="scroll" data-target="services">→</button></div>
    <div class="row" style="max-width:460px;margin-top:18px">
      <button type="button" class="btn" data-action="scroll" data-target="services">자리 참여하기</button>
      <button type="button" class="btn sub" data-action="scroll" data-target="host">내 구독 나누기</button>
    </div></div>
    <div class="heroArt" aria-hidden="true"><div class="disc"></div><div class="discHole"></div><span class="floatIcon fi1">▶</span><span class="floatIcon fi2">♪</span><span class="floatIcon fi3">✦</span></div>
  </div>


  <h2>추천 · 최대 인원 요금제</h2>
  <p class="muted" style="margin-top:0">최대 인원까지 공유할 때 1인당 가장 저렴한 서비스부터 고정 추천합니다. 인원이 찰수록 1인당 요금이 내려갑니다.</p>
  <div class="grid" style="margin-bottom:12px">${services.filter(s=>PLANS[s.id]&&PLANS[s.id].maxPeople>=6).sort((a,b)=>savingOf(a.id).pp-savingOf(b.id).pp).map(s=>{const sv=savingOf(s.id);const d=DETAIL[s.id]||{};return `<article class="card svc"><div class="svcTop"><span class="logoWrap"><img class="svcLogo" src="https://www.google.com/s2/favicons?domain=${esc(d.domain||"")}&sz=128" alt="${esc(s.name)} 로고" loading="lazy"></span><span class="off">최대 ${PLANS[s.id].maxPeople}명</span></div><h3>${esc(s.name)}</h3><div class="cat">${esc(PLANS[s.id].plan)}</div><div class="price">${aud(sv.pp)}<span> /월 1인당</span></div><p class="muted" style="font-size:13px">총 ${aud(PLANS[s.id].total)}/월 · 혼자 ${aud(PLANS[s.id].solo)} 대비 월 ${aud(Math.max(0,sv.save))} 절약${sv.rate>0?" (-"+sv.rate+"%)":""}</p><a class="detailBtn" href="/service/${esc(s.id)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">새 탭에서 자세히 보기 <span>↗</span></a></article>`;}).join("")}</div>
  <h2 id="services">구독 둘러보기 <span class="count" id="svcCount">${services.length}</span></h2>
  <p class="muted" style="margin-top:0">나눠 낼 수 있는 구독 · 카드를 누르면 주최자·금액·혜택·제약사항을 자세히 볼 수 있어요.</p>
  <div class="filters" id="filters"></div>
  <div class="grid" id="grid">${cards || '<p class="muted">서비스 데이터를 불러오지 못했습니다.</p>'}</div>

  <h2 id="host">내 구독 나누기 — 주최자 등록</h2>
  <p class="muted">여러 명이 공유할 수 있는 서비스만 등록할 수 있습니다. 주최자가 먼저 공식 사이트에서 구매한 뒤, ShareMate 안에서 자리 등록부터 참여자 결제·초대 링크 자동 전달까지 진행됩니다.</p>
  <div class="card wizard" id="wizard">
    <aside class="wizSteps"><h3>공유 구독 만들기</h3><ul id="wizStepList">
      <li data-step="1" class="on">✓ 국가 · 서비스</li><li data-step="2">✓ 이메일</li>
      <li data-step="3">✓ 공개범위</li><li data-step="4">→ 가격</li><li data-step="5">초대링크</li></ul>
      <p style="opacity:.7;font-size:13px;margin-top:24px">비밀번호 공유 금지 · 공식 초대만 허용</p></aside>
    <div class="wizBody">
      <div class="wizPane" data-pane="1">
        <h3 style="margin-top:0">어떤 구독을 나누시겠어요?</h3>
        <label>국가</label><select id="wcountry"><option value="AU">Australia (호주)</option></select>
        <div class="svcPick" id="wsvcPick"></div>
        <p class="muted" id="wsvcInfo"></p>
        <label id="wsameWrap" style="display:none"><input type="checkbox" id="wsame" style="width:auto"> 같은 거주지 가족만 참여하는 서비스임을 확인합니다</label>
      </div>
      <div class="wizPane" data-pane="2" hidden>
        <h3 style="margin-top:0">주최자 정보</h3>
        <label>이름</label><input id="wname" placeholder="예: 민준 K.">
        <label>이메일</label><input id="wemail" type="email" placeholder="host@example.com">
        <p class="muted">정산·참여 알림을 받을 이메일입니다.</p>
      </div>
      <div class="wizPane" data-pane="3" hidden>
        <h3 style="margin-top:0">공개범위</h3>
        <label><input type="radio" name="wvis" value="public" checked style="width:auto"> 전체 공개 — 누구나 참여 신청 가능</label><br>
        <label><input type="radio" name="wvis" value="link" style="width:auto"> 링크 아는 사람만</label>
      </div>
      <div class="wizPane" data-pane="4" hidden>
        <h3 style="margin-top:0" id="wpriceTitle">가격</h3>
        <p class="muted" id="wpriceSub"></p>
        <p><b>몇 자리를 나누시겠어요?</b></p>
        <div class="slotRow"><button type="button" class="slotBtn" data-action="wSlots" data-d="-1">−</button><div class="slotNum" id="wslotNum">2</div><button type="button" class="slotBtn" data-action="wSlots" data-d="1">+</button></div>
        <div class="row"><div><label>요금제 총액 (A$/월)</label><input id="wtotal" type="number" step="0.01"></div>
        <div><label>신청자 1명 가격 (A$/월, 수수료 포함)</label><input id="wseatPrice" type="number" step="0.01"></div></div>
        <div class="calcBox"><div style="font-size:12px;letter-spacing:.08em" class="muted">월 금액</div>
          <div class="r"><span>신청자 1명이 나에게 지불</span><b id="wEach"></b></div>
          <div class="r"><span>내가 받는 총액</span><b id="wReceive" style="color:var(--accent)"></b></div>
          <div class="r"><span>공유 후 내 순비용</span><b id="wNet"></b></div>
          <div class="save" id="wSave"></div></div>
      </div>
      <div class="wizPane" data-pane="5" hidden>
        <h3 style="margin-top:0">초대링크 미리 저장</h3>
        <p class="muted">자리 수만큼 초대 링크를 입력하세요. 참여자가 ShareMate 안에서 결제하면 링크 1개가 그 참여자에게만 자동 전달되고 소진됩니다. 링크는 공개되지 않습니다.</p>
        <div id="wlinks"></div>
        <label><input type="checkbox" id="wterms" style="width:auto"> 서비스 약관을 준수하고, 비밀번호를 공유하지 않으며 공식 초대만 전달함을 확인합니다</label>
        <p id="wmsg"></p>
      </div>
      <div class="row" style="margin-top:20px">
        <button type="button" class="btn sub" id="wBack" data-action="wGo" data-d="-1" style="flex:none">이전</button>
        <button type="button" class="btn" id="wNext" data-action="wGo" data-d="1" style="flex:none;background:#12b981">계속하기</button>
      </div>
    </div>
  </div>

  <details><summary>이용 방법 · 절약 계산기</summary>
    <ol>
      <li>주최자가 공식 사이트에서 구독을 먼저 구매</li><li>빈자리와 초대 링크를 ShareMate에 등록</li>
      <li>참여자가 자리 선택</li><li>수수료 포함 가격으로 결제 (테스트)</li>
      <li>초대 링크 자동 전달</li><li>참여자가 본인 계정으로 접근 확인</li>
      <li>24시간 내 문제 신고 시 환불 검토</li><li>주최자는 수수료 없이 매월 정산, 해지는 당월분만 부담</li>
    </ol>
    <h3>절약 계산기</h3>
    <div class="row"><div><label>혼자 낼 때 (A$/월)</label><input id="calone" type="number" value="28.99"></div>
    <div><label>자리 가격 (A$/월)</label><input id="cseat" type="number" value="9.93"></div></div>
    <p id="csave"></p>
  </details>

  <details><summary>ShareMate 자체 상품 · AI 무료 체험 · 맞춤 추천</summary>
    <div class="grid">
      <div class="card"><div class="cat">AI</div><h3>ShareMate AI Plus</h3><div class="price">A$29<span>/월</span></div><p class="muted">1,000 크레딧 · 번역 · 이메일 작성 · 문서 요약</p></div>
      <div class="card"><div class="cat">업무</div><h3>Work Essentials</h3><div class="price">A$15<span>/월</span></div><p class="muted">업무 필수 도구 묶음</p></div>
      <div class="card"><div class="cat">보안</div><h3>Secure Personal</h3><div class="price">A$9<span>/월</span></div><p class="muted">개인 보안 기본 묶음</p></div>
    </div>
    <table><tr><th>상품</th><th>월 가격</th><th>대상</th></tr>
    <tr><td>AI Plus</td><td>A$29</td><td>AI를 자주 쓰는 사람</td></tr>
    <tr><td>Work Essentials</td><td>A$15</td><td>업무 도구 중심</td></tr>
    <tr><td>Secure Personal</td><td>A$9</td><td>보안 기본</td></tr></table>
    <h3>AI 무료 체험</h3><p class="muted">샘플 3회 무료 체험 (테스트 화면)</p>
    <textarea id="aiq" placeholder="번역·요약할 문장을 입력하세요"></textarea>
    <button type="button" class="btn ghost" data-action="aiTrial">체험하기</button>
    <p id="aia"></p>
    <h3>맞춤 추천</h3>
    <select id="rec"><option value="AI Plus">AI를 가장 많이 써요</option><option value="Work Essentials">업무 도구가 필요해요</option><option value="Secure Personal">보안이 중요해요</option></select>
    <button type="button" class="btn ghost" data-action="recommend">추천 받기</button>
    <p id="recr"></p>
  </details>

  <details><summary>신뢰 안내 · 파일럿 신청 · FAQ · 검증 사례 · 90일 계획</summary>
    <p>비밀번호 공유는 금지합니다. 공식 초대·라이선스 전달만 허용하며, 자리가 작동하지 않으면 신고·환불 절차를 거칩니다.</p>
    <h3>파일럿 신청</h3>
    <div class="row"><input id="pname" placeholder="이름"><input id="pemail" type="email" placeholder="이메일"></div>
    <button type="button" class="btn" data-action="pilot">파일럿 신청하기</button>
    <h3>FAQ</h3>
    <p><b>주최자 수수료가 있나요?</b> 없습니다. 참여자 가격에 플랫폼 수수료가 포함됩니다.</p>
    <p><b>해지하면?</b> 약정이 없어 당월분만 부담합니다.</p>
    <p><b>자리가 안 되면?</b> 24시간 내 신고하면 환불을 검토합니다.</p>
    <h3>유튜브 프리미엄 검증 사례</h3>
    <p>가족 요금제 A$39.99/월은 같은 거주지 가족만 가능합니다. 낯선 사람 자리 등록은 차단하고, 혼자 쓰는 경우 Premium Lite A$8.99, 개인 A$16.99, 학생 A$10.49를 안내합니다.</p>
    <h3>첫 90일 계획</h3>
    <p>0–30일 상품 분류·약관 확인 → 31–60일 프로토타입·Stripe 테스트 → 61–90일 50–100명 비공개 파일럿.</p>
  </details>

  <p style="margin-top:20px"><button type="button" class="btn ghost" data-action="feedback">의견 보내기</button></p>
</section>

<section id="tab-check" hidden><div class="card"><h2 style="margin-top:0">테스트 체크리스트</h2>
<label><input type="checkbox" style="width:auto"> 서비스 카드 클릭해 상세 확인</label><br>
<label><input type="checkbox" style="width:auto"> 자리 등록 계산 확인</label><br>
<label><input type="checkbox" style="width:auto"> 파일럿 신청 폼 확인</label></div></section>
<section id="tab-dash" hidden><div class="card"><h2 style="margin-top:0">내 대시보드</h2><p class="muted" id="dashmsg">테스트를 시작하면 여기에 내 정보가 표시됩니다.</p></div></section>
<section id="tab-noti" hidden><div class="card"><h2 style="margin-top:0">알림함</h2><p class="muted">아직 알림이 없습니다. 참여 신청·승인·결제·문의 답변이 여기에 쌓입니다.</p></div></section>
<section id="tab-admin" hidden><div class="card"><h2 style="margin-top:0">관리자</h2><p class="muted">고객·문의·환불·정산 지표는 런칭 단계에서 실제 데이터와 연결됩니다. 현재는 테스트 화면입니다.</p></div></section>
</main>
<div id="checkoutModal" class="modalBg" hidden><div class="modal">
  <div style="display:flex;justify-content:space-between;align-items:start"><h2 style="margin:0" id="coTitle">참여하기</h2>
  <button type="button" class="btn sub" data-action="closeCheckout" style="flex:none">닫기</button></div>
  <p class="muted">외부 플랫폼으로 넘어가지 않고 ShareMate 안에서 결제가 이뤄집니다.</p>
  <div class="calcBox">
    <div class="r"><span>서비스</span><b id="coSvc"></b></div>
    <div class="r"><span>주최자</span><b id="coHost"></b></div>
    <div class="r"><span>남은 자리</span><b id="coRemain"></b></div>
    <div class="r"><span>월 금액 (수수료 포함 · 약정 없음)</span><b id="coAmt"></b></div>
    <div class="save">혜택: 원래 요금보다 저렴 · 본인 계정 사용 · 비밀번호 공유 없음 · 해지 시 당월분만 부담</div>
  </div>
  <label>이름</label><input id="coName" placeholder="이름">
  <label>이메일</label><input id="coEmail" type="email" placeholder="you@example.com">
  <label><input type="checkbox" id="coTerms" style="width:auto" > 제약사항 확인: 주소 조건·초대 방식·24시간 신고 환불·비밀번호 공유 금지를 확인했습니다</label>
  <p class="muted" style="font-size:13px">테스트 결제 · 실제 카드 청구 없음 (Stripe 연결 시 실제 결제 페이지로 이동합니다)</p>
  <button class="btn" id="coPay" disabled style="width:100%;background:#12b981;opacity:.45" data-action="pay">결제하기</button>
  <div id="coResult" style="margin-top:16px"></div>
</div></div>
<footer><div class="fwrap">ShareMate는 런칭 전 테스트 모델입니다. 실제 결제·실제 계정 공유는 이뤄지지 않으며, 표시 가격은 예시입니다. 각 서비스 이름은 설명 목적이며 해당 회사와 제휴 관계가 아닙니다. 비밀번호 공유, 주소 위장, 해외 저가권 우회 구매·재판매는 허용하지 않습니다.</div></footer>
<script>
const ICONS=${JSON.stringify(ICONS)};const cats=["전체","스트리밍","음악","영상·음악","AI·업무","업무","보안","학습","게임"];let curCat="전체";
document.getElementById('filters').innerHTML=cats.map(c=>'<button type="button" data-action="cat" data-c="'+c+'" class="'+(c==='전체'?'on':'')+'">'+(ICONS[c]||'')+c+'</button>').join('');
function setCat(b){curCat=b.dataset.c;document.querySelectorAll('#filters button').forEach(x=>x.classList.toggle('on',x===b));filterSvc();}
function filterSvc(){const q=(document.getElementById('q').value||'').toLowerCase();
document.querySelectorAll('.svc').forEach(el=>{const ok=(curCat==='전체'||el.dataset.cat===curCat)&&el.dataset.name.includes(q);el.style.display=ok?'':'none';});}
function toggleDetail(el){const d=el.querySelector('.detail');d.hidden=!d.hidden;}
document.querySelectorAll('#tabs button').forEach(b=>b.addEventListener('click',()=>{
document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x===b));
['home','check','dash','noti','admin'].forEach(t=>document.getElementById('tab-'+t).hidden=t!==b.dataset.tab);}));
function startTest(){const n=document.getElementById('tname').value.trim(),e=document.getElementById('temail').value.trim();
if(!n||!e){document.getElementById('tmsg').textContent='이름과 이메일을 입력해주세요.';return;}
localStorage.setItem('sharemate_test',JSON.stringify({name:n,email:e}));
document.getElementById('tmsg').textContent=n+'님, 테스트가 시작됐습니다.';
document.getElementById('dashmsg').textContent=n+' ('+e+') · 테스트 참여 중';}
function money(v){return 'A$'+v.toFixed(2);}
function calcHost(){const t=parseFloat(document.getElementById('htotal').value)||0,s=Math.max(1,parseInt(document.getElementById('hseats').value)||1);
const base=t/(s+1),pay=base*1.15;
document.getElementById('hcalc').innerHTML='자리당 기본가 <b>'+money(base)+'</b> · 참여자 결제액(수수료 15% 포함) <b>'+money(pay)+'</b> · 내 정산(자리당) <b>'+money(base)+'</b> · 전체 자리 정산 <b>'+money(base*s)+'</b>';}
function calcSave(){const a=parseFloat(document.getElementById('calone').value)||0,s=parseFloat(document.getElementById('cseat').value)||0;
document.getElementById('csave').innerHTML='월 <b>'+money(Math.max(0,a-s))+'</b> · 연 <b>'+money(Math.max(0,(a-s)*12))+'</b> 절약';}
function applyTheme(t){document.documentElement.dataset.theme=t;localStorage.setItem('sharemate_theme_v2',t);document.getElementById('themeBtn').textContent=t==='dark'?'라이트 모드':'다크 모드';}
function toggleTheme(){applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');}
applyTheme(localStorage.getItem('sharemate_theme_v2')||'dark');
calcSave();

// ---- 주최자 등록 마법사 ----
const SHAREABLE_JS={netflix:{name:"Netflix",max:2,total:28.99,seat:9.93},youtube:{name:"YouTube Premium",max:5,total:39.99,seat:6.24,same:true},spotify:{name:"Spotify",max:5,total:27.99,seat:7.14,same:true},disney:{name:"Disney+",max:1,total:24.99,seat:7.49},"google-ai":{name:"Google AI Pro",max:5,total:32.99,seat:8.04},ms365:{name:"Microsoft 365 Family",max:5,total:18,seat:4.72},nordpass:{name:"NordPass Family",max:5,total:15,seat:3.85},duolingo:{name:"Duolingo Super",max:5,total:14.58,seat:4.71},quizlet:{name:"Quizlet Family",max:4,total:10.5,seat:4},nintendo:{name:"Nintendo Switch Online",max:7,total:4.58,seat:2.91}};
let wStep=1,wSvc="netflix",wSlot=2;
function wRenderSvc(){document.getElementById('wsvcPick').innerHTML=Object.entries(SHAREABLE_JS).map(function(e){var id=e[0],v=e[1];return '<button type="button" data-action="wPick" data-id="'+id+'" class="'+(id===wSvc?'on':'')+'">'+v.name+'<br><small class="muted">최대 '+v.max+'자리'+(v.same?' · 같은 거주지':'')+'</small></button>';}).join('');
const v=SHAREABLE_JS[wSvc];document.getElementById('wsvcInfo').textContent=v.name+' · 요금제 총액 A$'+v.total.toFixed(2)+'/월 · 최대 '+v.max+'자리까지 공유 가능';
document.getElementById('wsameWrap').style.display=v.same?'block':'none';
document.getElementById('wtotal').value=v.total;document.getElementById('wseatPrice').value=(v.total/Math.min(v.max+1,wSlot+1)*1.15).toFixed(2);
wSlot=Math.min(wSlot,v.max);document.getElementById('wslotNum').textContent=wSlot;wCalc();}
function wPick(id){wSvc=id;wRenderSvc();}
function wSlots(d){const v=SHAREABLE_JS[wSvc];wSlot=Math.max(1,Math.min(v.max,wSlot+d));document.getElementById('wslotNum').textContent=wSlot;var t=parseFloat(document.getElementById('wtotal').value)||v.total;document.getElementById('wseatPrice').value=(t/(wSlot+1)*1.15).toFixed(2);wCalc();}
function wCalc(){const total=parseFloat(document.getElementById('wtotal').value)||0,each=parseFloat(document.getElementById('wseatPrice').value)||0;
const recv=each*wSlot,net=Math.max(0,total-recv);
document.getElementById('wpriceTitle').textContent='자리 가격 · '+SHAREABLE_JS[wSvc].name;
document.getElementById('wpriceSub').textContent='최대 '+SHAREABLE_JS[wSvc].max+'명 · 요금제 A$'+total.toFixed(2)+'/월';
document.getElementById('wEach').textContent=money(each);document.getElementById('wReceive').textContent=money(recv);
document.getElementById('wNet').textContent=money(net);
document.getElementById('wSave').textContent='현재 '+(wSlot+1)+'명 기준 1인당 '+money(each)+' · 인원이 늘수록 1인당 요금이 내려갑니다 · 연간 '+money(recv*12)+' 절약';}
function wShow(){document.querySelectorAll('.wizPane').forEach(el=>el.hidden=parseInt(el.dataset.pane)!==wStep);
document.querySelectorAll('#wizStepList li').forEach(li=>{const n=parseInt(li.dataset.step);li.className=n===wStep?'on':(n<wStep?'done':'');});
document.getElementById('wBack').style.visibility=wStep===1?'hidden':'visible';
document.getElementById('wNext').textContent=wStep===5?'자리 등록 완료하기':'계속하기';
if(wStep===5){document.getElementById('wlinks').innerHTML=Array.from({length:wSlot},(_,i)=>'<label>초대 링크 '+(i+1)+'</label><input class="wlink" placeholder="https://... 초대 링크 붙여넣기">').join('');}}
async function wGo(d){
  if(d>0){
    if(wStep===1&&SHAREABLE_JS[wSvc].same&&!document.getElementById('wsame').checked){alert('같은 거주지 확인이 필요합니다.');return;}
    if(wStep===2&&!document.getElementById('wemail').value.includes('@')){alert('이메일을 입력해주세요.');return;}
    if(wStep===5){await wSubmit();return;}
  }
  wStep=Math.max(1,Math.min(5,wStep+d));wShow();}
async function wSubmit(){
  const links=[...document.querySelectorAll('.wlink')].map(i=>i.value.trim()).filter(Boolean);
  const msg=document.getElementById('wmsg');
  if(links.length<wSlot){msg.textContent='초대 링크를 '+wSlot+'개 모두 입력해주세요.';return;}
  if(!document.getElementById('wterms').checked){msg.textContent='약관 준수 확인이 필요합니다.';return;}
  msg.textContent='등록 중...';
  const res=await fetch('/api/host-seats',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
    serviceId:wSvc,country:document.getElementById('wcountry').value,name:document.getElementById('wname').value,
    email:document.getElementById('wemail').value,visibility:document.querySelector('input[name=wvis]:checked').value,
    seats:wSlot,seatPrice:parseFloat(document.getElementById('wseatPrice').value)||null,
    sameHousehold:document.getElementById('wsame').checked,inviteLinks:links,terms:true})});
  const data=await res.json().catch(()=>({}));
  msg.innerHTML=res.ok?'<b>등록 완료!</b> '+SHAREABLE_JS[wSvc].name+' 자리 '+data.seatsRemaining+'개가 공개됐습니다. 참여자 결제 즉시 초대 링크가 자동 전달됩니다.':'등록 실패: '+(data.error||res.status);
}
wRenderSvc();wShow();
// ---- 참여자 결제 (ShareMate 안) ----
let coSvcId=null;
function coValidate(){const ok=document.getElementById('coName').value.trim()&&document.getElementById('coEmail').value.includes('@')&&document.getElementById('coTerms').checked;const b=document.getElementById('coPay');b.disabled=!ok;b.style.opacity=ok?'1':'.45';}
function openCheckout(id,name,price,host,remain){if(!id||!name||!price||!host){alert('먼저 서비스 카드를 눌러 상세를 확인해주세요.');return;}coSvcId=id;
document.getElementById('coSvc').textContent=name;document.getElementById('coHost').textContent=host;
document.getElementById('coRemain').textContent=remain>0?remain+'개':'대기 신청';
document.getElementById('coAmt').textContent=price+'/월';document.getElementById('coResult').innerHTML='';
try{const t=JSON.parse(localStorage.getItem('sharemate_test')||'null');if(t){document.getElementById('coName').value=t.name||'';document.getElementById('coEmail').value=t.email||'';}}catch(e){}
document.getElementById('checkoutModal').hidden=false;coValidate();}
function closeCheckout(){document.getElementById('checkoutModal').hidden=true;}
async function payCheckout(){
  const email=document.getElementById('coEmail').value.trim(),out=document.getElementById('coResult');
  if(!email.includes('@')){out.textContent='이메일을 입력해주세요.';return;}
  if(!document.getElementById('coTerms').checked){out.textContent='제약사항 확인이 필요합니다.';return;}
  out.textContent='결제 진행 중...';
  const res=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
    serviceId:coSvcId,name:document.getElementById('coName').value,email,terms:true})});
  const data=await res.json().catch(()=>({}));
  if(res.ok&&data.checkoutUrl){location.href=data.checkoutUrl;return;}
  if(res.ok){out.innerHTML='<div class="calcBox"><b>결제 완료 (테스트 결제 · 실제 카드 청구 없음)</b><p>주문 '+data.orderId+' · '+money(data.amountAud)+'</p><p>초대 링크가 자동 전달됐습니다:</p><p><a href="'+data.inviteLink+'" target="_blank" rel="noopener noreferrer">'+data.inviteLink+'</a></p>'+(data.seatsRemaining!==null&&data.seatsRemaining!==undefined?'<p class="muted">남은 자리 '+data.seatsRemaining+'개</p>':'')+'</div>';}
  else out.textContent='결제 실패: '+(data.error||res.status);
}

try{const saved=JSON.parse(localStorage.getItem('sharemate_test')||'null');
if(saved){document.getElementById('tname').value=saved.name;document.getElementById('temail').value=saved.email;
document.getElementById('dashmsg').textContent=saved.name+' ('+saved.email+') · 테스트 참여 중';}}catch(e){}

document.addEventListener('click',function(e){
  var el=e.target.closest('[data-action]');
  if(!el)return;
  var a=el.dataset.action;
  if(a==='detail'){toggleDetail(el);return;}
  if(a==='detailBtn'){e.stopPropagation();toggleDetail(el.closest('.svc'));return;}
  if(a==='heart'){e.stopPropagation();el.classList.toggle('on');return;}
  if(a==='checkout'){e.stopPropagation();openCheckout(el.dataset.id,el.dataset.name,el.dataset.price,el.dataset.host,parseInt(el.dataset.remain)||0);return;}
  if(a==='cat'){setCat(el);return;}
  if(a==='theme'){toggleTheme();return;}
  if(a==='startTest'){startTest();return;}
  if(a==='scroll'){var t=document.getElementById(el.dataset.target);if(t)t.scrollIntoView({behavior:'smooth'});return;}
  if(a==='wSlots'){wSlots(parseInt(el.dataset.d));return;}
  if(a==='wGo'){wGo(parseInt(el.dataset.d));return;}
  if(a==='wPick'){wPick(el.dataset.id);return;}
  if(a==='closeCheckout'){closeCheckout();return;}
  if(a==='pay'){payCheckout();return;}
  if(a==='aiTrial'){document.getElementById('aia').textContent='테스트 응답입니다. 실제 AI 연결은 런칭 단계에서 붙입니다.';return;}
  if(a==='recommend'){document.getElementById('recr').textContent='추천: ShareMate '+document.getElementById('rec').value;return;}
  if(a==='pilot'){alert('파일럿 신청이 테스트로 접수됐습니다.');return;}
  if(a==='feedback'){var f=prompt('의견을 남겨주세요');if(f)alert('의견 감사합니다 (테스트)');return;}
});
['coName','coEmail'].forEach(function(id){document.getElementById(id).addEventListener('input',coValidate);});
document.getElementById('coTerms').addEventListener('change',coValidate);
document.getElementById('q').addEventListener('input',filterSvc);
['wtotal','wseatPrice'].forEach(function(id){document.getElementById(id).addEventListener('input',wCalc);});
['calone','cseat'].forEach(function(id){document.getElementById(id).addEventListener('input',calcSave);});
document.getElementById('checkoutModal').addEventListener('click',function(e){if(e.target===this)closeCheckout();});
</script></body></html>`;
    return new Response(html, { headers: { "content-type": "text/html;charset=utf-8" } });
  }
};
