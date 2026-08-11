import { mountChapterQuiz } from "../../shared/assessment/chapter-quiz.js?v=20260811-2";
import { formatMarketTime, mountTimezoneDisplay } from "../../shared/components/timezone.js";
const byId=id=>document.getElementById(id);
const rows=[
 {id:"A",symbol:"QQQ 260918 C 00500000",dte:29,bid:10.10,ask:10.30,last:10.22,lastAge:"1m",vol:620,oi:8400,iv:24.1,delta:.55,note:"双边报价紧、成交和OI均有支撑。",score:94},
 {id:"B",symbol:"QQQ 260918 C 00520000",dte:29,bid:2.10,ask:3.80,last:3.75,lastAge:"42m",vol:18,oi:90,iv:28.4,delta:.24,note:"看似便宜，但价差极宽且Last陈旧。",score:28},
 {id:"C",symbol:"QQQ 260925 C 00500000",dte:36,bid:11.00,ask:11.25,last:11.10,lastAge:"3m",vol:0,oi:3100,iv:24.5,delta:.56,note:"今日零成交，但有紧密双边报价和OI；不能只凭Volume淘汰。",score:86},
 {id:"D",symbol:"QQQ 260918 C 00510000",dte:29,bid:5.70,ask:6.20,last:5.95,lastAge:"2m",vol:4200,oi:35,iv:25.6,delta:.38,note:"高Volume低OI是统计组合，不直接代表看多；价差仍需评估。",score:68},
 {id:"E",symbol:"QQQ 260918 P 00500000",dte:29,bid:8.90,ask:9.10,last:9.00,lastAge:"1m",vol:710,oi:9600,iv:25.0,delta:-.45,note:"流动性不错，但这是Put；若目标是买Call，属于误选合约。",score:20}
];
mountTimezoneDisplay();
const underlyingTime=formatMarketTime("2026-08-20T19:54:30Z"),optionTime=formatMarketTime("2026-08-20T19:54:10Z");
byId("snapshot-times").innerHTML=`<b>标的：</b>QQQ $500.00 · ${underlyingTime.et} / ${underlyingTime.sgt}<br><b>期权快照：</b>${optionTime.et} / ${optionTime.sgt} · 模拟/延迟教学数据<br><small>${optionTime.dstNote}</small>`;
function render(){byId("chain-rows").innerHTML=rows.map(r=>{const mid=(r.bid+r.ask)/2,spread=(r.ask-r.bid)/mid*100;return `<tr data-id="${r.id}"><td><input type="radio" name="contract" value="${r.id}"></td><td>${r.symbol}</td><td>${r.dte}</td><td>${r.bid.toFixed(2)}</td><td>${r.ask.toFixed(2)}</td><td>${mid.toFixed(2)}</td><td>${r.last.toFixed(2)} / ${r.lastAge}</td><td>${spread.toFixed(1)}%</td><td>${r.vol}</td><td>${r.oi}</td><td>${r.iv.toFixed(1)}%</td><td>${r.delta.toFixed(2)}</td></tr>`}).join("");}
byId("chain-rows").addEventListener("change",e=>{const r=rows.find(x=>x.id===e.target.value);document.querySelectorAll("#chain-rows tr").forEach(tr=>tr.classList.toggle("selected",tr.dataset.id===r.id));byId("chain-diagnosis").className=`result ${r.id==="A"?"good":"warn"}`;byId("chain-diagnosis").innerHTML=`<strong>${r.id} · 可交易性评分 ${r.score}/100</strong><p>${r.note}</p><p>${r.id==="A"?"在同方向、相近期限候选中，A 的价差、时效和交易统计最均衡。":"评分不是价格预测；还要确认交易假设、风险预算与限价。"}</p>`;});
render();byId("chain-diagnosis").innerHTML="<strong>请选择一行</strong><p>目标：不是找最低Ask，而是找报价时效、价差、方向和退出条件较均衡的合约。</p>";await mountChapterQuiz({chapterId:"08"});
