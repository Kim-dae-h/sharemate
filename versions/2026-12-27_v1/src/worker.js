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

export default {
  async fetch(request, env) {
    let services = [];
    try {
      const r = await env.DB.prepare("SELECT id, category, name, seat_price, discount_rate FROM services").all();
      services = r.results || [];
    } catch (e) { services = []; }
    const order = ["netflix","youtube","spotify","disney","google-ai","ms365","nordpass","duolingo","quizlet","nintendo"];
    services.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
    const cards = services.map(s => {
      const d = DETAIL[s.id] || {};
      const logo = d.domain ? `<span class="logoWrap"><img class="svcLogo" src="https://www.google.com/s2/favicons?domain=${esc(d.domain)}&sz=128" alt="${esc(s.name)} 로고" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="logoFallback" style="display:none">${esc(s.name.charAt(0))}</span></span>` : "";
      return `<article class="card svc" data-cat="${esc(s.category)}" data-name="${esc(s.name.toLowerCase())}" onclick="toggleDetail(this)">
        <div class="svcHead">${logo}<div><div class="cat">${esc(s.category)}</div><h3>${esc(s.name)}</h3></div></div>
        <div class="price">${esc(s.seat_price)}<span>/월</span></div>
        <div class="off">${esc(s.discount_rate || "할인률 —")}</div>
        <div class="detail" hidden>
          <p><b>주최자 원래 요금</b> ${esc(d.orig||"-")}</p>
          <p><b>참여자 자리 가격</b> ${esc(s.seat_price)}/월 · 수수료 포함 · 약정 없음</p>
          <p><b>할인율</b> ${esc(s.discount_rate||"—")}</p>
          <p><b>자리 수</b> ${esc(d.seats||"-")}</p>
          <p><b>초대 방식</b> ${esc(d.invite||"-")}</p>
          <p><b>주소 조건</b> ${esc(d.addr||"-")}</p>
          ${d.official ? `<p style="margin-top:12px"><a class="btn official" href="${esc(d.official)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">${logo} 공식 사이트 열기</a></p>
          <div class="policy"><b>ShareMate 정책</b>
          <p>· 주최자는 공식 사이트에서 먼저 구매한 뒤 빈자리를 등록합니다.</p>
          <p>· 초대 링크를 ShareMate에 미리 저장하면 결제 즉시 자동 전달됩니다.</p>
          <p>· 비밀번호 공유는 금지하며, 공식 초대·라이선스 전달만 허용합니다.</p>
          ${["youtube","spotify"].includes(s.id) ? "<p>· 이 서비스는 같은 거주지 조건이 있어 낯선 사람 자리 등록을 차단합니다.</p>" : ""}
          <p>· 해지는 약정 없이 당월분만 부담하고, 자리가 작동하지 않으면 24시간 내 신고 시 환불을 검토합니다.</p></div>` : ""}
          <button class="btn" onclick="event.stopPropagation();alert('런칭 전 테스트 모델입니다. 실제 결제는 이뤄지지 않습니다.')">참여하기 (테스트)</button>
        </div></article>`;
    }).join("");

    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>ShareMate — 호주 구독 공유</title>
<style>
*{box-sizing:border-box}body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;margin:0;background:#f7f5ff;color:#1d1730}
.topbar{position:sticky;top:0;z-index:20;background:#fff3cd;color:#664d03;text-align:center;padding:10px 14px;font-size:13px;font-weight:600}
header{background:#fff;border-bottom:1px solid #e3e8ee;padding:14px 20px}
.logo{font-size:24px;font-weight:800;color:#6c3ce9}.logo small{display:block;font-size:12px;font-weight:500;color:#667}
nav{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
nav button{border:1px solid #d5dde6;background:#fff;border-radius:999px;padding:8px 14px;cursor:pointer;font-size:14px}
nav button.on{background:#6c3ce9;color:#fff;border-color:#6c3ce9}
main{max-width:1080px;margin:auto;padding:20px 16px 40px}
.card{background:#fff;border-radius:20px;border:1px solid #ece5ff;padding:18px;box-shadow:0 1px 4px rgba(0,0,0,.06)}
.hero{background:linear-gradient(135deg,#6c3ce9,#7c4dff 55%,#9b6bff);color:#fff;border-radius:20px;padding:34px 26px;margin:18px 0}
.hero h1{margin:0 0 8px;font-size:34px}.hero p{opacity:.85;margin:0 0 18px}
.btn{background:#6c3ce9;color:#fff;border:0;border-radius:10px;padding:11px 18px;font-weight:700;cursor:pointer;font-size:15px}
.btn.sub{background:#fff;color:#6c3ce9}.btn.ghost{background:#efe9ff;color:#6c3ce9}
input,select,textarea{width:100%;padding:11px;border:1px solid #ccd6e0;border-radius:10px;margin:6px 0 12px;font-size:15px}
.row{display:flex;gap:10px;flex-wrap:wrap}.row>*{flex:1;min-width:160px}
.filters{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}
.filters button{border:1px solid #d5dde6;background:#fff;border-radius:999px;padding:7px 13px;cursor:pointer}
.filters button.on{background:#7c4dff;color:#fff;border-color:#7c4dff}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}
.svc{cursor:pointer}.cat{color:#667;font-size:13px}.svc h3{margin:6px 0}
.price{font-size:24px;font-weight:800}.price span{font-size:13px;color:#667;font-weight:500}
.off{display:inline-block;background:#efe9ff;color:#6c3ce9;font-weight:800;margin-top:6px;padding:3px 10px;border-radius:999px;font-size:13px}
.detail{margin-top:12px;border-top:1px solid #e6ebf0;padding-top:10px;font-size:14px}.detail p{margin:6px 0}
details{background:#fff;border-radius:20px;border:1px solid #ece5ff;padding:16px 18px;margin:14px 0;box-shadow:0 1px 4px rgba(0,0,0,.06)}
summary{font-weight:800;cursor:pointer;font-size:17px}
table{width:100%;border-collapse:collapse;margin:12px 0;font-size:14px}th,td{border-bottom:1px solid #e6ebf0;padding:9px;text-align:left}
footer{color:#667;font-size:13px;padding:24px 16px;max-width:1080px;margin:auto;line-height:1.6}
h2{margin:26px 0 6px}.muted{color:#667}
.svcHead{display:flex;gap:12px;align-items:center}
.logoWrap{display:inline-flex;flex:none}
.svcLogo{width:44px;height:44px;border-radius:12px;object-fit:contain;background:#fff;border:1px solid #ece5ff;padding:4px}
.logoFallback{width:44px;height:44px;border-radius:12px;background:#6c3ce9;color:#fff;font-weight:800;font-size:20px;align-items:center;justify-content:center}
.btn.official{display:inline-flex;align-items:center;gap:8px;text-decoration:none;background:#fff;color:#6c3ce9;border:2px solid #7c4dff}
.btn.official .svcLogo{width:24px;height:24px;border-radius:6px;border:0;padding:0}
.btn.official .logoFallback{width:24px;height:24px;border-radius:6px;font-size:13px}
.policy{background:#f7f5ff;border:1px solid #e2d8ff;border-radius:14px;padding:12px 14px;margin:10px 0;font-size:13px}
.policy p{margin:5px 0}
@media(max-width:640px){.hero h1{font-size:27px}}
</style></head><body>
<div class="topbar">런칭 전 테스트 모델 · 실제 결제·실제 계정 공유 없음 / 표시 가격은 예시이며 카드 청구는 이뤄지지 않습니다</div>
<header><div class="logo">ShareMate<small>호주 구독 공유 · 공식 방식만</small></div>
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
<footer>ShareMate는 런칭 전 테스트 모델입니다. 실제 결제·실제 계정 공유는 이뤄지지 않으며, 표시 가격은 예시입니다. 각 서비스 이름은 설명 목적이며 해당 회사와 제휴 관계가 아닙니다. 비밀번호 공유, 주소 위장, 해외 저가권 우회 구매·재판매는 허용하지 않습니다.</footer>
<script>
const cats=["전체","스트리밍","음악","AI·업무","업무","보안","학습","게임"];let curCat="전체";
document.getElementById('filters').innerHTML=cats.map(c=>'<button data-c="'+c+'" class="'+(c==='전체'?'on':'')+'" onclick="setCat(this)">'+c+'</button>').join('');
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
calcHost();calcSave();
try{const saved=JSON.parse(localStorage.getItem('sharemate_test')||'null');
if(saved){document.getElementById('tname').value=saved.name;document.getElementById('temail').value=saved.email;
document.getElementById('dashmsg').textContent=saved.name+' ('+saved.email+') · 테스트 참여 중';}}catch(e){}
</script></body></html>`;
    return new Response(html, { headers: { "content-type": "text/html;charset=utf-8" } });
  }
};
