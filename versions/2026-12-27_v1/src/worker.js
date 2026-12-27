// ShareMate Cloudflare Worker v1 (2026-12-27)
// Deployed: https://sharemate.youngjojo062.workers.dev/
const services = [
  ["스트리밍","Netflix","A$9.93","-66%"],
  ["영상·음악","YouTube Premium","A$6.24","-73%"],
  ["음악","Spotify","A$7.14","-74%"],
  ["스트리밍","Disney+","A$7.49","-25%"],
  ["AI·업무","Google AI Pro","A$8.04","-76%"],
  ["업무","Microsoft 365 Family","A$4.72",""],
  ["보안","NordPass Family","A$3.85",""],
  ["학습","Duolingo Super","A$4.71","-68%"],
  ["학습","Quizlet Family","A$3.00~5.00",""],
  ["게임","Nintendo Switch Online","A$2.91","-51%"]
];
export default {
  async fetch() {
    const cards = services.map(s =>
      `<div class="card"><div class="cat">${s[0]}</div><h3>${s[1]}</h3><div class="price">${s[2]}/월</div><div class="off">${s[3]}</div></div>`
    ).join("");
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ShareMate</title><style>body{font-family:system-ui;margin:0;background:#f6f7f9;color:#111}main{max-width:960px;margin:auto;padding:24px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}.card{background:#fff;border-radius:14px;padding:16px}.cat{color:#666;font-size:13px}.price{font-size:22px;font-weight:700}.off{color:#0a7d42;font-weight:700}</style></head><body><main><h1>ShareMate</h1><p>런칭 전 테스트 모델 · 실제 결제·실제 계정 공유 없음</p><h2>나눠 낼 수 있는 구독</h2><div class="grid">${cards}</div></main></body></html>`;
    return new Response(html, { headers: { "content-type": "text/html;charset=utf-8" } });
  }
};
