/** Teaching-only European Black–Scholes model with continuous dividend yield. */
export const MODEL_DECLARATION = Object.freeze({
  model: "Black–Scholes (European, continuous dividend yield)",
  units: { price: "USD per share", delta: "USD option change per USD underlying", gamma: "delta change per USD", theta: "USD per calendar day", vega: "USD per 1 IV percentage point", rho: "USD per 1 interest-rate percentage point" },
  assumptions: ["lognormal prices", "constant volatility and rates", "continuous trading", "no transaction costs", "European exercise"],
  dataStatus: "simulated"
});

export function normalPdf(x) { return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI); }
export function normalCdf(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = normalPdf(x);
  const p = 1 - d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? p : 1 - p;
}

export function blackScholes({ spot, strike, timeYears, volatility, rate = 0.04, dividendYield = 0, optionType = "call", asOf = new Date().toISOString() }) {
  for (const [name, value] of Object.entries({ spot, strike, timeYears, volatility })) {
    if (!Number.isFinite(value) || value <= 0) throw new RangeError(`${name} must be a positive number`);
  }
  if (!["call", "put"].includes(optionType)) throw new TypeError("optionType must be call or put");
  const sqrtT = Math.sqrt(timeYears);
  const d1 = (Math.log(spot / strike) + (rate - dividendYield + volatility ** 2 / 2) * timeYears) / (volatility * sqrtT);
  const d2 = d1 - volatility * sqrtT;
  const discountR = Math.exp(-rate * timeYears), discountQ = Math.exp(-dividendYield * timeYears);
  const sign = optionType === "call" ? 1 : -1;
  const price = sign * (spot * discountQ * normalCdf(sign * d1) - strike * discountR * normalCdf(sign * d2));
  const delta = sign * discountQ * normalCdf(sign * d1);
  const gamma = discountQ * normalPdf(d1) / (spot * volatility * sqrtT);
  const thetaBase = -(spot * discountQ * normalPdf(d1) * volatility) / (2 * sqrtT);
  const theta = optionType === "call"
    ? (thetaBase - rate * strike * discountR * normalCdf(d2) + dividendYield * spot * discountQ * normalCdf(d1)) / 365
    : (thetaBase + rate * strike * discountR * normalCdf(-d2) - dividendYield * spot * discountQ * normalCdf(-d1)) / 365;
  const vega = spot * discountQ * normalPdf(d1) * sqrtT / 100;
  const rho = sign * strike * timeYears * discountR * normalCdf(sign * d2) / 100;
  return { price: Math.max(0, price), delta, gamma, theta, vega, rho, d1, d2, optionType, asOf, declaration: MODEL_DECLARATION };
}

export function priceFromDays({ days, ivPercent, ...input }) {
  return blackScholes({ ...input, timeYears: Math.max(days, 1) / 365, volatility: ivPercent / 100 });
}
