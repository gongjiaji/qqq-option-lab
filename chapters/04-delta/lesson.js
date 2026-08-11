import { MODEL_DECLARATION, priceFromDays } from "../../shared/pricing/black-scholes.js";
import { mountChapterQuiz } from "../../shared/assessment/chapter-quiz.js?v=20260811-2";
import { CONTRACT_MULTIPLIER } from "../../shared/lifecycle/lifecycle-engine.js";

const byId = (id) => document.getElementById(id), legs = ["a","b","c"], signed = (value, digits = 2) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toFixed(digits)}`;
function model(spot, strike, days, ivPercent, optionType) { return priceFromDays({ spot, strike, days, ivPercent, rate:.04, dividendYield:.006, optionType }); }
function update() {
  const spot = Number(byId("spot").value), optionType = byId("option-type").value, iv = Number(byId("iv").value); let net = 0;
  byId("delta-rows").innerHTML = legs.map((leg) => {
    const strike = Number(byId(`strike-${leg}`).value), days = Number(byId(`days-${leg}`).value), qty = Number(byId(`qty-${leg}`).value), current = model(spot, strike, days, iv, optionType), next = model(spot + 1, strike, days, iv, optionType), exposure = current.delta * CONTRACT_MULTIPLIER * qty, predicted = current.delta * CONTRACT_MULTIPLIER * qty, actual = (next.price - current.price) * CONTRACT_MULTIPLIER * qty, error = actual - predicted;
    net += exposure;
    return `<tr><td>${leg.toUpperCase()} · ${qty >= 0 ? "Buy" : "Sell"} ${Math.abs(qty)} 张<br><small>K ${strike} / ${days}D</small></td><td>$${current.price.toFixed(2)}</td><td>${signed(current.delta,3)}</td><td>${signed(exposure,1)} 股</td><td>${signed(predicted,2)} 美元</td><td>${signed(actual,2)} 美元</td><td>${signed(error,2)} 美元</td></tr>`;
  }).join("");
  byId("net-delta").textContent = `${signed(net,1)} 股`;
  byId("net-note").textContent = `QQQ 小幅上涨 $1 时，组合期权价值的初步方向变化约为 ${signed(net,0)} 美元；这是当前点局部估计，不含时间、IV 与成交成本变化。`;
}
byId("model-declaration").textContent = `${MODEL_DECLARATION.model}；Delta 单位：${MODEL_DECLARATION.units.delta}。数据状态：${MODEL_DECLARATION.dataStatus}。`;
byId("delta-form").addEventListener("input", update); update();
await mountChapterQuiz({ chapterId:"04" });
