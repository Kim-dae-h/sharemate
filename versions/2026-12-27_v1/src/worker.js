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

export default {
  async fetch(request, env) {
    let services = [];
    try {
      const r = await env.DB.prepare("SELECT id, category, name, seat_price, discount_rate FROM services").all();
      services = r.results || [];
    } catch (e) { services = []; }
    let seatRows = [];
    try {
      const hr = await env.DB.prepare("SELECT service_id, seats_total, seats_remaining, status FROM host_seats WHERE status='open'").all();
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
      const hostName = isDemo ? demoSeat.host : "등록된 주최자 "+real.length+"명";
      const instant = isDemo ? demoSeat.instant : remaining>0;
      const origNum = num(d.orig), seatNum = num(s.seat_price);
      const saving = (origNum && seatNum && origNum>seatNum) ? "월 A$"+(origNum-seatNum).toFixed(2)+" · 연 A$"+((origNum-seatNum)*12).toFixed(2)+" 절약" : "원래 요금보다 저렴하게 이용";
      const logo = d.domain ? `<span class="logoWrap"><img class="svcLogo" src="https://www.google.com/s2/favicons?domain=${esc(d.domain)}&sz=128" alt="${esc(s.name)} 로고" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="logoFallback" style="display:none">${esc(s.name.charAt(0))}</span></span>` : "";
      const seatBadge = remaining>0 ? `<span class="seatBadge">${instant?"즉시 접근 · ":""}남은 자리 ${remaining}개</span>` : `<span class="seatBadge wait">대기 신청</span>`;
      return `<article class="card svc" data-cat="${esc(s.category)}" data-name="${esc(s.name.toLowerCase())}" onclick="toggleDetail(this)">
        <div class="svcHead">${logo}<div><h3>${esc(s.name)}</h3><div class="cat">${catIcon(s.category)} ${esc(s.category)}</div></div></div>
        <div class="price">${esc(s.seat_price)}<span>/월</span></div>
        <div class="off">${esc(s.discount_rate || "할인률 —")}</div>
        <div class="hostMeta"><span class="hostName">${esc(hostName)}</span>${isDemo?'<span class="demoTag">테스트 데이터</span>':''}${seatBadge}</div>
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
            <a class="btn" href="${esc(d.official)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">참여하기</a>
            <a class="btn official" href="${esc(d.official)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">${logo} 공식 사이트 열기</a>
          </div><p class="muted" style="font-size:12px">새 탭에서 열립니다 · 런칭 전 테스트 모델이라 실제 결제는 이뤄지지 않습니다.</p>` : ""}
        </div></article>`;
    }).join("");

    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>ShareMate — 호주 구독 공유</title>
<style>
:root{--bg:#ffffff;--surface:#ffffff;--text:#14141f;--muted:#6b7280;--line:#e7e7ef;--dark:#0f0f1a;--dark-text:#f5f5fa;--accent:#6c3ce9;--accent-soft:#efe9ff}
html[data-theme="dark"]{--bg:#0f0f1a;--surface:#17172a;--text:#f5f5fa;--muted:#a1a1b5;--line:#2a2a44;--dark:#ffffff;--dark-text:#14141f;--accent:#9b7bff;--accent-soft:#26204a}
*{box-sizing:border-box}
body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;margin:0;background:var(--bg);color:var(--text);line-height:1.55}
.topbar{position:sticky;top:0;z-index:20;background:var(--dark);color:var(--dark-text);text-align:center;padding:10px 14px;font-size:13px;font-weight:600}
header{background:var(--dark);color:var(--dark-text);padding:26px 20px 20px}
.hwrap{max-width:1080px;margin:auto;display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap}
.logo{font-size:28px;font-weight:800;letter-spacing:-.5px}.logo small{display:block;font-size:12px;font-weight:500;opacity:.65;margin-top:2px}
#themeBtn{background:transparent;color:var(--dark-text);border:1.5px solid currentColor;border-radius:999px;padding:8px 16px;cursor:pointer;font-weight:700;font-size:14px}
nav{display:flex;gap:8px;flex-wrap:wrap;margin:18px auto 0;max-width:1080px}
nav button{border:1.5px solid rgba(128,128,160,.45);background:transparent;color:var(--dark-text);border-radius:999px;padding:8px 16px;cursor:pointer;font-size:14px;font-weight:600}
nav button.on{background:var(--dark-text);color:var(--dark);border-color:var(--dark-text)}
main{max-width:1080px;margin:auto;padding:32px 16px 48px}
.card{background:var(--surface);border-radius:20px;border:1px solid var(--line);padding:24px}
.hero{background:var(--dark);color:var(--dark-text);border-radius:24px;padding:48px 36px;margin:28px 0}
.hero h1{margin:0 0 10px;font-size:40px;letter-spacing:-1px}.hero p{opacity:.75;margin:0 0 24px;max-width:560px}
.btn{background:var(--accent);color:#fff;border:0;border-radius:999px;padding:12px 22px;font-weight:700;cursor:pointer;font-size:15px}
.hero .btn{background:var(--dark-text);color:var(--dark)}
.btn.sub{background:transparent;color:var(--dark-text);border:1.5px solid currentColor}
.btn.ghost{background:var(--accent-soft);color:var(--accent)}
input,select,textarea{width:100%;padding:12px 14px;border:1px solid var(--line);border-radius:12px;margin:6px 0 12px;font-size:15px;background:var(--surface);color:var(--text)}
.hero input{background:transparent;color:var(--dark-text);border-color:rgba(128,128,160,.5)}
.hero input::placeholder{color:inherit;opacity:.55}
.row{display:flex;gap:12px;flex-wrap:wrap}.row>*{flex:1;min-width:160px}
.filters{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0 22px}
.filters button{display:inline-flex;align-items:center;gap:7px;border:1.5px solid var(--line);background:var(--surface);color:var(--text);border-radius:999px;padding:9px 16px;cursor:pointer;font-weight:600;font-size:14px}
.filters button svg{width:18px;height:18px}
.filters button.on{background:var(--text);color:var(--bg);border-color:var(--text)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:16px}
.svc{cursor:pointer;transition:transform .15s,box-shadow .15s}
.svc:hover{transform:translateY(-3px);box-shadow:0 10px 28px rgba(15,15,26,.14)}
.cat{color:var(--muted);font-size:13px;display:flex;align-items:center;gap:6px}
.catIcon{display:inline-flex}.catIcon svg{width:16px;height:16px}
.svc h3{margin:0 0 2px;font-size:18px}
.price{font-size:28px;font-weight:800;margin-top:16px;letter-spacing:-.5px}.price span{font-size:13px;color:var(--muted);font-weight:500}
.off{display:inline-block;background:var(--dark);color:var(--dark-text);font-weight:800;margin-top:8px;padding:4px 12px;border-radius:999px;font-size:13px}
.detail{margin-top:16px;border-top:1px solid var(--line);padding-top:12px;font-size:14px}.detail p{margin:6px 0}
details{background:var(--surface);border-radius:20px;border:1px solid var(--line);padding:20px 24px;margin:16px 0}
summary{font-weight:800;cursor:pointer;font-size:17px}
table{width:100%;border-collapse:collapse;margin:12px 0;font-size:14px}th,td{border-bottom:1px solid var(--line);padding:9px;text-align:left}
footer{background:var(--dark);color:var(--dark-text);font-size:13px;padding:36px 20px;line-height:1.7}
footer .fwrap{max-width:1080px;margin:auto;opacity:.85}
h2{margin:36px 0 8px;font-size:26px;letter-spacing:-.5px}.muted{color:var(--muted)}
.svcHead{display:flex;gap:14px;align-items:center}
.logoWrap{display:inline-flex;flex:none}
.svcLogo{width:48px;height:48px;border-radius:14px;object-fit:contain;background:#fff;border:1px solid var(--line);padding:5px}
.logoFallback{width:48px;height:48px;border-radius:14px;background:var(--dark);color:var(--dark-text);font-weight:800;font-size:20px;align-items:center;justify-content:center}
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
@media(max-width:640px){.hero{padding:36px 22px}.hero h1{font-size:30px}}
</style></head><body>
<div class="topbar">런칭 전 테스트 모델 · 실제 결제·실제 계정 공유 없음 / 표시 가격은 예시이며 카드 청구는 이뤄지지 않습니다</div>
<header><div class="hwrap"><div class="logo">ShareMate<small>호주 구독 공유 · 공식 방식만</small></div><button id="themeBtn" onclick="toggleTheme()">다크 모드</button></div>
<nav id="tabs">
<button class="on" data-tab="home">홈·상품</button><button data-tab="check">테스트 체크리스트</button>
<button data-tab="dash">내 대시보드</button><button data-tab="noti">알림함</button><button data-tab="admin">관리자</button>
</nav></header>
<main>
<section id="tab-home">
  <div class="card"><h2 style="margin-top:0">테스트 참여자 시작</h2>
    <div class="row"><input id="tname" placeholder="이름"><input id="temail" type="email" placeholder="이메일"></div>
    <button class="btn" onclick="startTest()">테스트 시작하기</button>
    <p class="muted" id="tmsg"></p></div>

  <div class="hero"><h1>구독료, 나눠 내세요</h1>
    <p>주최자가 먼저 구매한 구독의 빈자리를 나누고, 참여자는 수수료 포함 가격으로 공식 초대를 받습니다.</p>
    <div class="row" style="max-width:460px">
      <button class="btn" onclick="document.getElementById('services').scrollIntoView({behavior:'smooth'})">자리 참여하기</button>
      <button class="btn sub" onclick="document.getElementById('host').scrollIntoView({behavior:'smooth'})">내 구독 나누기</button>
    </div>
    <input id="q" placeholder="서비스 검색 (예: Netflix)" oninput="filterSvc()" style="margin-top:16px;max-width:460px">
  </div>

  <h2 id="services">나눠 낼 수 있는 구독</h2>
  <div class="filters" id="filters"></div>
  <div class="grid" id="grid">${cards || '<p class="muted">서비스 데이터를 불러오지 못했습니다.</p>'}</div>

  <h2 id="host">내 구독 나누기</h2>
  <div class="card">
    <p><b>1.</b> 주최자가 먼저 공식 사이트에서 구독을 구매합니다. ShareMate가 대신 구매하지 않습니다.</p>
    <p><b>2.</b> 빈자리를 등록하고 초대 링크를 자리 수만큼 미리 저장합니다.</p>
    <p><b>3.</b> 참여자 결제 즉시 링크가 자동 전달되고, 매월 정산됩니다. 주최자 수수료는 없습니다.</p>
    <details><summary>자리 등록 폼 열기</summary>
      <label>서비스</label><select id="hsvc">${services.map(s=>`<option>${esc(s.name)}</option>`).join("")}</select>
      <div class="row"><div><label>요금제 총액 (A$/월)</label><input id="htotal" type="number" step="0.01" value="28.99" oninput="calcHost()"></div>
      <div><label>나눌 자리 수</label><input id="hseats" type="number" min="1" value="2" oninput="calcHost()"></div></div>
      <p id="hcalc"></p>
      <button class="btn" onclick="alert('테스트 모델입니다. 자리 등록은 실제 공개되지 않습니다.')">자리 등록하기 (테스트)</button>
    </details>
  </div>

  <details><summary>이용 방법 · 절약 계산기</summary>
    <ol>
      <li>주최자가 공식 사이트에서 구독을 먼저 구매</li><li>빈자리와 초대 링크를 ShareMate에 등록</li>
      <li>참여자가 자리 선택</li><li>수수료 포함 가격으로 결제 (테스트)</li>
      <li>초대 링크 자동 전달</li><li>참여자가 본인 계정으로 접근 확인</li>
      <li>24시간 내 문제 신고 시 환불 검토</li><li>주최자는 수수료 없이 매월 정산, 해지는 당월분만 부담</li>
    </ol>
    <h3>절약 계산기</h3>
    <div class="row"><div><label>혼자 낼 때 (A$/월)</label><input id="calone" type="number" value="28.99" oninput="calcSave()"></div>
    <div><label>자리 가격 (A$/월)</label><input id="cseat" type="number" value="9.93" oninput="calcSave()"></div></div>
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
    <button class="btn ghost" onclick="document.getElementById('aia').textContent='테스트 응답입니다. 실제 AI 연결은 런칭 단계에서 붙입니다.'">체험하기</button>
    <p id="aia"></p>
    <h3>맞춤 추천</h3>
    <select id="rec"><option value="AI Plus">AI를 가장 많이 써요</option><option value="Work Essentials">업무 도구가 필요해요</option><option value="Secure Personal">보안이 중요해요</option></select>
    <button class="btn ghost" onclick="document.getElementById('recr').textContent='추천: ShareMate '+document.getElementById('rec').value">추천 받기</button>
    <p id="recr"></p>
  </details>

  <details><summary>신뢰 안내 · 파일럿 신청 · FAQ · 검증 사례 · 90일 계획</summary>
    <p>비밀번호 공유는 금지합니다. 공식 초대·라이선스 전달만 허용하며, 자리가 작동하지 않으면 신고·환불 절차를 거칩니다.</p>
    <h3>파일럿 신청</h3>
    <div class="row"><input id="pname" placeholder="이름"><input id="pemail" type="email" placeholder="이메일"></div>
    <button class="btn" onclick="alert('파일럿 신청이 테스트로 접수됐습니다.')">파일럿 신청하기</button>
    <h3>FAQ</h3>
    <p><b>주최자 수수료가 있나요?</b> 없습니다. 참여자 가격에 플랫폼 수수료가 포함됩니다.</p>
    <p><b>해지하면?</b> 약정이 없어 당월분만 부담합니다.</p>
    <p><b>자리가 안 되면?</b> 24시간 내 신고하면 환불을 검토합니다.</p>
    <h3>유튜브 프리미엄 검증 사례</h3>
    <p>가족 요금제 A$39.99/월은 같은 거주지 가족만 가능합니다. 낯선 사람 자리 등록은 차단하고, 혼자 쓰는 경우 Premium Lite A$8.99, 개인 A$16.99, 학생 A$10.49를 안내합니다.</p>
    <h3>첫 90일 계획</h3>
    <p>0–30일 상품 분류·약관 확인 → 31–60일 프로토타입·Stripe 테스트 → 61–90일 50–100명 비공개 파일럿.</p>
  </details>

  <p style="margin-top:20px"><button class="btn ghost" onclick="const f=prompt('의견을 남겨주세요');if(f)alert('의견 감사합니다 (테스트)');">의견 보내기</button></p>
</section>

<section id="tab-check" hidden><div class="card"><h2 style="margin-top:0">테스트 체크리스트</h2>
<label><input type="checkbox" style="width:auto"> 서비스 카드 클릭해 상세 확인</label><br>
<label><input type="checkbox" style="width:auto"> 자리 등록 계산 확인</label><br>
<label><input type="checkbox" style="width:auto"> 파일럿 신청 폼 확인</label></div></section>
<section id="tab-dash" hidden><div class="card"><h2 style="margin-top:0">내 대시보드</h2><p class="muted" id="dashmsg">테스트를 시작하면 여기에 내 정보가 표시됩니다.</p></div></section>
<section id="tab-noti" hidden><div class="card"><h2 style="margin-top:0">알림함</h2><p class="muted">아직 알림이 없습니다. 참여 신청·승인·결제·문의 답변이 여기에 쌓입니다.</p></div></section>
<section id="tab-admin" hidden><div class="card"><h2 style="margin-top:0">관리자</h2><p class="muted">고객·문의·환불·정산 지표는 런칭 단계에서 실제 데이터와 연결됩니다. 현재는 테스트 화면입니다.</p></div></section>
</main>
<footer><div class="fwrap">ShareMate는 런칭 전 테스트 모델입니다. 실제 결제·실제 계정 공유는 이뤄지지 않으며, 표시 가격은 예시입니다. 각 서비스 이름은 설명 목적이며 해당 회사와 제휴 관계가 아닙니다. 비밀번호 공유, 주소 위장, 해외 저가권 우회 구매·재판매는 허용하지 않습니다.</div></footer>
<script>
const ICONS=${JSON.stringify(ICONS)};const cats=["전체","스트리밍","음악","영상·음악","AI·업무","업무","보안","학습","게임"];let curCat="전체";
document.getElementById('filters').innerHTML=cats.map(c=>'<button data-c="'+c+'" class="'+(c==='전체'?'on':'')+'" onclick="setCat(this)">'+(ICONS[c]||'')+c+'</button>').join('');
function setCat(b){curCat=b.dataset.c;document.querySelectorAll('#filters button').forEach(x=>x.classList.toggle('on',x===b));filterSvc();}
function filterSvc(){const q=(document.getElementById('q').value||'').toLowerCase();
document.querySelectorAll('.svc').forEach(el=>{const ok=(curCat==='전체'||el.dataset.cat===curCat)&&el.dataset.name.includes(q);el.style.display=ok?'':'none';});}
function toggleDetail(el){const d=el.querySelector('.detail');d.hidden=!d.hidden;}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{
document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x===b));
['home','check','dash','noti','admin'].forEach(t=>document.getElementById('tab-'+t).hidden=t!==b.dataset.tab);});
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
function applyTheme(t){document.documentElement.dataset.theme=t;localStorage.setItem('sharemate_theme',t);document.getElementById('themeBtn').textContent=t==='dark'?'라이트 모드':'다크 모드';}
function toggleTheme(){applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');}
applyTheme(localStorage.getItem('sharemate_theme')||'light');
calcHost();calcSave();
try{const saved=JSON.parse(localStorage.getItem('sharemate_test')||'null');
if(saved){document.getElementById('tname').value=saved.name;document.getElementById('temail').value=saved.email;
document.getElementById('dashmsg').textContent=saved.name+' ('+saved.email+') · 테스트 참여 중';}}catch(e){}
</script></body></html>`;
    return new Response(html, { headers: { "content-type": "text/html;charset=utf-8" } });
  }
};
