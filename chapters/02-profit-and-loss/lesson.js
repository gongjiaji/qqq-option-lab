import { priceFromDays } from "../../shared/pricing/black-scholes.js";
import { mountChapterQuiz } from "../../shared/assessment/chapter-quiz.js?v=20260811-2";

const byId = (id) => document.getElementById(id);
const inputIds = ["position","spot","strike","premium","days","iv","spread","fee"];
const money = (value) => `${value < 0 ? "−" : value > 0 ? "+" : ""}$${Math.abs(value).toFixed(2)}`;
const optionValue = (spot, strike, days, iv, optionType) => priceFromDays({ spot, strike, days, ivPercent: iv, rate: .04, dividendYield: .006, optionType }).price;

function scenario(spotOverride) {
  const position = byId("position").value, [direction, optionType] = position.split("-");
  const spot = spotOverride ?? Number(byId("spot").value), strike = Number(byId("strike").value), premium = Number(byId("premium").value), days = Number(byId("days").value), iv = Number(byId("iv").value), spread = Number(byId("spread").value), fee = Number(byId("fee").value);
  const sign = direction === "long" ? 1 : -1, intrinsic = optionType === "call" ? Math.max(0, spot - strike) : Math.max(0, strike - spot);
  const mid = Math.max(intrinsic, optionValue(spot, strike, days, iv, optionType)), bid = Math.max(0, mid - spread / 2), ask = mid + spread / 2, executable = direction === "long" ? bid : ask;
  const costs = fee * 2, expiryPayoff = sign * intrinsic * 100, expiryPnl = expiryPayoff - sign * premium * 100 - costs, modelPnl = sign * (mid - premium) * 100 - costs, closePnl = sign * (executable - premium) * 100 - costs;
  return { position, direction, optionType, spot, strike, premium, days, iv, spread, fee, sign, intrinsic, mid, bid, ask, executable, costs, expiryPayoff, expiryPnl, modelPnl, closePnl };
}
function update() {
  const s = scenario();
  byId("expiry-pnl").previousElementSibling.textContent = "到期 PAYOFF → 净盈亏";
  setPnl("expiry-pnl", s.expiryPnl); setPnl("model-pnl", s.modelPnl); setPnl("close-pnl", s.closePnl);
  byId("expiry-note").textContent = `合约 payoff ${money(s.expiryPayoff)}；再计初始权利金与两次手续费，得到上方净盈亏。`;
  byId("model-note").textContent = `剩余 ${s.days} 天的理论 Mid 为 $${s.mid.toFixed(2)}/股。`;
  byId("close-note").textContent = s.direction === "long" ? `卖出平仓按 Bid $${s.bid.toFixed(2)}，已计两次手续费。` : `买入平仓按 Ask $${s.ask.toFixed(2)}，已计两次手续费。`;
  const feePerShare = s.costs / 100, breakEven = s.optionType === "call" ? s.strike + s.premium + s.sign * feePerShare : s.strike - s.premium - s.sign * feePerShare;
  byId("breakeven").textContent = `$${breakEven.toFixed(2)}`;
  const creditNet = s.premium * 100 - s.costs, debitLoss = s.premium * 100 + s.costs;
  if (s.position === "long-call") setLimits("理论上无上限", money(-debitLoss));
  if (s.position === "short-call") setLimits(money(creditNet), "理论上无上限");
  if (s.position === "long-put") setLimits(money((s.strike - s.premium) * 100 - s.costs), money(-debitLoss));
  if (s.position === "short-put") setLimits(money(creditNet), money(-((s.strike - s.premium) * 100 + s.costs)));
  const closeVerb = s.direction === "long" ? "Sell to Close" : "Buy to Close", lifecycleVerb = s.direction === "long" ? "立即行权" : "此刻被指派", lifecyclePnl = s.sign * (s.intrinsic - s.premium) * 100 - s.costs;
  byId("exit-comparison").innerHTML = `<strong>${closeVerb}：${money(s.closePnl)}；${lifecycleVerb}：${money(lifecyclePnl)}</strong><p>平仓按当前简化 ${s.direction === "long" ? "Bid" : "Ask"}，不产生股票。${lifecycleVerb}按 $${s.strike} 处理 100 股；${s.direction === "long" ? "行权" : "指派"}路径不会保留当前约 $${Math.max(0, s.executable - s.intrinsic).toFixed(2)}/股的报价外在价值。</p>`;
  drawChart(s);
}
function setPnl(id, value) { const element = byId(id); element.textContent = money(value); element.className = value >= 0 ? "positive" : "negative"; }
function setLimits(profit, loss) { byId("max-profit").textContent = profit; byId("max-loss").textContent = loss; }
function drawChart(base) {
  const svg = byId("pnl-chart"), width = 760, height = 300, pad = { l: 58, r: 20, t: 25, b: 40 }, minSpot = Math.max(1, base.strike - 100), maxSpot = base.strike + 100;
  const rows = []; for (let spot = minSpot; spot <= maxSpot; spot += 4) rows.push({ spot, ...scenario(spot) });
  const values = rows.flatMap((row) => [row.expiryPnl, row.modelPnl, row.closePnl]), minP = Math.min(...values, -100), maxP = Math.max(...values, 100), x = (spot) => pad.l + (spot - minSpot) / (maxSpot - minSpot) * (width - pad.l - pad.r), y = (pnl) => pad.t + (maxP - pnl) / (maxP - minP || 1) * (height - pad.t - pad.b);
  const path = (key) => rows.map((row, index) => `${index ? "L" : "M"}${x(row.spot).toFixed(1)},${y(row[key]).toFixed(1)}`).join(" ");
  svg.innerHTML = `<line x1="${pad.l}" y1="${y(0)}" x2="${width-pad.r}" y2="${y(0)}" class="chart-line"/><path d="${path("expiryPnl")}" fill="none" class="chart-1" stroke-width="3"/><path d="${path("modelPnl")}" fill="none" class="chart-2" stroke-width="2"/><path d="${path("closePnl")}" fill="none" class="chart-3" stroke-width="2" stroke-dasharray="6 4"/><text x="${pad.l}" y="18" class="chart-1t" font-size="11">到期</text><text x="${pad.l+55}" y="18" class="chart-2t" font-size="11">理论</text><text x="${pad.l+105}" y="18" class="chart-3t" font-size="11">可成交</text><text x="${x(minSpot)}" y="${height-12}" class="chart-text" font-size="10">$${minSpot}</text><text x="${x(base.strike)}" y="${height-12}" text-anchor="middle" class="chart-text" font-size="10">strike $${base.strike}</text><text x="${x(maxSpot)}" y="${height-12}" text-anchor="end" class="chart-text" font-size="10">$${maxSpot}</text>`;
}
byId("pnl-form").addEventListener("input", update); inputIds.forEach((id) => { if (!byId(id)) throw new Error(`Missing input ${id}`); }); update();
await mountChapterQuiz({ chapterId: "02" });
