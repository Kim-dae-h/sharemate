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
const feeIncl=base=>base*1.08+2.10; // Sharesub AU 방식: 참여자 수수료 A$2.10+8% 포함 표시, 주최자 수수료 없음
const FEE=1.08;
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
// 자리 가격 기준: 주최자가 정한 기본가 + 참여자 수수료(A$2.10+8%) 포함 표시가. 총액 나누기 자동계산을 자리 가격으로 쓰지 않는다.
// 아래 값은 Sharesub AU 표시가(수수료 포함, 2026-12-28 확인)를 기준 자리 가격으로 사용. 미확인 서비스는 없음(가격 확정 문구).
const SEAT_PRICE={netflix:9.93,youtube:9.48,"youtube-premium":9.48,spotify:7.14,disney:7.77,"google-ai":8.04,"google-ai-pro":8.04,ms365:4.72,"microsoft-365-family":4.72,duolingo:4.71,"duolingo-super":4.71,nintendo:3.00,"nintendo-switch-online":3.00,"xbox-game-pass-ultimate":16.13,"playstation-plus-premium":16.65,"apple-music":11.09,"prime-video":5.70};
const seatPriceOf=id=>SEAT_PRICE[id]??null;
const perPerson=(id,people)=>seatPriceOf(id);
const aud=v=>"A$"+Number(v).toFixed(2);
const baseOf=pp=>Math.round(((pp-2.10)/1.08)*100)/100; // 참여자 표시가에서 수수료 A$2.10+8%를 뺀 주최자 자리 기본가
const payoutLine=(id,pp,seats)=>{const base=baseOf(pp);return `<tr style="font-weight:800"><td>주최자가 받는 금액 (자리 기본가 ${aud(base)} × ${seats}자리, 주최자 수수료 없음)</td><td>${aud(base*seats)}/월 수령</td></tr>`;};
const savingOf=id=>{const pl=PLANS[id];const pp=perPerson(id,pl.maxPeople);if(pp==null)return {pp:null,save:0,rate:0};return {pp,save:pl.solo-pp,rate:pl.solo>0?Math.round((pl.solo-pp)/pl.solo*100):0};};
function peopleTable(id){
 const pl=PLANS[id];const pp=seatPriceOf(id);
 if(pp==null)return `<p>주최자 등록 시 가격 확정 — 주최자가 자리 기본가를 정하면 참여자 표시가(수수료 A$2.10+8% 포함)가 확정됩니다.</p>`;
 if(id==="netflix")return `<table><tr><th>구분</th><th>금액</th></tr><tr><td>주최자 프리미엄 요금제</td><td>A$28.99/월</td></tr><tr><td>추가 멤버 (1명당, 최대 2명)</td><td>A$8.99/월</td></tr><tr style="font-weight:800"><td>참여자 자리 가격 (수수료 포함)</td><td>${aud(pp)}/월</td></tr>${payoutLine(id,pp,3)}</table><p class="muted" style="font-size:12px">주최자 프리미엄 A$28.99는 넷플릭스 공식 가격이고, 주최자 수령액은 자리 기본가 A$7.25 × 3자리 = A$21.75/월입니다. Sharesub 'Share my subscription' 표시 A$21.74와는 반올림 차이입니다. 참여자 자리 가격 A$9.93은 수수료(A$2.10+8%) 포함 금액으로, 주최자 수령액과 구분됩니다. 기준: Sharesub AU 표시가 (2026-12-28 확인)</p>`;
 if(id==="disney")return `<table><tr><th>구분</th><th>금액</th></tr><tr><td>주최자 프리미엄 요금제</td><td>A$24.99/월</td></tr><tr><td>추가 멤버 (최대 1명)</td><td>공식 추가 멤버 요금 별도</td></tr><tr style="font-weight:800"><td>참여자 자리 가격 (수수료 포함)</td><td>${aud(pp)}/월</td></tr>${payoutLine(id,pp,1)}</table><p class="muted" style="font-size:12px">주최자 수령액은 자리 기본가 × 자리 수이며 주최자 수수료가 없습니다. 참여자 자리 가격은 수수료(A$2.10+8%) 포함 금액입니다. 기준: Sharesub AU 표시가 (2026-12-28 확인)</p>`;
 let rows="";for(let n=2;n<=pl.maxPeople;n++){rows+=`<tr${n===pl.maxPeople?' style="font-weight:800"':''}><td>${n}명${n===pl.maxPeople?" (최대)":""}</td><td>${aud(pp)}/월</td><td>혼자 대비 ${aud(Math.max(0,pl.solo-pp))} 절약</td></tr>`;}
 return `<table><tr><th>공유 인원 (주최자 포함)</th><th>자리 가격 (수수료 포함)</th><th>절약</th></tr>${rows}</table><table>${payoutLine(id,pp,pl.maxPeople-1)}</table><p class="muted" style="font-size:12px">자리 가격은 주최자가 정한 기본가에 참여자 수수료(A$2.10+8%)를 포함해 표시하며, 인원수와 무관하게 주최자 설정 가격을 따릅니다. 기준: Sharesub AU 표시가 (2026-12-28 확인)</p>`;
}
const CAT_CATS=["스트리밍", "음악", "AI·업무", "업무", "보안", "학습", "게임", "뉴스·잡지", "건강·피트니스", "디자인", "개발", "클라우드", "음식·생활"];
const CATALOG_RAW=[["netflix","Netflix",0,3,0,46.97,"netflix.com"],["disney","Disney+",0,2,0,32.98,"disneyplus.com"],["youtube-premium","YouTube Premium",0,6,2,39.99,"youtube.com"],["spotify","Spotify",1,6,2,27.99,"spotify.com"],["google-ai-pro","Google AI Pro",2,6,1,32.99,"gemini.google.com"],["microsoft-365-family","Microsoft 365 Family",3,6,1,18,"microsoft.com"],["nordpass-family","NordPass Family",4,6,1,3.39,"nordpass.com"],["duolingo-super","Duolingo Super",5,6,0,14.58,"duolingo.com"],["quizlet-family","Quizlet Family",5,5,0,10.5,"quizlet.com"],["quizlet-family","Quizlet Family",5,5,0,10.5,"quizlet.com"],["nintendo-switch-online","Nintendo Switch Online",6,8,1,4.58,"nintendo.com"],["hbo-max","HBO Max",0,6,0,null,"max.com"],["paramount","Paramount+",0,6,0,null,"paramountplus.com"],["apple-tv","Apple TV+",0,6,0,null,"tv.apple.com"],["prime-video","Prime Video",0,6,0,null,"primevideo.com"],["hulu","Hulu",0,6,0,null,"hulu.com"],["crunchyroll","Crunchyroll",0,6,0,null,"crunchyroll.com"],["peacock","Peacock",0,6,0,null,"peacocktv.com"],["stan","Stan",0,6,0,null,"stan.com.au"],["binge","Binge",0,6,0,null,"binge.com.au"],["kayo-sports","Kayo Sports",0,6,0,null,"kayosports.com.au"],["foxtel-now","Foxtel Now",0,6,0,null,""],["britbox","BritBox",0,6,0,null,"britbox.com"],["shudder","Shudder",0,6,0,null,""],["mubi","MUBI",0,6,0,null,"mubi.com"],["curiosity-stream","Curiosity Stream",0,6,0,null,""],["discovery","Discovery+",0,6,0,null,"discoveryplus.com"],["espn","ESPN+",0,6,0,null,"espn.com"],["dazn","DAZN",0,6,0,null,"dazn.com"],["fubo","Fubo",0,6,0,null,""],["sling-tv","Sling TV",0,6,0,null,""],["philo","Philo",0,6,0,null,""],["amc","AMC+",0,6,0,null,""],["starz","Starz",0,6,0,null,""],["showtime","Showtime",0,6,0,null,""],["cinemax","Cinemax",0,6,0,null,""],["acorn-tv","Acorn TV",0,6,0,null,""],["sundance-now","Sundance Now",0,6,0,null,""],["hallmark-movies-now","Hallmark Movies Now",0,6,0,null,""],["pure-flix","Pure Flix",0,6,0,null,""],["up-faith-family","UP Faith & Family",0,6,0,null,""],["dove-channel","Dove Channel",0,6,0,null,""],["gaia","Gaia",0,6,0,null,""],["hayu","Hayu",0,6,0,null,""],["wow-presents-plus","WOW Presents Plus",0,6,0,null,""],["docsville","Docsville",0,6,0,null,""],["magellantv","MagellanTV",0,6,0,null,""],["topic","Topic",0,6,0,null,""],["ovid","Ovid",0,6,0,null,""],["kanopy","Kanopy",0,6,0,null,""],["hoopla","Hoopla",0,6,0,null,""],["tubi","Tubi",0,6,0,null,""],["pluto-tv","Pluto TV",0,6,0,null,""],["freevee","Freevee",0,6,0,null,""],["plex","Plex",0,6,0,null,""],["jellyfin","Jellyfin",0,6,0,null,""],["emby","Emby",0,6,0,null,""],["viki","Viki",0,6,0,null,""],["iqiyi","iQIYI",0,6,0,null,""],["wetv","WeTV",0,6,0,null,""],["viu","Viu",0,6,0,null,""],["hotstar","Hotstar",0,6,0,null,""],["zee5","Zee5",0,6,0,null,""],["sonyliv","SonyLIV",0,6,0,null,""],["altbalaji","ALTBalaji",0,6,0,null,""],["mx-player","MX Player",0,6,0,null,""],["tving","Tving",0,6,0,null,""],["wavve","Wavve",0,6,0,null,""],["watcha","Watcha",0,6,0,null,""],["coupang-play","Coupang Play",0,6,0,null,""],["laftel","Laftel",0,6,0,null,""],["abema","Abema",0,6,0,null,""],["u-next","U-NEXT",0,6,0,null,""],["hulu-japan","Hulu Japan",0,6,0,null,""],["dtv","dTV",0,6,0,null,""],["fod","FOD",0,6,0,null,""],["paravi","Paravi",0,6,0,null,""],["lemino","Lemino",0,6,0,null,""],["nhk-plus","NHK Plus",0,6,0,null,""],["bbc-iplayer","BBC iPlayer",0,6,0,null,""],["itvx","ITVX",0,6,0,null,""],["channel-4","Channel 4",0,6,0,null,""],["my5","My5",0,6,0,null,""],["sky-go","Sky Go",0,6,0,null,""],["now","NOW",0,6,0,null,""],["virgin-tv-go","Virgin TV Go",0,6,0,null,""],["canal","Canal+",0,6,0,null,""],["molotov","Molotov",0,6,0,null,""],["salto","Salto",0,6,0,null,""],["joyn","Joyn",0,6,0,null,""],["rtl","RTL+",0,6,0,null,""],["wow","WOW",0,6,0,null,""],["zattoo","Zattoo",0,6,0,null,""],["magentatv","MagentaTV",0,6,0,null,""],["viaplay","Viaplay",0,6,0,null,""],["tv2-play","TV2 Play",0,6,0,null,""],["c-more","C More",0,6,0,null,""],["hbo","HBO",0,6,0,null,""],["max","Max",0,6,0,null,""],["google-tv","Google TV",0,6,0,null,""],["roku-channel","Roku Channel",0,6,0,null,""],["xumo","Xumo",0,6,0,null,""],["sling","Sling",0,6,0,null,""],["apple-music","Apple Music",1,6,0,null,"music.apple.com"],["youtube-music","YouTube Music",1,6,0,null,""],["tidal","Tidal",1,6,0,null,"tidal.com"],["deezer","Deezer",1,6,0,null,"deezer.com"],["amazon-music-unlimited","Amazon Music Unlimited",1,6,0,null,""],["qobuz","Qobuz",1,6,0,null,""],["soundcloud-go","SoundCloud Go+",1,6,0,null,"soundcloud.com"],["bandcamp","Bandcamp",1,6,0,null,"bandcamp.com"],["napster","Napster",1,6,0,null,""],["pandora","Pandora",1,6,0,null,""],["iheartradio","iHeartRadio",1,6,0,null,""],["tunein-premium","TuneIn Premium",1,6,0,null,""],["siriusxm","SiriusXM",1,6,0,null,""],["calm-radio","Calm Radio",1,6,0,null,""],["idagio","Idagio",1,6,0,null,""],["primephonic","Primephonic",1,6,0,null,""],["stageit","StageIt",1,6,0,null,""],["nugs-net","Nugs.net",1,6,0,null,""],["liveone","LiveOne",1,6,0,null,""],["audius","Audius",1,6,0,null,""],["anghami","Anghami",1,6,0,null,""],["jiosaavn","JioSaavn",1,6,0,null,""],["gaana","Gaana",1,6,0,null,""],["wynk-music","Wynk Music",1,6,0,null,""],["hungama-music","Hungama Music",1,6,0,null,""],["kkbox","KKBOX",1,6,0,null,""],["line-music","Line Music",1,6,0,null,""],["awa","AWA",1,6,0,null,""],["recochoku","Recochoku",1,6,0,null,""],["mora","Mora",1,6,0,null,""],["ototoy","OTOTOY",1,6,0,null,""],["melon","Melon",1,6,0,null,""],["genie-music","Genie Music",1,6,0,null,""],["bugs-music","Bugs Music",1,6,0,null,""],["flo","Flo",1,6,0,null,""],["vibe","Vibe",1,6,0,null,""],["soribada","Soribada",1,6,0,null,""],["deezer-hifi","Deezer HiFi",1,6,0,null,""],["tidal-hifi","Tidal HiFi",1,6,0,null,""],["qobuz-studio","Qobuz Studio",1,6,0,null,""],["spotify-family","Spotify Family",1,6,0,null,""],["apple-music-family","Apple Music Family",1,6,0,null,""],["amazon-music-family","Amazon Music Family",1,6,0,null,""],["youtube-music-family","YouTube Music Family",1,6,0,null,""],["deezer-family","Deezer Family",1,6,0,null,""],["tidal-family","Tidal Family",1,6,0,null,""],["mixcloud-select","Mixcloud Select",1,6,0,null,""],["beatport-link","Beatport Link",1,6,0,null,""],["beatsource-link","Beatsource Link",1,6,0,null,""],["djcity","DJcity",1,6,0,null,""],["digital-dj-pool","Digital DJ Pool",1,6,0,null,""],["promo-only","Promo Only",1,6,0,null,""],["crate-connect","Crate Connect",1,6,0,null,""],["club-killers","Club Killers",1,6,0,null,""],["headliner-music-club","Headliner Music Club",1,6,0,null,""],["bpm-supreme","BPM Supreme",1,6,0,null,""],["franchise-record-pool","Franchise Record Pool",1,6,0,null,""],["mymp3pool","MyMP3Pool",1,6,0,null,""],["smashvision","SmashVision",1,6,0,null,""],["video-tool-pool","Video Tool Pool",1,6,0,null,""],["direct-music-service","Direct Music Service",1,6,0,null,""],["idjpool","iDJPool",1,6,0,null,""],["late-night-record-pool","Late Night Record Pool",1,6,0,null,""],["chatgpt-plus","ChatGPT Plus",2,5,1,null,"chatgpt.com"],["chatgpt-team","ChatGPT Team",2,5,1,null,""],["claude-pro","Claude Pro",2,5,1,null,"claude.ai"],["claude-team","Claude Team",2,5,1,null,""],["google-ai-ultra","Google AI Ultra",2,5,1,null,""],["perplexity-pro","Perplexity Pro",2,5,1,null,"perplexity.ai"],["gemini-advanced","Gemini Advanced",2,5,1,null,""],["midjourney","Midjourney",2,5,1,null,"midjourney.com"],["dall-e","DALL·E",2,5,1,null,""],["runway","Runway",2,5,1,null,"runwayml.com"],["pika","Pika",2,5,1,null,""],["luma-dream-machine","Luma Dream Machine",2,5,1,null,""],["kling-ai","Kling AI",2,5,1,null,""],["hailuo-ai","Hailuo AI",2,5,1,null,""],["sora","Sora",2,5,1,null,""],["veo","Veo",2,5,1,null,""],["leonardo-ai","Leonardo AI",2,5,1,null,""],["ideogram","Ideogram",2,5,1,null,""],["firefly","Firefly",2,5,1,null,""],["stable-diffusion","Stable Diffusion",2,5,1,null,""],["leonardo","Leonardo",2,5,1,null,""],["playground-ai","Playground AI",2,5,1,null,""],["nightcafe","NightCafe",2,5,1,null,""],["artbreeder","Artbreeder",2,5,1,null,""],["jasper","Jasper",2,5,1,null,""],["copy-ai","Copy.ai",2,5,1,null,""],["writesonic","Writesonic",2,5,1,null,""],["rytr","Rytr",2,5,1,null,""],["grammarly-premium","Grammarly Premium",2,5,1,null,"grammarly.com"],["quillbot","QuillBot",2,5,1,null,""],["wordtune","Wordtune",2,5,1,null,""],["otter-ai","Otter.ai",2,5,1,null,""],["fireflies-ai","Fireflies.ai",2,5,1,null,""],["fathom","Fathom",2,5,1,null,""],["tl-dv","tl;dv",2,5,1,null,""],["grain","Grain",2,5,1,null,""],["avoma","Avoma",2,5,1,null,""],["gong","Gong",2,5,1,null,""],["chorus","Chorus",2,5,1,null,""],["dialpad-ai","Dialpad AI",2,5,1,null,""],["krisp","Krisp",2,5,1,null,""],["descript","Descript",2,5,1,null,""],["elevenlabs","ElevenLabs",2,5,1,null,"elevenlabs.io"],["murf-ai","Murf AI",2,5,1,null,""],["play-ht","Play.ht",2,5,1,null,""],["speechify","Speechify",2,5,1,null,""],["naturalreader","NaturalReader",2,5,1,null,""],["whisper","Whisper",2,5,1,null,""],["assemblyai","AssemblyAI",2,5,1,null,""],["rev","Rev",2,5,1,null,""],["trint","Trint",2,5,1,null,""],["sonix","Sonix",2,5,1,null,""],["happy-scribe","Happy Scribe",2,5,1,null,""],["notion-ai","Notion AI",2,5,1,null,"notion.so"],["mem","Mem",2,5,1,null,""],["reflect","Reflect",2,5,1,null,""],["capacities","Capacities",2,5,1,null,""],["tana","Tana",2,5,1,null,""],["roam-research","Roam Research",2,5,1,null,""],["obsidian-sync","Obsidian Sync",2,5,1,null,""],["logseq","Logseq",2,5,1,null,""],["ulysses","Ulysses",2,5,1,null,""],["ia-writer","iA Writer",2,5,1,null,""],["scrivener","Scrivener",2,5,1,null,""],["todoist-premium","Todoist Premium",2,5,1,null,"todoist.com"],["ticktick-premium","TickTick Premium",2,5,1,null,""],["things","Things",2,5,1,null,""],["omnifocus","Omnifocus",2,5,1,null,""],["sunsama","Sunsama",2,5,1,null,""],["motion","Motion",2,5,1,null,""],["reclaim-ai","Reclaim.ai",2,5,1,null,""],["clockwise","Clockwise",2,5,1,null,""],["calendly","Calendly",2,5,1,null,"calendly.com"],["cal-com","Cal.com",2,5,1,null,""],["doodle","Doodle",2,5,1,null,""],["when2meet","When2meet",2,5,1,null,""],["savvycal","SavvyCal",2,5,1,null,""],["x-ai","x.ai",2,5,1,null,""],["superhuman","Superhuman",2,5,1,null,""],["spark-premium","Spark Premium",2,5,1,null,""],["newton-mail","Newton Mail",2,5,1,null,""],["missive","Missive",2,5,1,null,""],["front","Front",2,5,1,null,""],["help-scout","Help Scout",2,5,1,null,""],["intercom","Intercom",2,5,1,null,""],["zendesk","Zendesk",2,5,1,null,""],["freshdesk","Freshdesk",2,5,1,null,""],["crisp","Crisp",2,5,1,null,""],["drift","Drift",2,5,1,null,""],["hubspot","HubSpot",2,5,1,null,"hubspot.com"],["salesforce","Salesforce",2,5,1,null,"salesforce.com"],["pipedrive","Pipedrive",2,5,1,null,""],["close","Close",2,5,1,null,""],["apollo-io","Apollo.io",2,5,1,null,""],["microsoft-365-personal","Microsoft 365 Personal",3,6,1,null,""],["google-workspace","Google Workspace",3,6,1,null,"workspace.google.com"],["notion-plus","Notion Plus",3,6,1,null,"notion.so"],["slack-pro","Slack Pro",3,6,1,null,"slack.com"],["slack-business","Slack Business+",3,6,1,null,""],["discord-nitro","Discord Nitro",3,6,1,null,"discord.com"],["zoom-pro","Zoom Pro",3,6,1,null,"zoom.us"],["google-meet","Google Meet",3,6,1,null,""],["webex","Webex",3,6,1,null,""],["goto-meeting","GoTo Meeting",3,6,1,null,""],["ringcentral","RingCentral",3,6,1,null,""],["dialpad","Dialpad",3,6,1,null,""],["aircall","Aircall",3,6,1,null,""],["openphone","OpenPhone",3,6,1,null,""],["grasshopper","Grasshopper",3,6,1,null,""],["nextiva","Nextiva",3,6,1,null,""],["8x8","8x8",3,6,1,null,""],["vonage","Vonage",3,6,1,null,""],["zoom-phone","Zoom Phone",3,6,1,null,""],["slack-connect","Slack Connect",3,6,1,null,""],["miro","Miro",3,6,1,null,"miro.com"],["mural","Mural",3,6,1,null,""],["figjam","FigJam",3,6,1,null,""],["lucidchart","Lucidchart",3,6,1,null,""],["lucidpress","Lucidpress",3,6,1,null,""],["whimsical","Whimsical",3,6,1,null,""],["excalidraw","Excalidraw+",3,6,1,null,""],["diagrams-net","Diagrams.net",3,6,1,null,""],["smartdraw","SmartDraw",3,6,1,null,""],["visio","Visio",3,6,1,null,""],["draw-io","Draw.io",3,6,1,null,""],["coggle","Coggle",3,6,1,null,""],["mindmeister","MindMeister",3,6,1,null,""],["xmind","XMind",3,6,1,null,""],["mindnode","MindNode",3,6,1,null,""],["simplemind","SimpleMind",3,6,1,null,""],["ithoughts","iThoughts",3,6,1,null,""],["thebrain","TheBrain",3,6,1,null,""],["airtable","Airtable",3,6,1,null,"airtable.com"],["smartsheet","Smartsheet",3,6,1,null,""],["monday-com","Monday.com",3,6,1,null,"monday.com"],["asana","Asana",3,6,1,null,"asana.com"],["clickup","ClickUp",3,6,1,null,"clickup.com"],["trello-premium","Trello Premium",3,6,1,null,"trello.com"],["wrike","Wrike",3,6,1,null,""],["basecamp","Basecamp",3,6,1,null,""],["teamwork","Teamwork",3,6,1,null,""],["podio","Podio",3,6,1,null,""],["hive","Hive",3,6,1,null,""],["nifty","Nifty",3,6,1,null,""],["paymo","Paymo",3,6,1,null,""],["functionfox","FunctionFox",3,6,1,null,""],["accelo","Accelo",3,6,1,null,""],["kantata","Kantata",3,6,1,null,""],["workamajig","Workamajig",3,6,1,null,""],["scoro","Scoro",3,6,1,null,""],["productive","Productive",3,6,1,null,""],["harvest","Harvest",3,6,1,null,""],["toggl-track","Toggl Track",3,6,1,null,""],["clockify","Clockify",3,6,1,null,""],["time-doctor","Time Doctor",3,6,1,null,""],["hubstaff","Hubstaff",3,6,1,null,""],["rescuetime","RescueTime",3,6,1,null,""],["focus-will","Focus@Will",3,6,1,null,""],["brain-fm","Brain.fm",3,6,1,null,""],["noisli","Noisli",3,6,1,null,""],["endel","Endel",3,6,1,null,""],["portal","Portal",3,6,1,null,""],["forest-app","Forest App",3,6,1,null,""],["freedom","Freedom",3,6,1,null,""],["cold-turkey","Cold Turkey",3,6,1,null,""],["selfcontrol","SelfControl",3,6,1,null,""],["one-sec","One Sec",3,6,1,null,""],["opal","Opal",3,6,1,null,""],["clearspace","ClearSpace",3,6,1,null,""],["jomo","Jomo",3,6,1,null,""],["screenzen","ScreenZen",3,6,1,null,""],["appblock","AppBlock",3,6,1,null,""],["stayfocusd","StayFocusd",3,6,1,null,""],["leechblock","LeechBlock",3,6,1,null,""],["blocksite","BlockSite",3,6,1,null,""],["proton-pass","Proton Pass",3,6,1,null,""],["enpass","Enpass",3,6,1,null,""],["roboform","RoboForm",3,6,1,null,""],["sticky-password","Sticky Password",3,6,1,null,""],["zoho-vault","Zoho Vault",3,6,1,null,""],["manageengine","ManageEngine",3,6,1,null,""],["cyberark","CyberArk",3,6,1,null,""],["beyondtrust","BeyondTrust",3,6,1,null,""],["delinea","Delinea",3,6,1,null,""],["hashicorp-vault","HashiCorp Vault",3,6,1,null,""],["aws-secrets-manager","AWS Secrets Manager",3,6,1,null,""],["azure-key-vault","Azure Key Vault",3,6,1,null,""],["google-secret-manager","Google Secret Manager",3,6,1,null,""],["nordvpn","NordVPN",4,6,1,null,"nordvpn.com"],["expressvpn","ExpressVPN",4,6,1,null,"expressvpn.com"],["surfshark","Surfshark",4,6,1,null,"surfshark.com"],["cyberghost","CyberGhost",4,6,1,null,""],["private-internet-access","Private Internet Access",4,6,1,null,""],["proton-vpn-plus","Proton VPN Plus",4,6,1,null,"protonvpn.com"],["mullvad","Mullvad",4,6,1,null,""],["ivpn","IVPN",4,6,1,null,""],["tunnelbear","TunnelBear",4,6,1,null,""],["hotspot-shield","Hotspot Shield",4,6,1,null,""],["ipvanish","IPVanish",4,6,1,null,""],["vyprvpn","VyprVPN",4,6,1,null,""],["strongvpn","StrongVPN",4,6,1,null,""],["torguard","TorGuard",4,6,1,null,""],["airvpn","AirVPN",4,6,1,null,""],["perfect-privacy","Perfect Privacy",4,6,1,null,""],["ovpn","OVPN",4,6,1,null,""],["azirevpn","AzireVPN",4,6,1,null,""],["mullvad-vpn","Mullvad VPN",4,6,1,null,""],["norton-360","Norton 360",4,6,1,null,"norton.com"],["mcafee-total-protection","McAfee Total Protection",4,6,1,null,""],["bitdefender-total-security","Bitdefender Total Security",4,6,1,null,""],["kaspersky-premium","Kaspersky Premium",4,6,1,null,""],["eset-smart-security","ESET Smart Security",4,6,1,null,""],["avast-premium","Avast Premium",4,6,1,null,""],["avg-ultimate","AVG Ultimate",4,6,1,null,""],["trend-micro-maximum-security","Trend Micro Maximum Security",4,6,1,null,""],["malwarebytes-premium","Malwarebytes Premium",4,6,1,null,"malwarebytes.com"],["sophos-home","Sophos Home",4,6,1,null,""],["f-secure-total","F-Secure Total",4,6,1,null,""],["bullguard","BullGuard",4,6,1,null,""],["panda-dome","Panda Dome",4,6,1,null,""],["totalav","TotalAV",4,6,1,null,""],["intego","Intego",4,6,1,null,""],["cleanmymac","CleanMyMac",4,6,1,null,""],["ccleaner-professional","CCleaner Professional",4,6,1,null,""],["iobit-advanced-systemcare","IObit Advanced SystemCare",4,6,1,null,""],["glary-utilities","Glary Utilities",4,6,1,null,""],["auslogics-boostspeed","Auslogics BoostSpeed",4,6,1,null,""],["ashampoo-winoptimizer","Ashampoo WinOptimizer",4,6,1,null,""],["wise-care-365","Wise Care 365",4,6,1,null,""],["malwarebytes","Malwarebytes",4,6,1,null,""],["adguard-premium","AdGuard Premium",4,6,1,null,""],["ublock-origin","uBlock Origin",4,6,1,null,""],["ghostery","Ghostery",4,6,1,null,""],["privacy-badger","Privacy Badger",4,6,1,null,""],["duckduckgo","DuckDuckGo",4,6,1,null,""],["brave-search","Brave Search",4,6,1,null,""],["startpage","Startpage",4,6,1,null,""],["ecosia","Ecosia",4,6,1,null,""],["kagi-search","Kagi Search",4,6,1,null,""],["you-com","You.com",4,6,1,null,""],["perplexity","Perplexity",4,6,1,null,""],["arc-search","Arc Search",4,6,1,null,""],["sigmaos","SigmaOS",4,6,1,null,""],["sidekick","Sidekick",4,6,1,null,""],["wavebox","Wavebox",4,6,1,null,""],["station","Station",4,6,1,null,""],["shift","Shift",4,6,1,null,""],["franz","Franz",4,6,1,null,""],["ferdium","Ferdium",4,6,1,null,""],["rambox","Rambox",4,6,1,null,""],["beeper","Beeper",4,6,1,null,""],["texts","Texts",4,6,1,null,""],["cordless","Cordless",4,6,1,null,""],["mimestream","Mimestream",4,6,1,null,""],["mailbird","Mailbird",4,6,1,null,""],["em-client","eM Client",4,6,1,null,""],["thunderbird","Thunderbird",4,6,1,null,""],["postbox","Postbox",4,6,1,null,""],["canary","Canary",4,6,1,null,""],["spark","Spark",4,6,1,null,""],["newton","Newton",4,6,1,null,""],["polymail","Polymail",4,6,1,null,""],["astro","Astro",4,6,1,null,""],["boomerang","Boomerang",4,6,1,null,""],["mixmax","Mixmax",4,6,1,null,""],["yesware","Yesware",4,6,1,null,""],["streak","Streak",4,6,1,null,""],["mailtrack","Mailtrack",4,6,1,null,""],["gmelius","Gmelius",4,6,1,null,""],["sortd","Sortd",4,6,1,null,""],["dragapp","DragApp",4,6,1,null,""],["hiver","Hiver",4,6,1,null,""],["front-app","Front App",4,6,1,null,""],["missive-app","Missive App",4,6,1,null,""],["helpscout","HelpScout",4,6,1,null,""],["kayako","Kayako",4,6,1,null,""],["liveagent","LiveAgent",4,6,1,null,""],["happyfox","HappyFox",4,6,1,null,""],["groove","Groove",4,6,1,null,""],["supportbee","SupportBee",4,6,1,null,""],["helprace","Helprace",4,6,1,null,""],["useresponse","UseResponse",4,6,1,null,""],["duolingo-max","Duolingo Max",5,6,0,null,""],["coursera-plus","Coursera Plus",5,6,0,null,"coursera.org"],["udemy-personal-plan","Udemy Personal Plan",5,6,0,null,"udemy.com"],["skillshare","Skillshare",5,6,0,null,"skillshare.com"],["masterclass","MasterClass",5,6,0,null,"masterclass.com"],["brilliant","Brilliant",5,6,0,null,"brilliant.org"],["khan-academy","Khan Academy",5,6,0,null,""],["datacamp","DataCamp",5,6,0,null,""],["pluralsight","Pluralsight",5,6,0,null,""],["linkedin-learning","LinkedIn Learning",5,6,0,null,""],["edx","edX",5,6,0,null,""],["futurelearn","FutureLearn",5,6,0,null,""],["openclassrooms","OpenClassrooms",5,6,0,null,""],["udacity","Udacity",5,6,0,null,""],["treehouse","Treehouse",5,6,0,null,""],["frontend-masters","Frontend Masters",5,6,0,null,""],["egghead","Egghead",5,6,0,null,""],["scrimba","Scrimba",5,6,0,null,""],["algoexpert","AlgoExpert",5,6,0,null,""],["leetcode-premium","LeetCode Premium",5,6,0,null,""],["hackerrank","HackerRank",5,6,0,null,""],["codewars","Codewars",5,6,0,null,""],["exercism","Exercism",5,6,0,null,""],["educative","Educative",5,6,0,null,""],["interview-cake","Interview Cake",5,6,0,null,""],["system-design-primer","System Design Primer",5,6,0,null,""],["bytebytego","ByteByteGo",5,6,0,null,""],["design-gurus","Design Gurus",5,6,0,null,""],["grokking","Grokking",5,6,0,null,""],["neetcode","NeetCode",5,6,0,null,""],["algomonster","AlgoMonster",5,6,0,null,""],["structy","Structy",5,6,0,null,""],["fullstack-open","Fullstack Open",5,6,0,null,""],["the-odin-project","The Odin Project",5,6,0,null,""],["freecodecamp","freeCodeCamp",5,6,0,null,""],["cs50","CS50",5,6,0,null,""],["harvard-online","Harvard Online",5,6,0,null,""],["mit-opencourseware","MIT OpenCourseWare",5,6,0,null,""],["stanford-online","Stanford Online",5,6,0,null,""],["yale-courses","Yale Courses",5,6,0,null,""],["oxford-online","Oxford Online",5,6,0,null,""],["cambridge-online","Cambridge Online",5,6,0,null,""],["babbel","Babbel",5,6,0,null,"babbel.com"],["rosetta-stone","Rosetta Stone",5,6,0,null,"rosettastone.com"],["pimsleur","Pimsleur",5,6,0,null,""],["busuu","Busuu",5,6,0,null,""],["memrise","Memrise",5,6,0,null,""],["lingoda","Lingoda",5,6,0,null,""],["italki","italki",5,6,0,null,""],["preply","Preply",5,6,0,null,""],["cambly","Cambly",5,6,0,null,""],["verbling","Verbling",5,6,0,null,""],["amazingtalker","AmazingTalker",5,6,0,null,""],["rype","Rype",5,6,0,null,""],["baselang","Baselang",5,6,0,null,""],["fluentu","FluentU",5,6,0,null,""],["lingq","LingQ",5,6,0,null,""],["readlang","Readlang",5,6,0,null,""],["language-reactor","Language Reactor",5,6,0,null,""],["anki","Anki",5,6,0,null,""],["mochi","Mochi",5,6,0,null,""],["remnote","RemNote",5,6,0,null,""],["studysmarter","StudySmarter",5,6,0,null,""],["knowt","Knowt",5,6,0,null,""],["brainscape","Brainscape",5,6,0,null,""],["cram","Cram",5,6,0,null,""],["flashcard-machine","Flashcard Machine",5,6,0,null,""],["chegg","Chegg",5,6,0,null,""],["course-hero","Course Hero",5,6,0,null,""],["numerade","Numerade",5,6,0,null,""],["photomath-plus","Photomath Plus",5,6,0,null,""],["symbolab","Symbolab",5,6,0,null,""],["mathway","Mathway",5,6,0,null,""],["brilliant-premium","Brilliant Premium",5,6,0,null,""],["khanmigo","Khanmigo",5,6,0,null,""],["synthesis","Synthesis",5,6,0,null,""],["outschool","Outschool",5,6,0,null,""],["varsity-tutors","Varsity Tutors",5,6,0,null,""],["wyzant","Wyzant",5,6,0,null,""],["preply-kids","Preply Kids",5,6,0,null,""],["lingokids","Lingokids",5,6,0,null,""],["abcmouse","ABCmouse",5,6,0,null,""],["homer","Homer",5,6,0,null,""],["reading-eggs","Reading Eggs",5,6,0,null,""],["mathseeds","Mathseeds",5,6,0,null,""],["teach-your-monster","Teach Your Monster",5,6,0,null,""],["night-zookeeper","Night Zookeeper",5,6,0,null,""],["prodigy-math","Prodigy Math",5,6,0,null,""],["splashlearn","SplashLearn",5,6,0,null,""],["ixl-learning","IXL Learning",5,6,0,null,""],["khan-academy-kids","Khan Academy Kids",5,6,0,null,""],["duolingo-abc","Duolingo ABC",5,6,0,null,""],["xbox-game-pass-ultimate","Xbox Game Pass Ultimate",6,5,1,null,"xbox.com"],["xbox-game-pass-core","Xbox Game Pass Core",6,5,1,null,""],["playstation-plus-premium","PlayStation Plus Premium",6,5,1,null,"playstation.com"],["playstation-plus-extra","PlayStation Plus Extra",6,5,1,null,""],["playstation-plus-essential","PlayStation Plus Essential",6,5,1,null,""],["nintendo-switch-online-expansion","Nintendo Switch Online Expansion",6,5,1,null,""],["ea-play","EA Play",6,5,1,null,"ea.com"],["ubisoft","Ubisoft+",6,5,1,null,"ubisoft.com"],["geforce-now","GeForce NOW",6,5,1,null,"nvidia.com"],["xbox-cloud-gaming","Xbox Cloud Gaming",6,5,1,null,""],["playstation-now","PlayStation Now",6,5,1,null,""],["stadia","Stadia",6,5,1,null,""],["luna","Luna",6,5,1,null,""],["shadow-pc","Shadow PC",6,5,1,null,""],["boosteroid","Boosteroid",6,5,1,null,""],["blacknut","Blacknut",6,5,1,null,""],["antstream-arcade","Antstream Arcade",6,5,1,null,""],["pico","Pico",6,5,1,null,""],["meta-quest","Meta Quest+",6,5,1,null,""],["viveport-infinity","Viveport Infinity",6,5,1,null,""],["humble-choice","Humble Choice",6,5,1,null,""],["fanatical","Fanatical",6,5,1,null,""],["green-man-gaming","Green Man Gaming",6,5,1,null,""],["gog","GOG",6,5,1,null,""],["steam","Steam",6,5,1,null,""],["epic-games-store","Epic Games Store",6,5,1,null,""],["battle-net","Battle.net",6,5,1,null,""],["origin","Origin",6,5,1,null,""],["uplay","Uplay",6,5,1,null,""],["rockstar-games-launcher","Rockstar Games Launcher",6,5,1,null,""],["bethesda-launcher","Bethesda Launcher",6,5,1,null,""],["2k-launcher","2K Launcher",6,5,1,null,""],["paradox-plaza","Paradox Plaza",6,5,1,null,""],["humble-bundle","Humble Bundle",6,5,1,null,""],["indiegala","IndieGala",6,5,1,null,""],["fanatical-bundle","Fanatical Bundle",6,5,1,null,""],["groupees","Groupees",6,5,1,null,""],["daily-indie-game","Daily Indie Game",6,5,1,null,""],["bundle-stars","Bundle Stars",6,5,1,null,""],["itch-io","Itch.io",6,5,1,null,""],["gamejolt","GameJolt",6,5,1,null,""],["kongregate","Kongregate",6,5,1,null,""],["armor-games","Armor Games",6,5,1,null,""],["newgrounds","Newgrounds",6,5,1,null,""],["miniclip","Miniclip",6,5,1,null,""],["poki","Poki",6,5,1,null,""],["crazygames","CrazyGames",6,5,1,null,""],["y8-games","Y8 Games",6,5,1,null,""],["silvergames","Silvergames",6,5,1,null,""],["addicting-games","Addicting Games",6,5,1,null,""],["kizi","Kizi",6,5,1,null,""],["friv","Friv",6,5,1,null,""],["cool-math-games","Cool Math Games",6,5,1,null,""],["math-playground","Math Playground",6,5,1,null,""],["abcya","ABCya",6,5,1,null,""],["funbrain","Funbrain",6,5,1,null,""],["pbs-kids-games","PBS Kids Games",6,5,1,null,""],["nick-jr-games","Nick Jr Games",6,5,1,null,""],["disney-games","Disney Games",6,5,1,null,""],["cartoon-network-games","Cartoon Network Games",6,5,1,null,""],["boomerang-games","Boomerang Games",6,5,1,null,""],["lego-games","LEGO Games",6,5,1,null,""],["minecraft-realms","Minecraft Realms",6,5,1,null,""],["roblox-premium","Roblox Premium",6,5,1,null,""],["fortnite-crew","Fortnite Crew",6,5,1,null,""],["apex-legends","Apex Legends",6,5,1,null,""],["valorant","Valorant",6,5,1,null,""],["league-of-legends","League of Legends",6,5,1,null,""],["dota-2","Dota 2",6,5,1,null,""],["counter-strike-2","Counter-Strike 2",6,5,1,null,""],["overwatch-2","Overwatch 2",6,5,1,null,""],["call-of-duty","Call of Duty",6,5,1,null,""],["fifa-ultimate-team","FIFA Ultimate Team",6,5,1,null,""],["nba-2k","NBA 2K",6,5,1,null,""],["madden-nfl","Madden NFL",6,5,1,null,""],["mlb-the-show","MLB The Show",6,5,1,null,""],["nhl","NHL",6,5,1,null,""],["ufc","UFC",6,5,1,null,""],["wwe-2k","WWE 2K",6,5,1,null,""],["gran-turismo","Gran Turismo",6,5,1,null,""],["forza-horizon","Forza Horizon",6,5,1,null,""],["halo-infinite","Halo Infinite",6,5,1,null,""],["gears-of-war","Gears of War",6,5,1,null,""],["fable","Fable",6,5,1,null,""],["avowed","Avowed",6,5,1,null,""],["starfield","Starfield",6,5,1,null,""],["elder-scrolls-online","Elder Scrolls Online",6,5,1,null,""],["fallout-76","Fallout 76",6,5,1,null,""],["world-of-warcraft","World of Warcraft",6,5,1,null,""],["final-fantasy-xiv","Final Fantasy XIV",6,5,1,null,""],["guild-wars-2","Guild Wars 2",6,5,1,null,""],["runescape","Runescape",6,5,1,null,""],["old-school-runescape","Old School Runescape",6,5,1,null,""],["eve-online","EVE Online",6,5,1,null,""],["new-york-times","New York Times",7,5,1,null,"nytimes.com"],["wall-street-journal","Wall Street Journal",7,5,1,null,"wsj.com"],["the-economist","The Economist",7,5,1,null,"economist.com"],["financial-times","Financial Times",7,5,1,null,"ft.com"],["washington-post","Washington Post",7,5,1,null,""],["the-guardian","The Guardian",7,5,1,null,""],["the-atlantic","The Atlantic",7,5,1,null,""],["new-yorker","New Yorker",7,5,1,null,""],["wired","Wired",7,5,1,null,""],["bloomberg","Bloomberg",7,5,1,null,"bloomberg.com"],["reuters","Reuters",7,5,1,null,""],["ap-news","AP News",7,5,1,null,""],["the-athletic","The Athletic",7,5,1,null,""],["espn-insider","ESPN Insider",7,5,1,null,""],["the-athletic-au","The Athletic AU",7,5,1,null,""],["sydney-morning-herald","Sydney Morning Herald",7,5,1,null,""],["the-age","The Age",7,5,1,null,""],["the-australian","The Australian",7,5,1,null,""],["australian-financial-review","Australian Financial Review",7,5,1,null,""],["herald-sun","Herald Sun",7,5,1,null,""],["daily-telegraph-au","Daily Telegraph AU",7,5,1,null,""],["courier-mail","Courier Mail",7,5,1,null,""],["adelaide-advertiser","Adelaide Advertiser",7,5,1,null,""],["west-australian","West Australian",7,5,1,null,""],["mercury","Mercury",7,5,1,null,""],["canberra-times","Canberra Times",7,5,1,null,""],["brisbane-times","Brisbane Times",7,5,1,null,""],["wa-today","WA Today",7,5,1,null,""],["crikey","Crikey",7,5,1,null,""],["the-saturday-paper","The Saturday Paper",7,5,1,null,""],["guardian-australia","Guardian Australia",7,5,1,null,""],["abc-news","ABC News",7,5,1,null,""],["sbs-news","SBS News",7,5,1,null,""],["7news","7News",7,5,1,null,""],["9news","9News",7,5,1,null,""],["10-news","10 News",7,5,1,null,""],["sky-news-australia","Sky News Australia",7,5,1,null,""],["fox-news","Fox News",7,5,1,null,""],["cnn","CNN",7,5,1,null,""],["msnbc","MSNBC",7,5,1,null,""],["bbc-news","BBC News",7,5,1,null,""],["al-jazeera","Al Jazeera",7,5,1,null,""],["france-24","France 24",7,5,1,null,""],["dw-news","DW News",7,5,1,null,""],["euronews","Euronews",7,5,1,null,""],["sky-news-uk","Sky News UK",7,5,1,null,""],["itv-news","ITV News",7,5,1,null,""],["channel-4-news","Channel 4 News",7,5,1,null,""],["the-times","The Times",7,5,1,null,""],["the-telegraph","The Telegraph",7,5,1,null,""],["the-independent","The Independent",7,5,1,null,""],["daily-mail","Daily Mail",7,5,1,null,""],["the-sun","The Sun",7,5,1,null,""],["mirror","Mirror",7,5,1,null,""],["express","Express",7,5,1,null,""],["standard","Standard",7,5,1,null,""],["metro","Metro",7,5,1,null,""],["i-news","i News",7,5,1,null,""],["huffpost","HuffPost",7,5,1,null,""],["buzzfeed-news","BuzzFeed News",7,5,1,null,""],["vox","Vox",7,5,1,null,""],["vice-news","Vice News",7,5,1,null,""],["mother-jones","Mother Jones",7,5,1,null,""],["the-intercept","The Intercept",7,5,1,null,""],["propublica","ProPublica",7,5,1,null,""],["politico","Politico",7,5,1,null,""],["axios","Axios",7,5,1,null,""],["the-hill","The Hill",7,5,1,null,""],["rolling-stone","Rolling Stone",7,5,1,null,""],["variety","Variety",7,5,1,null,""],["hollywood-reporter","Hollywood Reporter",7,5,1,null,""],["deadline","Deadline",7,5,1,null,""],["indiewire","IndieWire",7,5,1,null,""],["screen-daily","Screen Daily",7,5,1,null,""],["empire-magazine","Empire Magazine",7,5,1,null,""],["total-film","Total Film",7,5,1,null,""],["sight-and-sound","Sight and Sound",7,5,1,null,""],["film-comment","Film Comment",7,5,1,null,""],["little-white-lies","Little White Lies",7,5,1,null,""],["huck-magazine","Huck Magazine",7,5,1,null,""],["kinfolk","Kinfolk",7,5,1,null,""],["monocle","Monocle",7,5,1,null,""],["cereal-magazine","Cereal Magazine",7,5,1,null,""],["the-gentlewoman","The Gentlewoman",7,5,1,null,""],["fantastic-man","Fantastic Man",7,5,1,null,""],["032c","032c",7,5,1,null,""],["ssense","SSENSE",7,5,1,null,""],["hypebeast","Hypebeast",7,5,1,null,""],["highsnobiety","Highsnobiety",7,5,1,null,""],["complex","Complex",7,5,1,null,""],["pitchfork","Pitchfork",7,5,1,null,""],["nme","NME",7,5,1,null,""],["rolling-stone-au","Rolling Stone AU",7,5,1,null,""],["the-music-network","The Music Network",7,5,1,null,""],["tone-deaf","Tone Deaf",7,5,1,null,""],["headspace","Headspace",8,5,1,null,"headspace.com"],["calm","Calm",8,5,1,null,"calm.com"],["strava","Strava",8,5,1,null,"strava.com"],["peloton","Peloton",8,5,1,null,"onepeloton.com"],["apple-fitness","Apple Fitness+",8,5,1,null,"apple.com"],["fitbit-premium","Fitbit Premium",8,5,1,null,"fitbit.com"],["garmin-connect","Garmin Connect+",8,5,1,null,""],["whoop","Whoop",8,5,1,null,""],["oura-ring","Oura Ring",8,5,1,null,""],["myfitnesspal-premium","MyFitnessPal Premium",8,5,1,null,"myfitnesspal.com"],["cronometer-gold","Cronometer Gold",8,5,1,null,""],["lose-it-premium","Lose It Premium",8,5,1,null,""],["noom","Noom",8,5,1,null,""],["weight-watchers","Weight Watchers",8,5,1,null,""],["jenny-craig","Jenny Craig",8,5,1,null,""],["lite-n-easy","Lite n Easy",8,5,1,null,""],["hellofresh","HelloFresh",8,5,1,null,""],["marley-spoon","Marley Spoon",8,5,1,null,""],["dinnerly","Dinnerly",8,5,1,null,""],["everyplate","EveryPlate",8,5,1,null,""],["gousto","Gousto",8,5,1,null,""],["mindful-chef","Mindful Chef",8,5,1,null,""],["green-chef","Green Chef",8,5,1,null,""],["sunbasket","Sunbasket",8,5,1,null,""],["blue-apron","Blue Apron",8,5,1,null,""],["home-chef","Home Chef",8,5,1,null,""],["factor","Factor",8,5,1,null,""],["freshly","Freshly",8,5,1,null,""],["cookunity","CookUnity",8,5,1,null,""],["thistle","Thistle",8,5,1,null,""],["purple-carrot","Purple Carrot",8,5,1,null,""],["sakara-life","Sakara Life",8,5,1,null,""],["daily-harvest","Daily Harvest",8,5,1,null,""],["hungryroot","Hungryroot",8,5,1,null,""],["misfits-market","Misfits Market",8,5,1,null,""],["imperfect-foods","Imperfect Foods",8,5,1,null,""],["thrive-market","Thrive Market",8,5,1,null,""],["butcherbox","ButcherBox",8,5,1,null,""],["crowd-cow","Crowd Cow",8,5,1,null,""],["snake-river-farms","Snake River Farms",8,5,1,null,""],["omaha-steaks","Omaha Steaks",8,5,1,null,""],["goldbelly","Goldbelly",8,5,1,null,""],["harry-david","Harry & David",8,5,1,null,""],["edible-arrangements","Edible Arrangements",8,5,1,null,""],["1-800-flowers","1-800-Flowers",8,5,1,null,""],["bloom-wild","Bloom & Wild",8,5,1,null,""],["farmgirl-flowers","Farmgirl Flowers",8,5,1,null,""],["the-bouqs","The Bouqs",8,5,1,null,""],["urbanstems","UrbanStems",8,5,1,null,""],["bloomsybox","BloomsyBox",8,5,1,null,""],["global-rose","Global Rose",8,5,1,null,""],["whole-blossoms","Whole Blossoms",8,5,1,null,""],["flowerfarm","FlowerFarm",8,5,1,null,""],["fiftyflowers","FiftyFlowers",8,5,1,null,""],["bloomerent","Bloomerent",8,5,1,null,""],["ling-s-moment","Ling's Moment",8,5,1,null,""],["sola-wood-flowers","Sola Wood Flowers",8,5,1,null,""],["jamali-garden","Jamali Garden",8,5,1,null,""],["koch-co","Koch & Co",8,5,1,null,""],["mayesh","Mayesh",8,5,1,null,""],["dvflora","DVFlora",8,5,1,null,""],["pike-s-peak","Pike's Peak",8,5,1,null,""],["shinoda-design-center","Shinoda Design Center",8,5,1,null,""],["koehler-dramm","Koehler & Dramm",8,5,1,null,""],["bill-doran","Bill Doran",8,5,1,null,""],["kennicott-brothers","Kennicott Brothers",8,5,1,null,""],["milton-adler","Milton Adler",8,5,1,null,""],["royer-s-flowers","Royer's Flowers",8,5,1,null,""],["arizona-flower-market","Arizona Flower Market",8,5,1,null,""],["bay-city-flower","Bay City Flower",8,5,1,null,""],["california-flower-shippers","California Flower Shippers",8,5,1,null,""],["harding-harding","Harding & Harding",8,5,1,null,""],["koehler","Koehler",8,5,1,null,""],["canva-pro","Canva Pro",9,5,1,null,"canva.com"],["adobe-photoshop","Adobe Photoshop",9,5,1,null,""],["adobe-illustrator","Adobe Illustrator",9,5,1,null,""],["adobe-after-effects","Adobe After Effects",9,5,1,null,""],["adobe-lightroom","Adobe Lightroom",9,5,1,null,""],["adobe-indesign","Adobe InDesign",9,5,1,null,""],["adobe-xd","Adobe XD",9,5,1,null,""],["figma-professional","Figma Professional",9,5,1,null,"figma.com"],["figma-organization","Figma Organization",9,5,1,null,""],["sketch","Sketch",9,5,1,null,"sketch.com"],["invision","InVision",9,5,1,null,""],["zeplin","Zeplin",9,5,1,null,""],["abstract","Abstract",9,5,1,null,""],["framer","Framer",9,5,1,null,"framer.com"],["webflow","Webflow",9,5,1,null,"webflow.com"],["squarespace","Squarespace",9,5,1,null,"squarespace.com"],["wix-premium","Wix Premium",9,5,1,null,""],["wordpress-com-premium","WordPress.com Premium",9,5,1,null,""],["shopify","Shopify",9,5,1,null,"shopify.com"],["bigcommerce","BigCommerce",9,5,1,null,""],["woocommerce","WooCommerce",9,5,1,null,""],["magento","Magento",9,5,1,null,""],["prestashop","PrestaShop",9,5,1,null,""],["opencart","OpenCart",9,5,1,null,""],["ecwid","Ecwid",9,5,1,null,""],["sellfy","Sellfy",9,5,1,null,""],["gumroad","Gumroad",9,5,1,null,""],["podia","Podia",9,5,1,null,""],["teachable","Teachable",9,5,1,null,""],["thinkific","Thinkific",9,5,1,null,""],["kajabi","Kajabi",9,5,1,null,""],["kartra","Kartra",9,5,1,null,""],["clickfunnels","ClickFunnels",9,5,1,null,""],["leadpages","Leadpages",9,5,1,null,""],["unbounce","Unbounce",9,5,1,null,""],["instapage","Instapage",9,5,1,null,""],["convertkit","ConvertKit",9,5,1,null,""],["mailchimp","Mailchimp",9,5,1,null,""],["constant-contact","Constant Contact",9,5,1,null,""],["campaign-monitor","Campaign Monitor",9,5,1,null,""],["activecampaign","ActiveCampaign",9,5,1,null,""],["getresponse","GetResponse",9,5,1,null,""],["aweber","AWeber",9,5,1,null,""],["mailerlite","MailerLite",9,5,1,null,""],["sendinblue","Sendinblue",9,5,1,null,""],["brevo","Brevo",9,5,1,null,""],["omnisend","Omnisend",9,5,1,null,""],["klaviyo","Klaviyo",9,5,1,null,""],["drip","Drip",9,5,1,null,""],["convertflow","ConvertFlow",9,5,1,null,""],["optinmonster","OptinMonster",9,5,1,null,""],["sumo","Sumo",9,5,1,null,""],["hello-bar","Hello Bar",9,5,1,null,""],["privy","Privy",9,5,1,null,""],["justuno","Justuno",9,5,1,null,""],["optimonk","OptiMonk",9,5,1,null,""],["wheelio","Wheelio",9,5,1,null,""],["spin-a-sale","Spin-a-Sale",9,5,1,null,""],["sleeknote","Sleeknote",9,5,1,null,""],["poptin","Poptin",9,5,1,null,""],["getsitecontrol","Getsitecontrol",9,5,1,null,""],["wisepops","Wisepops",9,5,1,null,""],["exit-bee","Exit Bee",9,5,1,null,""],["bounce-exchange","Bounce Exchange",9,5,1,null,""],["yieldify","Yieldify",9,5,1,null,""],["monetate","Monetate",9,5,1,null,""],["dynamic-yield","Dynamic Yield",9,5,1,null,""],["optimizely","Optimizely",9,5,1,null,""],["vwo","VWO",9,5,1,null,""],["ab-tasty","AB Tasty",9,5,1,null,""],["google-optimize","Google Optimize",9,5,1,null,""],["hotjar","Hotjar",9,5,1,null,""],["crazy-egg","Crazy Egg",9,5,1,null,""],["lucky-orange","Lucky Orange",9,5,1,null,""],["mouseflow","Mouseflow",9,5,1,null,""],["fullstory","FullStory",9,5,1,null,""],["logrocket","LogRocket",9,5,1,null,""],["sentry","Sentry",9,5,1,null,""],["bugsnag","Bugsnag",9,5,1,null,""],["rollbar","Rollbar",9,5,1,null,""],["airbrake","Airbrake",9,5,1,null,""],["honeybadger","Honeybadger",9,5,1,null,""],["raygun","Raygun",9,5,1,null,""],["trackjs","TrackJS",9,5,1,null,""],["loggly","Loggly",9,5,1,null,""],["papertrail","Papertrail",9,5,1,null,""],["logentries","Logentries",9,5,1,null,""],["splunk","Splunk",9,5,1,null,""],["datadog","Datadog",9,5,1,null,""],["new-relic","New Relic",9,5,1,null,""],["appdynamics","AppDynamics",9,5,1,null,""],["dynatrace","Dynatrace",9,5,1,null,""],["prometheus","Prometheus",9,5,1,null,""],["algolia","Algolia",9,5,1,null,""],["elasticsearch-service","Elasticsearch Service",9,5,1,null,""],["github-copilot","GitHub Copilot",10,5,1,null,"github.com"],["github-pro","GitHub Pro",10,5,1,null,""],["gitlab-premium","GitLab Premium",10,5,1,null,"gitlab.com"],["bitbucket-premium","Bitbucket Premium",10,5,1,null,""],["jetbrains-all-products","JetBrains All Products",10,5,1,null,"jetbrains.com"],["intellij-idea","IntelliJ IDEA",10,5,1,null,""],["webstorm","WebStorm",10,5,1,null,""],["pycharm","PyCharm",10,5,1,null,""],["phpstorm","PhpStorm",10,5,1,null,""],["goland","GoLand",10,5,1,null,""],["rider","Rider",10,5,1,null,""],["clion","CLion",10,5,1,null,""],["datagrip","DataGrip",10,5,1,null,""],["rubymine","RubyMine",10,5,1,null,""],["appcode","AppCode",10,5,1,null,""],["fleet","Fleet",10,5,1,null,""],["visual-studio","Visual Studio",10,5,1,null,""],["vs-code","VS Code",10,5,1,null,""],["sublime-text","Sublime Text",10,5,1,null,""],["atom","Atom",10,5,1,null,""],["brackets","Brackets",10,5,1,null,""],["notepad","Notepad++",10,5,1,null,""],["vim","Vim",10,5,1,null,""],["emacs","Emacs",10,5,1,null,""],["neovim","Neovim",10,5,1,null,""],["helix","Helix",10,5,1,null,""],["zed","Zed",10,5,1,null,""],["cursor","Cursor",10,5,1,null,"cursor.com"],["windsurf","Windsurf",10,5,1,null,""],["codeium","Codeium",10,5,1,null,""],["tabnine","Tabnine",10,5,1,null,""],["sourcegraph-cody","Sourcegraph Cody",10,5,1,null,""],["amazon-codewhisperer","Amazon CodeWhisperer",10,5,1,null,""],["google-code-assist","Google Code Assist",10,5,1,null,""],["microsoft-copilot","Microsoft Copilot",10,5,1,null,""],["openai-codex","OpenAI Codex",10,5,1,null,""],["claude-code","Claude Code",10,5,1,null,""],["aider","Aider",10,5,1,null,""],["continue","Continue",10,5,1,null,""],["cline","Cline",10,5,1,null,""],["roo-code","Roo Code",10,5,1,null,""],["kilo-code","Kilo Code",10,5,1,null,""],["augment-code","Augment Code",10,5,1,null,""],["windsurf-editor","Windsurf Editor",10,5,1,null,""],["cursor-editor","Cursor Editor",10,5,1,null,""],["zed-editor","Zed Editor",10,5,1,null,""],["fleet-editor","Fleet Editor",10,5,1,null,""],["jetbrains-fleet","JetBrains Fleet",10,5,1,null,""],["visual-studio-code","Visual Studio Code",10,5,1,null,""],["sublime-merge","Sublime Merge",10,5,1,null,""],["gitkraken","GitKraken",10,5,1,null,""],["fork","Fork",10,5,1,null,""],["tower","Tower",10,5,1,null,""],["sourcetree","SourceTree",10,5,1,null,""],["github-desktop","GitHub Desktop",10,5,1,null,""],["gitlab-desktop","GitLab Desktop",10,5,1,null,""],["bitbucket-desktop","Bitbucket Desktop",10,5,1,null,""],["azure-devops","Azure DevOps",10,5,1,null,""],["jira-software","Jira Software",10,5,1,null,"atlassian.com"],["confluence","Confluence",10,5,1,null,"atlassian.com"],["trello","Trello",10,5,1,null,""],["linear","Linear",10,5,1,null,"linear.app"],["height","Height",10,5,1,null,""],["shortcut","Shortcut",10,5,1,null,""],["clubhouse","Clubhouse",10,5,1,null,""],["pivotal-tracker","Pivotal Tracker",10,5,1,null,""],["versionone","VersionOne",10,5,1,null,""],["rally","Rally",10,5,1,null,""],["jira-align","Jira Align",10,5,1,null,""],["targetprocess","Targetprocess",10,5,1,null,""],["planview","Planview",10,5,1,null,""],["clarity","Clarity",10,5,1,null,""],["servicenow","ServiceNow",10,5,1,null,""],["bmc-helix","BMC Helix",10,5,1,null,""],["ivanti","Ivanti",10,5,1,null,""],["freshservice","Freshservice",10,5,1,null,""],["jira-service-management","Jira Service Management",10,5,1,null,""],["azure-devops-server","Azure DevOps Server",10,5,1,null,""],["teamcity","TeamCity",10,5,1,null,""],["bamboo","Bamboo",10,5,1,null,""],["jenkins","Jenkins",10,5,1,null,""],["circleci","CircleCI",10,5,1,null,""],["travis-ci","Travis CI",10,5,1,null,""],["github-actions","GitHub Actions",10,5,1,null,""],["gitlab-ci","GitLab CI",10,5,1,null,""],["azure-pipelines","Azure Pipelines",10,5,1,null,""],["bitbucket-pipelines","Bitbucket Pipelines",10,5,1,null,""],["buildkite","Buildkite",10,5,1,null,""],["drone-ci","Drone CI",10,5,1,null,""],["concourse-ci","Concourse CI",10,5,1,null,""],["spinnaker","Spinnaker",10,5,1,null,""],["argo-cd","Argo CD",10,5,1,null,""],["flux-cd","Flux CD",10,5,1,null,""],["helm","Helm",10,5,1,null,""],["kubernetes","Kubernetes",10,5,1,null,""],["google-one","Google One",11,6,1,null,"one.google.com"],["google-drive","Google Drive",11,6,1,null,""],["dropbox-plus","Dropbox Plus",11,6,1,null,"dropbox.com"],["dropbox-professional","Dropbox Professional",11,6,1,null,""],["onedrive","OneDrive",11,6,1,null,"onedrive.live.com"],["icloud","iCloud+",11,6,1,null,"icloud.com"],["pcloud-premium","pCloud Premium",11,6,1,null,"pcloud.com"],["sync-com","Sync.com",11,6,1,null,""],["tresorit","Tresorit",11,6,1,null,""],["spideroak","SpiderOak",11,6,1,null,""],["google-workspace-drive","Google Workspace Drive",11,6,1,null,""],["egnyte","Egnyte",11,6,1,null,""],["citrix-sharefile","Citrix ShareFile",11,6,1,null,""],["sharepoint","SharePoint",11,6,1,null,""],["hellofresh-au","HelloFresh AU",12,5,1,null,"hellofresh.com.au"],["marley-spoon-au","Marley Spoon AU",12,5,1,null,""],["dinnerly-au","Dinnerly AU",12,5,1,null,""],["everyplate-au","EveryPlate AU",12,5,1,null,""],["youfoodz","Youfoodz",12,5,1,null,""],["my-muscle-chef","My Muscle Chef",12,5,1,null,""],["soulara","Soulara",12,5,1,null,""],["herbivore","Herbivore",12,5,1,null,""],["dineamic","Dineamic",12,5,1,null,""],["chefgood","Chefgood",12,5,1,null,""],["macros","Macros",12,5,1,null,""],["bulk-nutrients","Bulk Nutrients",12,5,1,null,""],["musashi","Musashi",12,5,1,null,""],["optimum-nutrition","Optimum Nutrition",12,5,1,null,""],["myprotein","Myprotein",12,5,1,null,""],["bulk-powders","Bulk Powders",12,5,1,null,""],["protein-supplies-australia","Protein Supplies Australia",12,5,1,null,""],["vpa-australia","VPA Australia",12,5,1,null,""],["true-protein","True Protein",12,5,1,null,""],["happy-way","Happy Way",12,5,1,null,""],["white-wolf-nutrition","White Wolf Nutrition",12,5,1,null,""],["macro-mike","Macro Mike",12,5,1,null,""],["pranaon","PranaOn",12,5,1,null,""],["amazon-prime","Amazon Prime",12,5,1,null,"amazon.com.au"],["ebay-plus","eBay Plus",12,5,1,null,""],["costco-membership","Costco Membership",12,5,1,null,"costco.com.au"],["sam-s-club","Sam's Club",12,5,1,null,""],["walmart","Walmart+",12,5,1,null,""],["target-circle","Target Circle",12,5,1,null,""],["kroger-boost","Kroger Boost",12,5,1,null,""],["instacart","Instacart+",12,5,1,null,""],["doordash-dashpass","DoorDash DashPass",12,5,1,null,"doordash.com"],["uber-one","Uber One",12,5,1,null,"uber.com"],["uber-eats-pass","Uber Eats Pass",12,5,1,null,""],["deliveroo-plus","Deliveroo Plus",12,5,1,null,""],["menulog","Menulog",12,5,1,null,""],["doordash-au","DoorDash AU",12,5,1,null,""],["uber-eats-au","Uber Eats AU",12,5,1,null,""],["deliveroo-au","Deliveroo AU",12,5,1,null,""],["hungry-panda","Hungry Panda",12,5,1,null,""],["easi","EASI",12,5,1,null,""],["fantuan","Fantuan",12,5,1,null,""],["grabfood","GrabFood",12,5,1,null,""],["foodpanda","Foodpanda",12,5,1,null,""],["gofood","GoFood",12,5,1,null,""],["shopeefood","ShopeeFood",12,5,1,null,""],["baemin","Baemin",12,5,1,null,""],["yogiyo","Yogiyo",12,5,1,null,""],["coupang-eats","Coupang Eats",12,5,1,null,""],["wolt","Wolt",12,5,1,null,""],["bolt-food","Bolt Food",12,5,1,null,""],["glovo","Glovo",12,5,1,null,""],["just-eat","Just Eat",12,5,1,null,""],["takeaway-com","Takeaway.com",12,5,1,null,""],["lieferando","Lieferando",12,5,1,null,""],["thuisbezorgd","Thuisbezorgd",12,5,1,null,""],["pyszne-pl","Pyszne.pl",12,5,1,null,""],["donesi","Donesi",12,5,1,null,""],["foodora","Foodora",12,5,1,null,""],["netpinc-r","NetPincér",12,5,1,null,""],["bolt","Bolt",12,5,1,null,""],["uber","Uber",12,5,1,null,""],["lyft","Lyft",12,5,1,null,""],["didi","Didi",12,5,1,null,""],["grab","Grab",12,5,1,null,""],["gojek","Gojek",12,5,1,null,""],["ola","Ola",12,5,1,null,""],["bolt-ride","Bolt Ride",12,5,1,null,""],["free-now","Free Now",12,5,1,null,""],["cabify","Cabify",12,5,1,null,""],["beat","Beat",12,5,1,null,""],["indrive","InDrive",12,5,1,null,""],["yango","Yango",12,5,1,null,""],["careem","Careem",12,5,1,null,""],["ola-cabs","Ola Cabs",12,5,1,null,""],["rapido","Rapido",12,5,1,null,""],["blusmart","BluSmart",12,5,1,null,""],["meru-cabs","Meru Cabs",12,5,1,null,""],["mega-cabs","Mega Cabs",12,5,1,null,""],["savaari","Savaari",12,5,1,null,""],["wiwigo","Wiwigo",12,5,1,null,""],["zoomcar","Zoomcar",12,5,1,null,""],["revv","Revv",12,5,1,null,""],["myles","Myles",12,5,1,null,""],["drivezy","Drivezy",12,5,1,null,""],["voler-cars","Voler Cars",12,5,1,null,""],["avis","Avis",12,5,1,null,""],["hertz","Hertz",12,5,1,null,""],["budget","Budget",12,5,1,null,""],["thrifty","Thrifty",12,5,1,null,""],["dollar","Dollar",12,5,1,null,""],["alamo","Alamo",12,5,1,null,""],["national","National",12,5,1,null,""],["sixt","Sixt",12,5,1,null,""],["europcar","Europcar",12,5,1,null,""],["aws","AWS",11,5,1,null,""],["microsoft-azure","Microsoft Azure",11,5,1,null,""],["google-cloud-platform","Google Cloud Platform",11,5,1,null,""],["cloudflare","Cloudflare",11,5,1,null,""],["digitalocean","DigitalOcean",11,5,1,null,""],["linode","Linode",11,5,1,null,""],["vultr","Vultr",11,5,1,null,""],["hetzner-cloud","Hetzner Cloud",11,5,1,null,""],["ovhcloud","OVHcloud",11,5,1,null,""],["alibaba-cloud","Alibaba Cloud",11,5,1,null,""],["oracle-cloud","Oracle Cloud",11,5,1,null,""],["ibm-cloud","IBM Cloud",11,5,1,null,""],["backblaze-b2","Backblaze B2",11,5,1,null,""],["wasabi","Wasabi",11,5,1,null,""],["cloudinary","Cloudinary",11,5,1,null,""],["imagekit","ImageKit",11,5,1,null,""],["uploadcare","Uploadcare",11,5,1,null,""],["filestack","Filestack",11,5,1,null,""],["transloadit","Transloadit",11,5,1,null,""],["bunnycdn","BunnyCDN",11,5,1,null,""],["keycdn","KeyCDN",11,5,1,null,""],["stackpath","StackPath",11,5,1,null,""],["fastly","Fastly",11,5,1,null,""],["akamai","Akamai",11,5,1,null,""],["limelight","Limelight",11,5,1,null,""],["cdn77","CDN77",11,5,1,null,""],["gcore","Gcore",11,5,1,null,""],["bunny-stream","Bunny Stream",11,5,1,null,""],["mux","Mux",11,5,1,null,""],["cloudflare-stream","Cloudflare Stream",11,5,1,null,""],["vimeo","Vimeo",11,5,1,null,""],["wistia","Wistia",11,5,1,null,""],["brightcove","Brightcove",11,5,1,null,""],["jw-player","JW Player",11,5,1,null,""],["video-js","Video.js",11,5,1,null,""],["plyr","Plyr",11,5,1,null,""],["flowplayer","Flowplayer",11,5,1,null,""],["bitmovin","Bitmovin",11,5,1,null,""],["theoplayer","THEOplayer",11,5,1,null,""],["shaka-player","Shaka Player",11,5,1,null,""],["hls-js","hls.js",11,5,1,null,""],["dash-js","Dash.js",11,5,1,null,""],["videojs","VideoJS",11,5,1,null,""],["clappr","Clappr",11,5,1,null,""],["radiant-media-player","Radiant Media Player",11,5,1,null,""],["sublimevideo","SublimeVideo",11,5,1,null,""],["vidyard","Vidyard",11,5,1,null,""],["loom","Loom",11,5,1,null,""],["screenpal","ScreenPal",11,5,1,null,""],["camtasia","Camtasia",11,5,1,null,""],["snagit","Snagit",11,5,1,null,""],["screenflow","ScreenFlow",11,5,1,null,""],["obs-studio","OBS Studio",11,5,1,null,""],["streamlabs","Streamlabs",11,5,1,null,""],["xsplit","XSplit",11,5,1,null,""],["wirecast","Wirecast",11,5,1,null,""],["vmix","vMix",11,5,1,null,""],["ecamm-live","Ecamm Live",11,5,1,null,""],["restream","Restream",11,5,1,null,""],["streamyard","StreamYard",11,5,1,null,""],["riverside-fm","Riverside.fm",11,5,1,null,""],["squadcast","SquadCast",11,5,1,null,""],["zencastr","Zencastr",11,5,1,null,""],["cleanfeed","Cleanfeed",11,5,1,null,""],["discord-stage","Discord Stage",11,5,1,null,""],["twitter-spaces","Twitter Spaces",11,5,1,null,""],["greenroom","Greenroom",11,5,1,null,""],["spotify-live","Spotify Live",11,5,1,null,""],["amazon-amp","Amazon Amp",11,5,1,null,""],["fireside","Fireside",11,5,1,null,""],["callin","Callin",11,5,1,null,""],["racket","Racket",11,5,1,null,""],["anchor","Anchor",11,5,1,null,""],["buzzsprout","Buzzsprout",11,5,1,null,""],["libsyn","Libsyn",11,5,1,null,""],["podbean","Podbean",11,5,1,null,""],["transistor","Transistor",11,5,1,null,""],["captivate","Captivate",11,5,1,null,""],["castos","Castos",11,5,1,null,""],["simplecast","Simplecast",11,5,1,null,""],["megaphone","Megaphone",11,5,1,null,""] ];
const CATALOG=[...new Map(CATALOG_RAW.map(r=>[r[0],r])).values()];
const CAT_MAP=Object.fromEntries(CATALOG.map(r=>[r[0],{id:r[0],name:r[1],category:CAT_CATS[r[2]],maxSeats:r[3],inviteMethod:['link','email','same_household'][r[4]],price:r[5],domain:r[6]}]));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const CATEGORIES=[
 {slug:"ai",label:"AI",old:[2],icon:"AI·업무"},
 {slug:"game",label:"게임",old:[6],icon:"게임"},
 {slug:"movie",label:"영화·영상",old:[0],icon:"스트리밍"},
 {slug:"learning",label:"영어·학습",old:[5],icon:"학습"},
 {slug:"music",label:"음악",old:[1],icon:"음악"},
 {slug:"work",label:"업무",old:[3],icon:"업무"},
 {slug:"security",label:"보안",old:[4],icon:"보안"},
 {slug:"news",label:"뉴스",old:[7],icon:"전체"},
 {slug:"health",label:"건강",old:[8],icon:"전체"},
 {slug:"design",label:"디자인",old:[9],icon:"전체"},
 {slug:"dev",label:"개발",old:[10],icon:"업무"},
 {slug:"cloud",label:"클라우드",old:[11],icon:"전체"},
 {slug:"life",label:"음식·생활",old:[12],icon:"전체"}
];
const catOfOld=i=>(CATEGORIES.find(c=>c.old.includes(i))||{}).label||CAT_CATS[i];
const catCount=c=>CATALOG.filter(r=>c.old.includes(r[2])).length;

