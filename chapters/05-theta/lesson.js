import { MODEL_DECLARATION, priceFromDays } from "../../shared/pricing/black-scholes.js";
import { mountChapterQuiz } from "../../shared/assessment/chapter-quiz.js?v=20260811-2";
import { CONTRACT_MULTIPLIER } from "../../shared/lifecycle/lifecycle-engine.js";

const byId = (id) => document.getElementById(id), signedMoney = (value) => `${value > 0 ? "+" : value < 0 ? "−" : ""}$${Math.abs(value).toFixed(2)}`;
function model(spot, strike, days, ivPercent, optionType) { return priceFromDays({ spot, strike, days, ivPercent, rate:.04, dividendYield:.006, optionType }); }
function update() {
  const spot = Number(byId("spot").value), strike = Number(byId("strike").value), days = Number(byId("days").value), iv = Number(byId("iv").value), optionType = byId("option-type").value, sign = byId("direction").value === "long" ? 1 : -1, dS = Number(byId("spot-change").value), dIv = Number(byId("iv-change").value);
  byId("days-output").textContent = `${days} 天`;
  const current = model(spot, strike, days, iv, optionType), nextDay = model(spot, strike, Math.max(1, days - 1), iv, optionType), shocked = model(spot + dS, strike, Math.max(1, days - 1), Math.max(.1, iv + dIv), optionType);
  byId("price").textContent = `$${current.price.toFixed(2)}`; byId("theta").textContent = signedMoney(sign * current.theta); byId("one-day-decay").textContent = signedMoney(sign * (nextDay.price - current.price) * CONTRACT_MULTIPLIER);
  const parts = { delta:sign * current.delta * dS * CONTRACT_MULTIPLIER, gamma:sign * .5 * current.gamma * dS ** 2 * CONTRACT_MULTIPLIER, theta:sign * current.theta * CONTRACT_MULTIPLIER, vega:sign * current.vega * dIv * CONTRACT_MULTIPLIER }, approximate = Object.values(parts).reduce((sum, value) => sum + value, 0), actual = sign * (shocked.price - current.price) * CONTRACT_MULTIPLIER, residual = actual - approximate;
  for (const [key, value] of Object.entries(parts)) byId(`${key}-part`).textContent = signedMoney(value);
  byId("approx-total").textContent = signedMoney(approximate); byId("actual-total").textContent = signedMoney(actual); byId("residual-note").innerHTML = `<b>残差 ${signedMoney(residual)}</b>：今天的 Greeks 是局部展开；参数同时变化、Greek 自身变化及高阶项会造成近似与完整重定价不同。`;
  renderMoneyness({ spot, days, iv, optionType }); drawCurve({ spot, strike, iv, optionType, selectedDays:days });
}
function renderMoneyness({ spot, days, iv, optionType }) {
  const configs = optionType === "call" ? [["ITM",spot-25],["ATM",spot],["OTM",spot+25]] : [["ITM",spot+25],["ATM",spot],["OTM",spot-25]];
  byId("moneyness-rows").innerHTML = configs.map(([label,strike]) => { const result = model(spot,strike,days,iv,optionType); return `<tr><td>${label}</td><td>$${strike}</td><td>$${result.price.toFixed(2)}</td><td>${signedMoney(result.theta)}</td><td>${signedMoney(result.theta*CONTRACT_MULTIPLIER)}</td></tr>`; }).join("");
}
function drawCurve({ spot, strike, iv, optionType, selectedDays }) {
  const svg=byId("decay-chart"), width=760,height=300,pad={l:55,r:20,t:22,b:38}, maxDays=365, rows=[]; for(let days=1;days<=maxDays;days+=4) rows.push({days,price:model(spot,strike,days,iv,optionType).price});
  const maxPrice=Math.max(...rows.map(row=>row.price),.01), x=(days)=>pad.l+(days-1)/(maxDays-1)*(width-pad.l-pad.r), y=(price)=>pad.t+(maxPrice-price)/maxPrice*(height-pad.t-pad.b), path=rows.map((row,index)=>`${index?"L":"M"}${x(row.days).toFixed(1)},${y(row.price).toFixed(1)}`).join(" "), selected=model(spot,strike,selectedDays,iv,optionType).price;
  svg.innerHTML=`<line x1="${pad.l}" y1="${height-pad.b}" x2="${width-pad.r}" y2="${height-pad.b}" class="chart-line"/><path d="${path}" fill="none" class="chart-1" stroke-width="3"/><circle cx="${x(selectedDays)}" cy="${y(selected)}" r="5" class="chart-3t"/><text x="${pad.l}" y="${height-12}" class="chart-text" font-size="10">1D</text><text x="${width-pad.r}" y="${height-12}" text-anchor="end" class="chart-text" font-size="10">365D</text><text x="${x(selectedDays)}" y="${Math.max(15,y(selected)-10)}" text-anchor="middle" class="chart-3t" font-size="10">${selectedDays}D · $${selected.toFixed(2)}</text>`;
}
byId("model-declaration").textContent = `${MODEL_DECLARATION.model}；Delta：${MODEL_DECLARATION.units.delta}；Gamma：${MODEL_DECLARATION.units.gamma}；Theta：${MODEL_DECLARATION.units.theta}；Vega：${MODEL_DECLARATION.units.vega}；数据：${MODEL_DECLARATION.dataStatus}。`;
byId("theta-form").addEventListener("input", update); update();
await mountChapterQuiz({ chapterId:"05" });
