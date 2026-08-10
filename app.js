const $ = (id) => document.getElementById(id);
const inputs = ["spot", "strike", "days", "iv"].map($);
const initial = { spot: 500, strike: 510, days: 30, iv: 24 };
let initialPremium = 0;

function cdf(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp(-x * x / 2);
  let p = 1 - d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x >= 0 ? p : 1 - p;
}
function pdf(x) { return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI); }
function model(S, K, days, ivPct) {
  const T = Math.max(days / 365, 1 / 365), v = ivPct / 100, r = 0.04;
  const d1 = (Math.log(S / K) + (r + v * v / 2) * T) / (v * Math.sqrt(T));
  const d2 = d1 - v * Math.sqrt(T);
  const price = S * cdf(d1) - K * Math.exp(-r * T) * cdf(d2);
  const delta = cdf(d1);
  const theta = (-(S * pdf(d1) * v) / (2 * Math.sqrt(T)) - r * K * Math.exp(-r * T) * cdf(d2)) / 365;
  const vega = S * pdf(d1) * Math.sqrt(T) / 100;
  return { price: Math.max(0, price), delta, theta, vega };
}
function money(v) { return `$${v.toFixed(2)}`; }
function setFill(el) { el.style.setProperty("--fill", `${((el.value-el.min)/(el.max-el.min))*100}%`); }

function drawChart(K, premium) {
  const svg = $("payoff-chart"), width = 720, height = 260, pad = {l:44,r:15,t:22,b:35};
  const minS = K - 70, maxS = K + 70, minP = -premium * 1.3, maxP = Math.max(40, 70-premium);
  const x = s => pad.l + (s-minS)/(maxS-minS)*(width-pad.l-pad.r);
  const y = p => pad.t + (maxP-p)/(maxP-minP)*(height-pad.t-pad.b);
  let path = "";
  for(let s=minS;s<=maxS;s+=2){const p=Math.max(0,s-K)-premium;path += `${s===minS?'M':'L'}${x(s).toFixed(1)},${y(p).toFixed(1)} `;}
  const baseY=y(0), be=K+premium;
  const grid=[-premium,0,20,40].filter(v=>v>=minP&&v<=maxP).map(v=>`<line x1="${pad.l}" y1="${y(v)}" x2="${width-pad.r}" y2="${y(v)}" stroke="#e7eae5"/><text x="${pad.l-8}" y="${y(v)+3}" text-anchor="end" fill="#929b95" font-size="9" font-family="DM Mono">${v>=0?'+':''}$${Math.round(v*100)}</text>`).join('');
  const ticks=[minS,K,maxS].map(v=>`<text x="${x(v)}" y="${height-9}" text-anchor="middle" fill="#929b95" font-size="9" font-family="DM Mono">$${v}</text>`).join('');
  svg.innerHTML=`<defs><linearGradient id="profit" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c8f36b" stop-opacity=".38"/><stop offset="1" stop-color="#c8f36b" stop-opacity="0"/></linearGradient></defs>${grid}<line x1="${pad.l}" y1="${baseY}" x2="${width-pad.r}" y2="${baseY}" stroke="#aeb6b0"/><line x1="${x(be)}" y1="${pad.t}" x2="${x(be)}" y2="${height-pad.b}" stroke="#99a29d" stroke-dasharray="4 4"/><path d="${path} L${x(maxS)},${baseY} L${x(minS)},${baseY} Z" fill="url(#profit)"/><path d="${path}" fill="none" stroke="#356953" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${ticks}<circle cx="${x(K)}" cy="${y(-premium)}" r="4" fill="#356953"/>`;
}
function update() {
  const S=+$('spot').value,K=+$('strike').value,days=+$('days').value,iv=+$('iv').value;
  const m=model(S,K,days,iv), intrinsic=Math.max(0,S-K), time=Math.max(0,m.price-intrinsic);
  $('spot-out').textContent=`$${S}`;$('strike-out').textContent=`$${K}`;$('days-out').textContent=`${days} 天`;$('iv-out').textContent=`${iv}%`;
  $('top-price').textContent=money(S); const ch=(S/500-1)*100;$('top-change').textContent=`${ch>=0?'+':''}${ch.toFixed(2)}%`;$('top-change').style.color=ch<0?'#c85646':'#568662';
  $('position-strike').textContent=K;$('option-price').textContent=money(m.price);$('position-cost').textContent=money(m.price*100);
  $('intrinsic').textContent=money(intrinsic);$('time-value').textContent=money(time);$('breakeven').textContent=money(K+m.price);
  $('delta').textContent=m.delta.toFixed(2);$('theta').textContent=`${m.theta<0?'−':''}${Math.abs(m.theta).toFixed(2)}`;$('vega').textContent=m.vega.toFixed(2);
  const diff=m.price-initialPremium;$('price-diff').textContent=Math.abs(diff)<.005?'当前模拟值':`${diff>=0?'▲':'▼'} ${money(Math.abs(diff))} 相比初始`;$('price-diff').style.color=diff<0?'#c85646':'#66862b';
  inputs.forEach(setFill); drawChart(K,m.price);
}
initialPremium=model(initial.spot,initial.strike,initial.days,initial.iv).price;
inputs.forEach(el=>el.addEventListener('input',update));
$('reset-btn').addEventListener('click',()=>{Object.entries(initial).forEach(([k,v])=>$(k).value=v);update();});
$('answers').addEventListener('click',(e)=>{const btn=e.target.closest('button');if(!btn)return;document.querySelectorAll('.answers button').forEach(b=>b.classList.remove('correct','wrong'));const correct=btn.dataset.answer==='loss';btn.classList.add(correct?'correct':'wrong');$('feedback').classList.add('show');$('feedback').innerHTML=correct?'<strong>答对了。</strong> QQQ 上涨带来的 Delta 收益，可能小于 7 天的 Theta 损耗与 IV 下跌造成的 Vega 损失。“方向看对”只是期权交易判断的一部分。':'<strong>再想一步。</strong> QQQ 虽然上涨，但时间过去了 7 天，而且 IV 大幅下降。Delta 收益不一定能覆盖 Theta 与 Vega 的损失，因此仍可能亏钱。';});
update();
