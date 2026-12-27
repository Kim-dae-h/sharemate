// ShareMate Cloudflare Worker v1 (2026-12-27) + D1 DB
// Deployed: https://sharemate.youngjojo062.workers.dev/
export default {
  async fetch(request, env) {
    const { results } = await env.DB.prepare(
      "SELECT category, name, seat_price, discount_rate FROM services ORDER BY name"
    ).all();
    const cards = results.map(s =>
      `<div class="card"><div class="cat">${s.category}</div><h3>${s.name}</h3><div class="price">${s.seat_price}/월</div><div class="off">${s.discount_rate || ""}</div></div>`
    ).join("");
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ShareMate</title><style>body{font-family:system-ui;margin:0;background:#f6f7f9;color:#111}main{max-width:960px;margin:auto;padding:24px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}.card{background:#fff;border-radius:14px;padding:16px}.cat{color:#666;font-size:13px}.price{font-size:22px;font-weight:700}.off{color:#0a7d42;font-weight:700}</style></head><body><main><h1>ShareMate</h1><p>런칭 전 테스트 모델 · 실제 결제·실제 계정 공유 없음 · DB 연결됨</p><h2>나눠 낼 수 있는 구독</h2><div class="grid">${cards}</div></main></body></html>`;
    return new Response(html, { headers: { "content-type": "text/html;charset=utf-8" } });
  }
};