// Sharesub en-AU 표시 가격 (2026-12-28 확인, 수수료 포함 자리 가격). null=Sharesub 미확인/미개방
const SHARESUB_REF={netflix:{p:9.93},"youtube-premium":{p:9.48},youtube:{p:9.48},spotify:{p:7.14},disney:{p:7.77},"google-ai-pro":{p:8.04},"google-ai":{p:8.04},"microsoft-365-family":{p:4.72},ms365:{p:4.72},"nordpass-family":{note:"Sharesub에는 NordVPN A$3.85 (NordPass 아님)"},nordpass:{note:"Sharesub에는 NordVPN A$3.85 (NordPass 아님)"},"duolingo-super":{p:4.71},duolingo:{p:4.71},"quizlet-family":{note:"Sharesub 미확인"},quizlet:{note:"Sharesub 미확인"},"nintendo-switch-online":{p:3.00},nintendo:{p:3.00},"chatgpt-plus":{note:"Sharesub 미개방 (ChatGPT·Claude 공유 아직 안 열림)"},"claude-pro":{note:"Sharesub 미개방 (ChatGPT·Claude 공유 아직 안 열림)"},"canva-pro":{note:"Sharesub Office 카테고리에 Canva 언급, AU 자리 가격 미확인"},"adobe-photoshop":{note:"Sharesub AU 자리 가격 미확인"},"xbox-game-pass-ultimate":{p:16.13},"playstation-plus-premium":{p:16.65},"apple-music":{p:11.09,note:"Sharesub Apple 표시가"},"prime-video":{p:5.70,note:"Sharesub Amazon Video 표시가"},"notion-plus":{note:"Sharesub AU 자리 가격 미확인"},"figma-professional":{note:"Sharesub AU 자리 가격 미확인"}};
const sharesubLine=id=>{const r=SHARESUB_REF[id];if(!r)return "";return r.p?`Sharesub AU 표시 ${aud(r.p)}/월 (수수료 포함, 2026-12-28 확인)${r.note?" · "+r.note:""}`:r.note;};
const MAIN_EXTRA=["chatgpt-plus","claude-pro","canva-pro","adobe-photoshop","xbox-game-pass-ultimate","playstation-plus-premium","apple-music","prime-video","notion-plus","figma-professional"];
function catalogCard(r){
 const label=catOfOld(r[2]);
 const pp=seatPriceOf(r[0])!=null?aud(seatPriceOf(r[0])):null;
 const logo=r[6]?`<span class="logoWrap"><img class="svcLogo" src="https://www.google.com/s2/favicons?domain=${esc(r[6])}&sz=128" alt="${esc(r[1])} 로고" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="logoFallback" style="display:none">${esc(r[1].charAt(0))}</span></span>`:`<span class="logoWrap"><span class="logoFallback" style="display:flex">${esc(r[1].charAt(0))}</span></span>`;
 return `<article class="card svc" data-cat="${esc(label)}" data-name="${esc(r[1].toLowerCase())}" data-instant="0"><div class="svcTop">${logo}<span class="off">최대 ${r[3]}명</span></div><h3>${esc(r[1])}</h3><div class="cat">${catIcon(label)} ${esc(label)}</div><div class="price" style="font-size:${pp?26:16}px">${pp?pp+"<span> /월 자리 가격 · 수수료 포함</span>":"주최자 등록 시 가격 확정"}</div><p class="muted" style="font-size:13px">${r[5]?"주최자가 자리 기본가를 정하고, 참여자 표시가에는 수수료(A$2.10+8%)가 포함됩니다.":"주최자가 자리 가격을 정하면 참여자 표시가(수수료 A$2.10+8% 포함)가 확정됩니다."} 약정 없음 · 이번 달만 부담.</p>${sharesubLine(r[0])?`<p class="muted" style="font-size:12px">${esc(sharesubLine(r[0]))}</p>`:""}<p><span class="off">대기 등록 (Waiting List)</span></p><a class="detailBtn" href="/service/${esc(r[0])}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">대기 등록 · 새 탭에서 자세히 보기 <span>↗</span></a></article>`;
}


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
ICONS["AI"]=ICONS["AI·업무"];ICONS["영화·영상"]=ICONS["스트리밍"];ICONS["영어·학습"]=ICONS["학습"];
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
  netflix:{max:2,total:28.99,seat:9.93}, youtube:{max:5,total:39.99,seat:9.48,sameHousehold:true},
  spotify:{max:5,total:27.99,seat:7.14,sameHousehold:true}, disney:{max:1,total:24.99,seat:7.77},
  "google-ai":{max:5,total:32.99,seat:8.04}, ms365:{max:5,total:18,seat:4.72},
  nordpass:{max:5,total:15,seat:0}, duolingo:{max:5,total:14.58,seat:4.71},
  quizlet:{max:4,total:10.5,seat:0}, nintendo:{max:7,total:4.58,seat:3.00}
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
  if(url.pathname==="/api/waitlist" && request.method==="POST"){
    const sid=String(body.serviceId||"").trim(), email=String(body.email||"").trim(), name=String(body.name||"").trim();
    if(!sid||!email.includes("@")) return json({error:"서비스와 이메일을 확인해주세요."},400);
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS waitlist (id TEXT PRIMARY KEY, service_id TEXT NOT NULL, name TEXT, email TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
    const ex=await env.DB.prepare("SELECT id FROM waitlist WHERE service_id=? AND email=?").bind(sid,email).first();
    if(!ex) await env.DB.prepare("INSERT INTO waitlist (id,service_id,name,email) VALUES (?,?,?,?)").bind(uid("wait"),sid,name,email).run();
    const c=await env.DB.prepare("SELECT COUNT(*) AS n FROM waitlist WHERE service_id=?").bind(sid).first();
    return json({ok:true,serviceId:sid,waiting:c?c.n:1,already:!!ex,message:"대기 등록 완료 · 자리가 나면 이메일로 알려드립니다 (테스트 모델 · 실제 이메일 발송 없음)"});
  }
  if(url.pathname==="/api/host-seats" && request.method==="POST"){
    let cfg=SHAREABLE[body.serviceId]; if(!cfg&&CAT_MAP[body.serviceId]){const cm=CAT_MAP[body.serviceId];cfg={max:Math.max(1,cm.maxSeats-1),total:cm.price||0,seat:seatPriceOf(body.serviceId)||0,sameHousehold:cm.inviteMethod==='same_household'};}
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
    let cfg=SHAREABLE[body.serviceId]; const cm2=CAT_MAP[body.serviceId]; if(!cfg&&cm2){cfg={max:Math.max(1,cm2.maxSeats-1),total:cm2.price||0,seat:seatPriceOf(body.serviceId)||0};}
    if(!cfg) return json({error:"공유 가능한 서비스만 참여할 수 있습니다."},400);
    if(!body.email||!String(body.email).includes("@")) return json({error:"이메일을 입력해주세요."},400);
    if(!body.terms) return json({error:"제약사항 확인이 필요합니다."},400);
    // 금액은 서버 기준 자리 가격 사용 (클라이언트 금액 신뢰 안 함)
    let amount=seatPriceOf(body.serviceId)??(cfg.seat||0); if(!amount) return json({error:"주최자 등록 시 가격 확정 후 결제할 수 있습니다."},400);
    try{ const svc=await env.DB.prepare("SELECT name FROM services WHERE id=?").bind(body.serviceId).first();
      if(svc) body._svcName=svc.name; }catch(e){}
    const participantId=await upsertUser(env,body.email,body.name,"participant");
    const orderId=uid("order");
    // 열린 자리 + 미사용 초대 링크 찾기
    const seat=await env.DB.prepare("SELECT * FROM host_seats WHERE service_id=? AND status='open' AND seats_remaining>0 ORDER BY created_at ASC").bind(body.serviceId).first();
    const hostSeatId=seat?seat.id:("demo-"+body.serviceId);
    if(seat&&seatPriceOf(body.serviceId)==null&&seat.seat_price_aud){amount=Math.round(feeIncl(seat.seat_price_aud)*100)/100;}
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


    if(url.pathname.startsWith('/category/')){
      const slug=decodeURIComponent(url.pathname.slice(10));
      const cat=CATEGORIES.find(c=>c.slug===slug);
      if(!cat) return new Response("카테고리를 찾을 수 없습니다.",{status:404,headers:{"content-type":"text/plain;charset=utf-8"}});
      const items=CATALOG.filter(r=>cat.old.includes(r[2]));
      const page=`<!doctype html><html lang="ko" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(cat.label)} — ShareMate</title>
<style>:root{--bg:#0f1117;--surface:#1a1d27;--text:#eef1f6;--muted:#9aa3b2;--line:#2a2f3d;--accent:#2fd39a;--accent-soft:#123128}
*{box-sizing:border-box}body{font-family:system-ui,sans-serif;margin:0;background:var(--bg);color:var(--text);line-height:1.55}
.topbar{background:#080a0f;text-align:center;padding:10px;font-size:13px;font-weight:600}
main{max-width:1080px;margin:auto;padding:32px 16px 56px}h1{font-size:34px;margin:8px 0}.muted{color:var(--muted)}a{color:var(--accent)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:20px;margin-top:20px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:22px;padding:24px;display:flex;flex-direction:column}
.svcTop{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px}
.svcLogo{width:52px;height:52px;border-radius:16px;object-fit:contain;background:#fff;padding:7px}
.logoFallback{width:52px;height:52px;border-radius:16px;background:var(--accent);color:#fff;font-weight:800;font-size:20px;align-items:center;justify-content:center}
.off{background:var(--accent-soft);color:var(--accent);border-radius:999px;padding:3px 10px;font-size:12px;font-weight:800}
.cat{color:var(--muted);font-size:13px;display:flex;align-items:center;gap:6px}.catIcon{display:inline-flex}.catIcon svg{width:16px;height:16px}
.price{font-size:26px;font-weight:800;margin:14px 0 4px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.price span{font-size:13px;color:var(--muted);font-weight:500}
.detailBtn{margin-top:auto;border-radius:14px;background:var(--accent-soft);color:var(--text);font-weight:700;font-size:14px;padding:13px;display:flex;justify-content:space-between;text-decoration:none}
input{width:100%;padding:13px 16px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--text);font-size:15px;margin-top:14px}
.btn{background:transparent;color:var(--text);border:1.5px solid var(--line);border-radius:999px;padding:10px 20px;font-weight:700;cursor:pointer}
.row{display:flex;gap:12px;align-items:center;margin-top:18px}</style></head><body>
<div class="topbar">런칭 전 테스트 모델 · 실제 결제·실제 계정 공유 없음</div><main>
<p><a href="/">← ShareMate 홈</a></p>
<h1>${catIcon(cat.label)} ${esc(cat.label)} <span style="color:var(--accent);font-size:22px">${items.length.toLocaleString()}개</span></h1>
<p class="muted">자리 가격은 주최자가 정한 기본가에 수수료(A$2.10+8%)를 포함해 표시합니다. 카드를 누르면 새 탭에서 상세를 볼 수 있어요.</p>
<input id="cq" placeholder="${esc(cat.label)} 안에서 검색">
<div class="grid" id="cgrid"></div>
<div class="row"><button type="button" class="btn" id="cprev">이전</button><span id="cpage" class="muted"></span><button type="button" class="btn" id="cnext">다음</button></div>
</main><script>
var ITEMS=${JSON.stringify(items)};var LABEL=${JSON.stringify(cat.label)};var ICON=${JSON.stringify(catIcon(cat.label))};
var q='',pg=1;
function aud(v){return 'A$'+Number(v).toFixed(2);}
function filtered(){return ITEMS.filter(function(r){return r[1].toLowerCase().includes(q);});}
function render(){var list=filtered();var pages=Math.max(1,Math.ceil(list.length/24));if(pg>pages)pg=pages;
document.getElementById('cgrid').innerHTML=list.slice((pg-1)*24,pg*24).map(function(r){
var SEAT={"netflix": 9.93, "youtube-premium": 9.48, "spotify": 7.14, "disney": 7.77, "google-ai-pro": 8.04, "microsoft-365-family": 4.72, "duolingo-super": 4.71, "nintendo-switch-online": 3.0, "xbox-game-pass-ultimate": 16.13, "playstation-plus-premium": 16.65, "apple-music": 11.09, "prime-video": 5.7};var pp=SEAT[r[0]]?aud(SEAT[r[0]]):null;
var logo=r[6]?'<span class="logoWrap"><img class="svcLogo" src="https://www.google.com/s2/favicons?domain='+r[6]+'&sz=128" alt="" loading="lazy"></span>':'<span class="logoFallback" style="display:flex">'+r[1].charAt(0)+'</span>';
return '<article class="card"><div class="svcTop">'+logo+'<span class="off">최대 '+r[3]+'명</span></div><h3>'+r[1]+'</h3><div class="cat">'+ICON+' '+LABEL+'</div><div class="price" style="font-size:'+(pp?26:16)+'px">'+(pp?pp+'<span> /월 자리 가격 · 수수료(A$2.10+8%) 포함 · 약정 없음</span>':'주최자 등록 시 가격 확정')+'</div><p class="muted" style="font-size:13px">'+('주최자가 자리 기본가를 정하면 참여자 표시가(수수료 포함)가 확정됩니다.')+'</p><a class="detailBtn" href="/service/'+r[0]+'" target="_blank" rel="noopener noreferrer">새 탭에서 자세히 보기 <span>↗</span></a></article>';
}).join('')||'<p class="muted">검색 결과가 없습니다.</p>';
document.getElementById('cpage').textContent=pg+' / '+pages+' 페이지 · '+list.length.toLocaleString()+'개';}
document.getElementById('cq').addEventListener('input',function(){q=this.value.trim().toLowerCase();pg=1;render();});
document.getElementById('cprev').addEventListener('click',function(){if(pg>1){pg--;render();}});
document.getElementById('cnext').addEventListener('click',function(){pg++;render();});
render();
</`+`script></body></html>`;
      return new Response(page,{headers:{"content-type":"text/html;charset=utf-8"}});
    }
    if(url.pathname.startsWith('/service/')){
      const id=decodeURIComponent(url.pathname.slice(9));
      const pl=PLANS[id], d=DETAIL[id];
      if(!pl||!d){const cm=CAT_MAP[id]; if(!cm) return new Response("서비스를 찾을 수 없습니다.",{status:404,headers:{"content-type":"text/plain;charset=utf-8"}});
      const pp=seatPriceOf(id);
      let rows2=""; for(let n=2;n<=cm.maxSeats;n++){rows2+="<tr><td>"+n+"명"+(n===cm.maxSeats?" (최대)":"")+"</td><td>"+(pp!=null?aud(pp)+"/월":"주최자 등록 시 가격 확정")+"</td></tr>";}
      const page2="<!doctype html><html lang=\"ko\" data-theme=\"dark\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>"+esc(cm.name)+" — ShareMate</title><style>body{font-family:system-ui;margin:0;background:#0f1117;color:#eef1f6}main{max-width:760px;margin:auto;padding:28px}.card{background:#1a1d27;border:1px solid #2a2f3d;border-radius:18px;padding:20px;margin:14px 0}table{width:100%;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #2a2f3d;text-align:left}.btn{display:inline-block;background:#12b981;color:#04120c;font-weight:800;padding:12px 18px;border-radius:12px;text-decoration:none}input{width:100%;padding:11px;border-radius:10px;border:1px solid #2a2f3d;background:#0f1117;color:#eef1f6;margin:6px 0 12px}.muted{color:#9aa3b2}</style></head><body><main>"
      +"<p class=\"muted\">런칭 전 테스트 모델 · 실제 결제·실제 계정 공유 없음</p><h1>"+esc(cm.name)+"</h1><p class=\"muted\">"+esc(cm.category)+" · 최대 "+cm.maxSeats+"명 공유 · 초대 방식: "+(cm.inviteMethod==="same_household"?"같은 거주지 가족 초대":cm.inviteMethod==="link"?"초대 링크":"이메일 초대")+"</p>"
      +(sharesubLine(id)?"<p class=\"muted\">"+esc(sharesubLine(id))+"</p>":"")+"<div class=\"card\"><h2>주최자 정보</h2><p><span class=\"off\">대기 등록 (Waiting List)</span> 주최자 모집 중 · 주최자 수수료 없음 · 약정 없음 ·  · 주최자가 먼저 공식 사이트에서 구매한 뒤 빈자리를 등록합니다.</p></div>"
      +"<div class=\"card\"><h2>신청자가 지불할 금액</h2><p>"+(pp?aud(pp)+"/월 (자리 가격, 수수료(A$2.10+8%) 포함 · 주최자 수수료 없음 · 약정 없음 · Sharesub AU 표시가 기준 2026-12-28 확인)":"주최자 등록 시 가격 확정 — 주최자가 자리 기본가를 정하면 참여자 표시가(수수료 포함)가 확정됩니다.")+"</p><h3>인원별 요금표</h3><table><tr><th>공유 인원</th><th>1인당</th></tr>"+rows2+"</table></div>"
      +"<div class=\"card\"><h2>혜택</h2><p>본인 계정 사용, 비밀번호 공유 없음, 해지 시 당월분만 부담.</p></div>"
      +"<div class=\"card\"><h2>제약사항</h2><p>"+(cm.inviteMethod==="same_household"?"같은 거주지 가족만 참여 가능합니다. ":"")+"공식 초대만 허용 · 비밀번호 공유 금지 · 자리 미작동 시 24시간 내 미해결 시 취소·환불.</p></div>"
      +"<div class=\"card\"><h2>참여하기 — ShareMate 안 결제</h2><label>이름</label><input id=\"nm\"><label>이메일</label><input id=\"em\" type=\"email\"><label><input type=\"checkbox\" id=\"tm\" style=\"width:auto\"> 제약사항을 확인했습니다</label><p><button class=\"btn\" id=\"pay\" type=\"button\">결제하기</button></p><div id=\"out\"></div></div>"
      +"<p><a href=\"/\" style=\"color:#2fd39a\">← 전체 카탈로그로</a></p></main><script>"
      +"document.getElementById('pay').addEventListener('click',async function(){var out=document.getElementById('out');if(!document.getElementById('em').value.includes('@')){out.textContent='이메일을 입력해주세요.';return;}if(!document.getElementById('tm').checked){out.textContent='제약사항 확인이 필요합니다.';return;}out.textContent='결제 진행 중...';var res=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({serviceId:\""+id+"\",name:document.getElementById('nm').value,email:document.getElementById('em').value,terms:true})});var data=await res.json().catch(function(){return{};});if(res.ok&&data.checkoutUrl){location.href=data.checkoutUrl;return;}out.innerHTML=res.ok?'<b>결제 완료 (테스트)</b><p>초대 링크: <a href=\"'+data.inviteLink+'\" target=\"_blank\" rel=\"noopener\">'+data.inviteLink+'</a></p>':'결제 실패: '+(data.error||res.status);});"
      +"</script></body></html>";
      return new Response(page2,{headers:{"content-type":"text/html;charset=utf-8"}});}
      let svc=null, seatRow=null;
      try{ svc=await env.DB.prepare("SELECT * FROM services WHERE id=?").bind(id).first(); }catch(e){}
      try{ seatRow=await env.DB.prepare("SELECT * FROM host_seats WHERE service_id=? AND status='open' AND seats_remaining>0 ORDER BY created_at ASC").bind(id).first(); }catch(e){}
      const name=svc?svc.name:id;
      const demo=DEMO_SEATS[id]||{host:"주최자 모집 중",remaining:0,instant:false};
      const hostName=seatRow?(seatRow.host_name||"등록된 주최자"):demo.host;
      const remaining=seatRow?seatRow.seats_remaining:demo.remaining;
      const joined=seatRow?(seatRow.seats_total-seatRow.seats_remaining):0;
      let waitN=0; try{ const wc=await env.DB.prepare("SELECT COUNT(*) AS n FROM waitlist WHERE service_id=?").bind(id).first(); waitN=wc?wc.n:0; }catch(e){}
      const people=Math.min(pl.maxPeople,joined+2);
      const pp=perPerson(id,people);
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
<h1>${esc(name)}</h1><p class="muted">${esc(pl.plan)} · 최대 ${pl.maxPeople}명 (주최자 포함)${id==="netflix"?" · 프리미엄 A$28.99/월 + 추가 멤버 A$8.99/명 (최대 2명) · 주최자 총비용 참고 A$46.97/월":""}</p>
<div class="price">${pp!=null?aud(pp):"주최자 등록 시 가격 확정"}<span style="font-size:15px;color:var(--muted)"> ${pp!=null?"/월 자리 가격 · 수수료(A$2.10+8%) 포함 · 주최자 수수료 없음 · 약정 없음":""}</span>${sharesubLine(id)?`<p class="muted" style="font-size:13px">${esc(sharesubLine(id))}</p>`:""} ${sv.rate>0?`<span class="off">최대 인원 시 혼자 대비 -${sv.rate}%</span>`:""}</div>
<div class="card"><h2>주최자 정보</h2><p><b>${esc(hostName)}</b>${seatRow?"":" <span class=off>테스트 데이터</span>"} · 남은 자리 <b>${remaining}개</b> · ${remaining>0?'<span class="off">⚡ 즉시 이용 (Immediate Access)</span> 결제 즉시 초대 링크를 받아 바로 사용':`<span class="off">대기 등록 (Waiting List)</span> 현재 대기 ${waitN}명 · 자리가 나면 이메일 알림`}</p>
<p class="muted">주최자는 공식 사이트에서 먼저 구매한 구독의 빈자리를 등록합니다. <a href="${esc(d.official)}" target="_blank" rel="noopener noreferrer">공식 사이트 열기 ↗</a></p></div>
<div class="card"><h2>신청자가 지불할 금액 · 인원별 요금</h2>${peopleTable(id)}
<p>${pp!=null?`현재 신청 시 <b>${aud(pp)}/월</b> (자리 가격, 수수료 포함).`:"주최자가 자리 기본가를 정하면 가격이 확정됩니다."} 약정 없음 · 해지 시 당월분만 부담.</p></div>
<div class="card"><h2>혜택</h2><p>${sv.pp!=null?`혼자 낼 때 ${aud(pl.solo)}/월 대비 자리 가격 ${aud(sv.pp)}/월, 월 ${aud(Math.max(0,sv.save))} · 연 ${aud(Math.max(0,sv.save*12))} 절약.`:"가격 확정 후 절약액이 표시됩니다."}</p><p>본인 계정으로 사용 · 비밀번호 공유 없음 · 공식 초대만 전달.</p></div>
<div class="card"><h2>제약사항</h2><p>· 초대 방식: ${esc(d.invite)} (${esc(d.seats)})</p><p>· 주소 조건: ${esc(d.addr)}</p>
${["youtube","spotify"].includes(id)?"<p>· 같은 거주지 조건이 있어 낯선 사람 자리 등록을 차단합니다.</p>":""}
<p>· 비밀번호 공유 금지 · 자리가 작동하지 않으면 24시간 내 미해결 시 취소·환불</p></div>
${remaining>0?"":`<div class="card"><h2>대기 등록 (Waiting List)</h2><p class="muted">지금은 남은 자리가 없습니다. 대기 등록하면 자리가 날 때 이메일로 알려드립니다. 현재 대기 ${waitN}명.</p><label>이름</label><input id="wlName" placeholder="이름"><label>이메일</label><input id="wlEmail" type="email" placeholder="you@example.com"><button type="button" class="btn" id="wlBtn">대기 등록하기</button><div id="wlResult" style="margin-top:12px"></div></div>`}
<div class="card"><h2>참여하기 · ShareMate 안에서 결제</h2>
<p class="muted">주문 요약: ${esc(name)} · 주최자 ${esc(hostName)} · ${pp!=null?aud(pp)+"/월 (수수료 A$2.10+8% 포함 · 약정 없음)":"주최자 등록 시 가격 확정"}</p>
<label>이름</label><input id="coName" placeholder="이름">
<label>이메일</label><input id="coEmail" type="email" placeholder="you@example.com">
<label><input type="checkbox" id="coTerms" style="width:auto"> 제약사항(주소 조건·초대 방식·24시간 내 미해결 시 취소·환불·비밀번호 공유 금지)을 확인했습니다</label>
<p class="muted" style="font-size:13px">테스트 결제 · 실제 카드 청구 없음 (Stripe 비밀 키 등록 시 실제 결제 페이지로 이동)</p>
<button type="button" class="btn" id="coPay" disabled>결제하기 ${pp!=null?aud(pp):""}</button>
<div id="coResult" style="margin-top:16px"></div></div>
</main><script>
var svcId=${JSON.stringify(id)};
function validate(){var ok=document.getElementById('coName').value.trim()&&document.getElementById('coEmail').value.includes('@')&&document.getElementById('coTerms').checked;document.getElementById('coPay').disabled=!ok;}
['coName','coEmail'].forEach(function(i){document.getElementById(i).addEventListener('input',validate);});
document.getElementById('coTerms').addEventListener('change',validate);
var wlBtn=document.getElementById('wlBtn');if(wlBtn)wlBtn.addEventListener('click',async function(){var out=document.getElementById('wlResult');var em=document.getElementById('wlEmail').value;if(!em.includes('@')){out.textContent='이메일을 입력해주세요.';return;}var res=await fetch('/api/waitlist',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({serviceId:svcId,name:document.getElementById('wlName').value,email:em})});var data=await res.json().catch(function(){return{};});out.textContent=res.ok?('대기 등록 완료 · 현재 대기 '+data.waiting+'명 · 자리가 나면 이메일로 알려드립니다 (테스트 모델)'):'등록 실패: '+(data.error||res.status);});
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
    let waitCounts={};
    try{ const wr=await env.DB.prepare("SELECT service_id, COUNT(*) AS n FROM waitlist GROUP BY service_id").all(); (wr.results||[]).forEach(r=>waitCounts[r.service_id]=r.n); }catch(e){}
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
      const waitN=waitCounts[s.id]||0;
      const seatBadge = remaining>0 ? `<span class="seatBadge">${instant?"⚡ 즉시 이용 (Immediate Access) · ":""}남은 자리 ${remaining}개</span>` : `<span class="seatBadge wait">대기 등록 (Waiting List)${waitN?` · 대기 ${waitN}명`:""}</span>`;
      const heart = '<button type="button" class="heart" data-action="heart" aria-label="찜하기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19.5 12.6L12 20l-7.5-7.4A5 5 0 1 1 12 6.2a5 5 0 1 1 7.5 6.4z"/></svg></button>';
      return `<article class="card svc" data-cat="${esc(s.category)}" data-name="${esc(s.name.toLowerCase())}" data-instant="${instant&&remaining>0?1:0}">
        <div class="svcTop">${logo}${heart}</div>
        <h3>${esc(s.name)}</h3>
        <div class="cat">${catIcon(s.category)} ${esc(s.category)} · 미리보기</div>
        <div class="price">${PLANS[s.id]&&savingOf(s.id).pp!=null?aud(savingOf(s.id).pp):"주최자 등록 시 가격 확정"}<span> ${PLANS[s.id]&&savingOf(s.id).pp!=null?"/월 자리 가격 · 수수료 포함":""}</span>${PLANS[s.id]&&savingOf(s.id).rate>0?`<span class="off">혼자 대비 -${savingOf(s.id).rate}%</span>`:''}</div>
        <div class="cat">${PLANS[s.id]?esc(PLANS[s.id].plan)+" · 최대 "+PLANS[s.id].maxPeople+"명":""}</div>
        <div class="hostMeta"><span class="hostName">${esc(hostName)}</span>${isDemo?'<span class="demoTag">테스트 데이터</span>':''}${seatBadge}</div><p class="muted" style="font-size:12px">자리 가격 수수료 포함 · 주최자 수수료 없음 · 약정 없음${sharesubLine(s.id)?" · "+esc(sharesubLine(s.id)):""}</p>
        <a class="detailBtn" href="/service/${esc(s.id)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">${remaining>0?`⚡ 즉시 이용 · 잔여 ${remaining}자리 · 새 탭에서 자세히 보기`:'대기 등록 · 새 탭에서 자세히 보기'} <span aria-hidden="true">↗</span></a>
        <div class="detail" hidden>
          <div class="sec"><h4>주최자 정보</h4>
            <p><b>${esc(hostName)}</b> <span class="verify">인증 주최자</span>${isDemo?' <span class="demoTag">테스트 데이터</span>':''}</p>
            <p>남은 자리 <b>${remaining}개</b> · ${instant?"결제 즉시 초대 링크 자동 전달":"초대 준비 후 전달 / 대기 신청"}</p>
            <p class="muted">주최자는 공식 사이트에서 먼저 구매한 구독의 빈자리를 등록합니다.</p></div>
          <div class="sec"><h4>신청자가 지불할 금액</h4>
            <p class="payAmt">${PLANS[s.id]&&savingOf(s.id).pp!=null?aud(savingOf(s.id).pp):"주최자 등록 시 가격 확정"}<span>${PLANS[s.id]&&savingOf(s.id).pp!=null?"/월":""}</span></p>
            <p>플랫폼 수수료(A$2.10+8%) 포함 · 주최자 수수료 없음 · 약정 없음 · 해지 시 당월분만 부담</p></div>
          <div class="sec"><h4>혜택</h4>
            <p>주최자 원래 요금 ${esc(d.orig||"-")} 대비 <b>${esc(s.discount_rate||"")}</b></p>
            <p>${saving}</p>
            <p>본인 계정으로 사용 · 비밀번호 공유 없음</p></div>
          <div class="sec"><h4>제약사항</h4>
            <p>· 초대 방식: ${esc(d.invite||"-")} (${esc(d.seats||"-")})</p>
            <p>· 주소 조건: ${esc(d.addr||"-")}</p>
            ${["youtube","spotify"].includes(s.id) ? "<p>· 같은 거주지 조건이 있어 낯선 사람 자리 등록을 차단합니다.</p>" : ""}
            <p>· 비밀번호 공유 금지, 공식 초대·라이선스 전달만 허용</p>
            <p>· 자리가 작동하지 않으면 24시간 내 미해결 시 취소·환불</p></div>
          ${d.official ? `<div class="row" style="margin-top:14px">
            <button type="button" class="btn" data-action="checkout" data-id="${esc(s.id)}" data-name="${esc(s.name)}" data-price="${PLANS[s.id]&&savingOf(s.id).pp!=null?aud(savingOf(s.id).pp):""}" data-host="${esc(hostName)}" data-remain="${remaining}">참여하기</button>
            <a class="btn official" href="${esc(d.official)}" target="_blank" rel="noopener noreferrer">${logo} 공식 사이트 열기</a>
          </div><p class="muted" style="font-size:12px">참여·결제는 ShareMate 안에서 진행됩니다 · 테스트 결제에서는 실제 카드 청구가 없습니다.</p>` : ""}
        </div></article>`;
    }).join("");


    const mainExtraCards=MAIN_EXTRA.map(id=>CATALOG.find(r=>r[0]===id)).filter(Boolean).map(catalogCard).join("");
    const categoryCards=CATEGORIES.map(c=>`<a class="card svc" href="/category/${c.slug}" style="text-decoration:none;color:var(--text)"><div class="svcTop"><span class="catIcon" style="font-size:28px">${catIcon(c.label)}</span><span class="off">${catCount(c).toLocaleString()}개</span></div><h3>${esc(c.label)}</h3><p class="muted" style="font-size:13px">${esc(c.label)} 구독 ${catCount(c).toLocaleString()}개 목록 보기</p><span class="detailBtn">목록 보기 <span>↗</span></span></a>`).join("");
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
    <p>관심 있는 서비스를 찾고 월 구독료를 비교해 보세요. 주최자가 먼저 구매한 구독의 빈자리를 나누고, 참여자는 수수료(A$2.10+8%) 포함 자리 가격으로 공식 초대를 받고, 주최자는 수수료 없이 정산받습니다.</p>
    <div class="searchBar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><input id="q" placeholder="어떤 구독을 찾으세요?" ><button type="button" aria-label="검색" data-action="scroll" data-target="services">→</button></div>
    <div class="row" style="max-width:460px;margin-top:18px">
      <button type="button" class="btn" data-action="scroll" data-target="services">자리 참여하기</button>
      <button type="button" class="btn sub" data-action="scroll" data-target="host">내 구독 나누기</button>
    </div></div>
    <div class="heroArt" aria-hidden="true"><div class="disc"></div><div class="discHole"></div><span class="floatIcon fi1">▶</span><span class="floatIcon fi2">♪</span><span class="floatIcon fi3">✦</span></div>
  </div>


  <h2 id="services">주요 플랫폼 <span class="count">추천 고정</span></h2>
  <p class="muted" style="margin-top:0">가장 많이 찾는 플랫폼부터 보여줍니다. 최대 인원까지 공유할 때 1인당 금액과 혼자 대비 절약을 표시하고, 카드를 누르면 새 탭에서 상세를 볼 수 있어요.</p>
  <label style="display:flex;gap:8px;align-items:center;margin:14px 0;font-weight:700"><input type="checkbox" id="instantOnly" style="width:auto"> ⚡ 즉시 이용만 보기 (Immediate Access)</label>
  <p class="muted" style="font-size:13px;margin-top:0">즉시 이용: 초대 링크가 미리 저장돼 결제 즉시 받아 바로 사용합니다. 자리가 없으면 대기 등록(Waiting List) 후 자리가 날 때 이메일 알림을 받습니다.</p>
  <div class="grid" id="grid">${cards || '<p class="muted">서비스 데이터를 불러오지 못했습니다.</p>'}${mainExtraCards}</div>

  <h2 id="categories">카테고리별 보기 <span class="count">${CATALOG.length.toLocaleString()}개</span></h2>
  <p class="muted" style="margin-top:0">카테고리를 누르면 그 카테고리의 전체 목록을 볼 수 있어요.</p>
  <div class="grid">${categoryCards}</div>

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
        <label>서비스 검색 (전체 카탈로그)</label><input id="wsvcSearch" list="wsvcList" placeholder="서비스 이름 입력 후 선택"><datalist id="wsvcList"></datalist><div class="svcPick" id="wsvcPick"></div>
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
        <div><label>주최자가 정하는 자리 기본가 (A$/월 · 참여자 표시가에는 A$2.10+8% 수수료 포함)</label><input id="wseatPrice" type="number" step="0.01"></div></div>
        <div class="calcBox"><div style="font-size:12px;letter-spacing:.08em" class="muted">월 금액</div>
          <div class="r"><span>신청자 1명 결제액 (수수료 포함)</span><b id="wEach"></b></div>
          <div class="r"><span>주최자가 받는 금액 (자리 기본가 × 자리 수 · 주최자 수수료 없음)</span><b id="wReceive" style="color:var(--accent)"></b></div>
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
      <li>24시간 내 미해결 시 취소·환불</li><li>주최자는 수수료 없이 매월 정산, 해지는 당월분만 부담</li>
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
    <p><b>주최자 수수료가 있나요?</b> 없습니다. Sharesub AU 방식처럼 참여자 표시가에 수수료 A$2.10+8%가 포함되고, 주최자는 자리 기본가를 그대로 받습니다.</p>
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
    <div class="r"><span>월 금액 (수수료(A$2.10+8%) 포함 · 주최자 수수료 없음 · 약정 없음)</span><b id="coAmt"></b></div>
    <div class="save">혜택: 원래 요금보다 저렴 · 본인 계정 사용 · 비밀번호 공유 없음 · 해지 시 당월분만 부담</div>
  </div>
  <label>이름</label><input id="coName" placeholder="이름">
  <label>이메일</label><input id="coEmail" type="email" placeholder="you@example.com">
  <label><input type="checkbox" id="coTerms" style="width:auto" > 제약사항 확인: 주소 조건·초대 방식·24시간 내 미해결 시 취소·환불·비밀번호 공유 금지를 확인했습니다</label>
  <p class="muted" style="font-size:13px">테스트 결제 · 실제 카드 청구 없음 (Stripe 연결 시 실제 결제 페이지로 이동합니다)</p>
  <button class="btn" id="coPay" disabled style="width:100%;background:#12b981;opacity:.45" data-action="pay">결제하기</button>
  <div id="coResult" style="margin-top:16px"></div>
