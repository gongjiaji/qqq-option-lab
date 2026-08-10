export const CONTRACT_MULTIPLIER = 100;

export function settleContract({ position, optionType, strike, premium, contracts = 1, spotAtEnd, ending }) {
  const long = position === "long";
  const call = optionType === "call";
  const shares = contracts * CONTRACT_MULTIPLIER;
  const initialCash = (long ? -1 : 1) * premium * shares;
  if (ending === "close") return { ending, shares: 0, cash: initialCash, message: "以反向 closing order 结束合约；实际盈亏还需输入平仓价格。" };
  if (ending === "expire") return { ending, shares: 0, cash: initialCash, message: "合约失效，不产生股票交割；买方损失权利金，卖方保留权利金。" };
  if (!Number.isFinite(spotAtEnd)) throw new RangeError("exercise/assignment needs spotAtEnd");
  const stockDirection = call ? 1 : -1;
  const resultingShares = (long ? stockDirection : -stockDirection) * shares;
  const exerciseCash = -resultingShares * strike;
  return {
    ending: long ? "exercise" : "assignment",
    shares: resultingShares,
    cash: initialCash + exerciseCash,
    intrinsicPerShare: Math.max(0, call ? spotAtEnd - strike : strike - spotAtEnd),
    message: long ? "买方选择行权，按行权价产生股票与现金变动。" : "卖方收到指派后必须按行权价履约。"
  };
}

export function allowedEndings(position) {
  return position === "long" ? ["close", "exercise", "expire"] : ["close", "assignment", "expire"];
}
