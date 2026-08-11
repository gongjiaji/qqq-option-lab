import { priceFromDays } from "../../shared/pricing/black-scholes.js";
import { mountChapterQuiz } from "../../shared/assessment/chapter-quiz.js?v=20260811-2";

const byId = (id) => document.getElementById(id), money = (value) => `${value < 0 ? "−" : ""}$${Math.abs(value).toFixed(2)}`;
function update() {
  const spot = Number(byId("spot").value), strike = Number(byId("strike").value), days = Number(byId("days").value), ivPercent = Number(byId("iv").value), rate = Number(byId("rate").value) / 100, dividendYield = Number(byId("dividend").value) / 100, spread = Number(byId("spread").value), optionType = byId("option-type").value;
  const common = { spot, strike, days, ivPercent, rate, dividendYield }, call = priceFromDays({ ...common, optionType: "call" }).price, put = priceFromDays({ ...common, optionType: "put" }).price, intrinsic = optionType === "call" ? Math.max(0, spot - strike) : Math.max(0, strike - spot), rawMarket = optionType === "call" ? call : put, market = Math.max(intrinsic, rawMarket), extrinsic = market - intrinsic, bid = Math.max(0, market - spread / 2);
  byId("market-value").textContent = money(market); byId("intrinsic-value").textContent = money(intrinsic); byId("extrinsic-value").textContent = money(extrinsic);
  const total = Math.max(market, .01); byId("intrinsic-bar").style.width = `${intrinsic / total * 100}%`; byId("extrinsic-bar").style.width = `${extrinsic / total * 100}%`;
  const state = intrinsic > 0 ? (Math.abs(spot - strike) / spot > .08 ? "深度实值" : "实值") : Math.abs(spot - strike) / spot < .01 ? "近平值" : "虚值";
  const floorNote = rawMarket < intrinsic ? " 欧式模型原值低于内在价值，展示值已应用美式期权的内在价值下限。" : "";
  byId("moneyness").innerHTML = `<b>${optionType === "call" ? "Call" : "Put"} 当前为${state}</b>。理论价格 ${money(market)} = 内在 ${money(intrinsic)} + 外在 ${money(extrinsic)}。${floorNote}`;
  byId("sell-value").textContent = money(bid * 100); byId("exercise-value").textContent = money(intrinsic * 100);
  const retained = bid - intrinsic; byId("sell-note").textContent = `按简化 Bid $${bid.toFixed(2)}/股卖出，${retained >= 0 ? `比立即行权多保留约 $${retained.toFixed(2)}/股` : "当前宽价差使 Bid 低于内在价值，应检查报价与其他执行成本"}。`;
  byId("exercise-note").textContent = `行权只实现 $${intrinsic.toFixed(2)}/股内在价值，并产生 100 股股票交易。`;
  const timeYears = Math.max(days, 1) / 365, optionSide = call - put, cashSide = spot * Math.exp(-dividendYield * timeYears) - strike * Math.exp(-rate * timeYears), gap = optionSide - cashSide;
  byId("parity-options").textContent = money(optionSide); byId("parity-cash").textContent = money(cashSide); byId("parity-gap").textContent = `欧式模型残差 ${gap.toFixed(6)} 美元/股（数值近似误差）。真实美式报价不应机械套用为无风险成交机会。`;
}
byId("value-form").addEventListener("input", update); update();
await mountChapterQuiz({ chapterId: "03" });