</div></div>
<footer><div class="fwrap">ShareMate는 런칭 전 테스트 모델입니다. 실제 결제·실제 계정 공유는 이뤄지지 않으며, 표시 가격은 예시입니다. 각 서비스 이름은 설명 목적이며 해당 회사와 제휴 관계가 아닙니다. 비밀번호 공유, 주소 위장, 해외 저가권 우회 구매·재판매는 허용하지 않습니다.</div></footer>
<script>
const ICONS=${JSON.stringify(ICONS)};const cats=["전체","스트리밍","음악","영상·음악","AI·업무","업무","보안","학습","게임"];let curCat="전체";
var _f=document.getElementById('filters');if(_f)_f.innerHTML=cats.map(c=>'<button type="button" data-action="cat" data-c="'+c+'" class="'+(c==='전체'?'on':'')+'">'+(ICONS[c]||'')+c+'</button>').join('');
function setCat(b){curCat=b.dataset.c;document.querySelectorAll('#filters button').forEach(x=>x.classList.toggle('on',x===b));filterSvc();}
function filterSvc(){const q=(document.getElementById('q').value||'').toLowerCase();const io=document.getElementById('instantOnly');const only=io&&io.checked;
document.querySelectorAll('#grid .svc').forEach(el=>{const ok=(curCat==='전체'||!el.dataset.cat||el.dataset.cat===curCat)&&(!el.dataset.name||el.dataset.name.includes(q))&&(!only||el.dataset.instant==='1');el.style.display=ok?'':'none';});}
var _io=document.getElementById('instantOnly');if(_io)_io.addEventListener('change',filterSvc);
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
const base=t/(s+1),pay=base*1.08+2.10;
document.getElementById('hcalc').innerHTML='자리당 기본가 <b>'+money(base)+'</b> · 참여자 결제액(수수료 A$2.10+8% 포함) <b>'+money(pay)+'</b> · 내 정산(자리당) <b>'+money(base)+'</b> · 전체 자리 정산 <b>'+money(base*s)+'</b>';}
function calcSave(){const a=parseFloat(document.getElementById('calone').value)||0,s=parseFloat(document.getElementById('cseat').value)||0;
document.getElementById('csave').innerHTML='월 <b>'+money(Math.max(0,a-s))+'</b> · 연 <b>'+money(Math.max(0,(a-s)*12))+'</b> 절약';}
function applyTheme(t){document.documentElement.dataset.theme=t;localStorage.setItem('sharemate_theme_v2',t);document.getElementById('themeBtn').textContent=t==='dark'?'라이트 모드':'다크 모드';}
function toggleTheme(){applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');}
applyTheme(localStorage.getItem('sharemate_theme_v2')||'dark');
calcSave();

// ---- 주최자 등록 마법사 ----
const SHAREABLE_JS={netflix:{name:"Netflix",max:2,total:28.99,seat:9.93},youtube:{name:"YouTube Premium",max:5,total:39.99,seat:9.48,same:true},spotify:{name:"Spotify",max:5,total:27.99,seat:7.14,same:true},disney:{name:"Disney+",max:1,total:24.99,seat:7.77},"google-ai":{name:"Google AI Pro",max:5,total:32.99,seat:8.04},ms365:{name:"Microsoft 365 Family",max:5,total:18,seat:4.72},nordpass:{name:"NordPass Family",max:5,total:15,seat:0},duolingo:{name:"Duolingo Super",max:5,total:14.58,seat:4.71},quizlet:{name:"Quizlet Family",max:4,total:10.5,seat:0},nintendo:{name:"Nintendo Switch Online",max:7,total:4.58,seat:3.00}};
let wStep=1,wSvc="netflix",wSlot=2;
function wRenderSvc(){document.getElementById('wsvcPick').innerHTML=Object.entries(SHAREABLE_JS).map(function(e){var id=e[0],v=e[1];return '<button type="button" data-action="wPick" data-id="'+id+'" class="'+(id===wSvc?'on':'')+'">'+v.name+'<br><small class="muted">최대 '+v.max+'자리'+(v.same?' · 같은 거주지':'')+'</small></button>';}).join('');
const v=SHAREABLE_JS[wSvc];document.getElementById('wsvcInfo').textContent=v.name+' · 요금제 총액 A$'+v.total.toFixed(2)+'/월 · 최대 '+v.max+'자리까지 공유 가능';
document.getElementById('wsameWrap').style.display=v.same?'block':'none';
document.getElementById('wtotal').value=v.total;document.getElementById('wseatPrice').value=v.seat?((v.seat-2.10)/1.08).toFixed(2):'';
wSlot=Math.min(wSlot,v.max);document.getElementById('wslotNum').textContent=wSlot;wCalc();}
function wPick(id){wSvc=id;wRenderSvc();}
function wSlots(d){const v=SHAREABLE_JS[wSvc];wSlot=Math.max(1,Math.min(v.max,wSlot+d));document.getElementById('wslotNum').textContent=wSlot;wCalc();}
function wCalc(){const total=parseFloat(document.getElementById('wtotal').value)||0,each=parseFloat(document.getElementById('wseatPrice').value)||0;
const payEach=each*1.08+2.10,recv=each*wSlot,net=Math.max(0,total-recv);
document.getElementById('wpriceTitle').textContent='자리 가격 · '+SHAREABLE_JS[wSvc].name;
document.getElementById('wpriceSub').textContent='최대 '+SHAREABLE_JS[wSvc].max+'명 · 요금제 A$'+total.toFixed(2)+'/월';
document.getElementById('wEach').textContent=money(payEach)+' (기본가 '+money(each)+' + 수수료 A$2.10+8%)';document.getElementById('wReceive').textContent=money(recv);
document.getElementById('wNet').textContent=money(net);
document.getElementById('wSave').textContent='주최자가 정한 자리 기본가 '+money(each)+' · 참여자는 수수료 포함 '+money(payEach)+' 결제 · 주최자는 수수료 없이 기본가 전액 정산 · 연간 '+money(recv*12)+' 회수';}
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
  if(a==='catPrev'){catPage=Math.max(1,catPage-1);renderCatalog();return;}
  if(a==='catNext'){catPage=catPage+1;renderCatalog();return;}
  if(a==='feedback'){var f=prompt('의견을 남겨주세요');if(f)alert('의견 감사합니다 (테스트)');return;}
});
['coName','coEmail'].forEach(function(id){document.getElementById(id).addEventListener('input',coValidate);});
document.getElementById('coTerms').addEventListener('change',coValidate);
document.getElementById('q').addEventListener('input',filterSvc);
['wtotal','wseatPrice'].forEach(function(id){document.getElementById(id).addEventListener('input',wCalc);});
['calone','cseat'].forEach(function(id){document.getElementById(id).addEventListener('input',calcSave);});

// ---- 전체 카탈로그 ----
const CAT_CATS_JS=${JSON.stringify(CAT_CATS)};const CATALOG_JS=${JSON.stringify(CATALOG)};
// 주최자 등록 카탈로그 검색
document.getElementById('wsvcList').innerHTML=CATALOG_JS.map(function(r){return '<option value="'+r[1]+'" data-id="'+r[0]+'">';}).join('');
document.getElementById('wsvcSearch').addEventListener('change',function(){var name=this.value;var r=CATALOG_JS.find(function(x){return x[1]===name;});if(!r)return;
var coreMap={'netflix':'netflix','youtube-premium':'youtube','spotify':'spotify','disney':'disney','google-ai-pro':'google-ai','microsoft-365-family':'ms365','nordpass-family':'nordpass','duolingo-super':'duolingo','quizlet-family':'quizlet','nintendo-switch-online':'nintendo'};
if(coreMap[r[0]]){wPick(coreMap[r[0]]);return;}
SHAREABLE_JS[r[0]]={name:r[1],max:Math.max(1,r[3]-1),total:r[5]||0,seat:0,same:r[4]===2};wPick(r[0]);
if(!r[5]){document.getElementById('wsvcInfo').textContent=r[1]+' · 가격 확인 필요 — 가격 단계에서 요금제 총액을 직접 입력해주세요 · 최대 '+(r[3]-1)+'자리';}});

document.getElementById('checkoutModal').addEventListener('click',function(e){if(e.target===this)closeCheckout();});
</script></body></html>`;
    return new Response(html, { headers: { "content-type": "text/html;charset=utf-8" } });
  }
};
