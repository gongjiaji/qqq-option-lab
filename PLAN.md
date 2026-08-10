# QQQ Option Lab — 互动期权学习系统实施计划

> **For Hermes:** 使用 subagent-driven-development skill 逐任务实施本计划。
> 本文档是 qqq-option-lab（https://github.com/gongjiaji/qqq-option-lab，GitHub Pages 纯前端静态站）从单页 demo 升级为完整 14 章互动期权学习系统的唯一实施依据。共识来源：2026-08-11 Hermes ↔ Codex 两轮讨论（章节评审 + 题目体系）。

**Goal:** 把现有单页 demo 升级为 14 章、以 QQQ 为统一案例、含题目验证体系的互动期权学习网站。

**Architecture:** 纯前端静态站（HTML/CSS/vanilla JS，无构建步骤或 CDN 依赖），共享引擎层（`shared/`：定价、Greeks、图表、订单/生命周期、题目引擎、掌握度引擎、存储），章节内容 + 题目数据分离（`chapters/XX/*.json`），学习进度存 localStorage。

**Tech Stack:** HTML5 + CSS3 + vanilla ES modules，Black–Scholes（教学模拟定价），localStorage（学习记录），GitHub Pages（托管）。无后端、无 npm 依赖。

**执行偏好（用户明确要求）：** 一个一个 module 做，不要一口气做完所有模块。每完成一章/一模块，用户审查后再推进下一项。

---

## 1. 课程大纲（修订版，14 章）

章节顺序已按讨论共识调整：单买 → Vertical → 卖期权/Wheel → LEAPS → 多腿。**第 10 章（Vertical Spread）提前到卖期权之前**；**PMCC 从第 11 章降为预览，正式教学移到第 13 章 diagonal 之后**。

| # | 标题 | 相对原大纲的关键改动 |
|---|---|---|
| 1 | 认识一张 QQQ 期权合约 | +合约生命周期（行权/被指派/平仓/失效四种结束方式、自动行权非无条件、乘数×100、BTO/STC 等订单动作） |
| 2 | 四种基础头寸与盈亏 | +payoff vs 未实现盈亏区分、盈亏含初始权利金、平仓获利 vs 行权获利、交易成本；现有 Demo 归入本章 |
| 3 | 内在价值、外在价值与定价直觉 | +IV 最小定义、外在价值≠时间价值（受时间/IV/利率/股息共同影响）、卖出合约 vs 提前行权比较、put-call parity 直觉 |
| 4 | Delta 与方向敞口 | +局部近似（不是固定杠杆/概率）、单张 vs 持仓 Delta、组合净 Delta、short 反转符号 |
| 5 | Theta 与持有时间风险 | +非匀速衰减、周末误区（无"周一固定扣三天"）、正 Theta 与尾部风险交换、归因视图 |
| 6 | Gamma 与非线性风险 | 从原"Gamma 与 Vega"拆分而来：只讲 Gamma、short Gamma 风险、临近到期 ATM Gamma 集中、Greeks 联动 |
| 7 | IV、Vega 与事件定价 | 先正式定义 IV，再讲 Vega（单位=IV 变化1个百分点）、实现波动率、skew、期限结构、expected move、IV Crush、QQQ 宏观事件（CPI/FOMC）；IV Rank/Percentile 降为工具卡片 |
| 8 | 看懂并安全使用 QQQ 期权链 | +报价时间戳/延迟标识、Bid/Ask/Last/Mid 差异、四种订单动作、DTE/到期日识别、交易时段（ET/SGT 双显示+夏令时）、权限概念（不写死 Level 1/2/3）、**章节末"交易前安全门"**（单笔最大亏损、一张合约实际美元风险、流动性、事件日历、到期前处理计划） |
| 9 | 买 Call/Put：从假设到合约选择 | +强制"方向-幅度-时间-IV/事件"四问为决策流程、单笔风险与仓位大小（提前到本章，不再等第14章）、退出规则四分类（价格/时间/假设失效/事件）、止损单在期权上的滑点局限 |
| 10 | Vertical Spread：有限风险与到期处理 | **提前至此**。+提前指派 vs 到期行权两类机制分开教、pin risk、盘后穿越 strike、两腿不同步产生裸仓、主动平仓规则、"最大亏损有限"的前提条件 |
| 11 | Covered Call、Cash-Secured Put 与 Wheel | **后移**。+naked short Call 风险对照（仅反例教学）、Covered Call 主要风险仍来自持股、CSP 接货条件、除息日前 deep ITM short Call 提前指派、强平风险、Wheel 失败路径；**PMCC 仅作预览** |
| 12 | LEAPS 与长期替代仓位 | +提前行权经济性（行权放弃外在价值）、股息与提前行权判断、三种比较基准（相同现金/相同 Delta/相同名义股数）、"LEAPS 不是官方策略名、长期≠低风险" |
| 13 | 波动率、多腿与期限结构策略 | 按**交易假设**组织而非策略名单（买波动/卖区间/期限结构/精确区间）；+盈亏图双向反推练习（P1）、Calendar/Diagonal 必须用日期切片展示、多腿部分成交/legging risk、调整=关闭或新增风险（不是修复亏损）、PMCC 正式教学、Butterfly 降为选修 |
| 14 | 交易系统、组合风控与验证 | 整合而非首讲：组合级 Greeks、最大潜在指派股数、现金与压力测试、全 QQQ 仓位的相关性陷阱、日志记录事前假设与失效条件、策略基准（如 Covered Call vs 直接持有）、期望值/胜率/盈亏比、场景回放与回测素养（非完整回测平台）、结业考核 |

**跨章横向模块（不独立成章，但必须有共用组件）：**
- **合约生命周期模拟器**（`shared/lifecycle/`）：开仓→平仓/行权/被指派/失效→产生股票与现金仓位。第 1 章建基础，第 8 章复习，第 10–13 章按策略深化。
- **贯穿课程的市场时间线**（跨章累积案例）：正常市场→CPI 前→CPI 公布→IV Crush→涨跌→除息→临近到期→接近 strike→被指派。同一假设在多个章节反复重估。
- **新加坡时区体验**：ET/SGT 双显示、夏令时、到期日/CPI/FOMC 用新加坡当地时间、除息日/假日/提前收盘提醒。
- **模型输出声明**：所有 Greeks/理论价格/概率显示模型假设、as-of 时间、数据来源、实时/延迟/模拟标识。

---

## 2. 题目验证体系（P1，两轮讨论共识）

核心原则：**"完成" ≠ "掌握"**。完成=看过内容+做完首次题组+查看错题解释；掌握=四类能力均达标+关键概念通过+在未见过的变式中证明正确应用。不用单次正确率代替掌握判断。

### 2.1 三层题库体系
1. **核心考核题**：人工编写的场景模板（静态题干 + 受约束参数化数字）。
2. **参数化变式题**：同模板换数字/表述（种子固定，刷新不换题，变式重试才换种子）。
3. **综合场景题**：少量完全静态的高价值综合题（精确控制教学意图）。

### 2.2 题量与配比
| 章节类型 | 题库容量 | 首次学习抽取 | 掌握检查抽取 |
|---|---:|---:|---:|
| 基础章 1–3 | 16–20 题 | 8 题 | 4 题 |
| Greeks/市场阅读 4–8 | 20–28 题 | 10 题 | 4–6 题 |
| 策略章 9–12 | 24–32 题 | 12 题 | 6 题 |
| 多腿综合 13 | 32–40 题 | 14–16 题 | 8 题 |
| 系统与结业 14 | 综合题库+大案例 | 8–12 题+案例 | 视弱项补题 |

- 四类题配比：基础章 25%×4；策略章：概念 15–20% / 计算 20–25% / 交易决策 35–40% / 误区 20–25%。新增题优先给决策和误区。
- 三档难度（能力层级，非数字大小）：L1 识别与单步应用 / L2 条件推理（两个以上概念组合）/ L3 场景决策（含干扰项、信息不足、"不交易"选项）。首次抽题 L1:L2:L3 ≈ 40:40:20；掌握检查 ≈ 20:50:30。
- 单次连续答题 ≤ 8 题；复杂章拆组（策略理解/风险图/生命周期与成交/场景决策），每组后短反馈。
- 第 1 章以建立精确语言为主（L1 50%）；第 13 章以组合推理为主（L3 40%），必须含盈亏图反推、部分成交、调整前后风险比较。

### 2.3 通过标准与章节解锁
- **完成**：看完核心内容 + 做完首次题组 + 查看所有错题解释。
- **掌握**（全部满足）：四类题均有作答记录；每类最近一次检查答对 ≥1 题；总体 ≥80%；**关键概念题（criticalConcepts）全部通过**；曾触发的关键误区在一道新变式中纠正（不能靠重做原题）。安全相关概念按"连续两次答对不同变式"判断。
- **错题流程**：原题答错→查看纠错反馈→做同概念不同参数/表述的变式→变式答对=纠错成功；变式仍错→回到对应微课锚点→再生成另一道变式。保留第一次错误记录，不要求历史错题显示为"原题正确"。
- **章节解锁**：内容全开放（不强制线性），但未掌握前置概念时显示提示（如"建议先完成第 7 章"）；高风险模拟（如 naked short Call 风险模拟）设知识门槛；结业徽章必须全部核心章节达标。
- **延迟复测（P2）**：后续章节/下次访问抽取 1–2 道旧概念题，通过后"初步掌握"升级"稳定掌握"。

### 2.4 纠错闭环 UI（最简单卡片流程）
1. 显示题干+选项 → 2. 用户选择后点"提交答案"（选择时不变色）→ 3. 锁定答案、立即显示结果 → 4. 原选项下显示针对性反馈 → 5. 短纠错卡（你混淆了什么 / 正确规则 / 为什么真实交易中重要）→ 6. "试一道变式题" → 7. 同位置替换为变式 → 8. 答对标记"本次误区已纠正"，答错给章节锚点再试。
- 不用弹窗承载主反馈。错题反馈 ≤ 4 句话（为什么看着合理→错在哪个概念→正确规则→影响什么交易判断）。
- "查看答案"按钮可留，但点击后本题标 `revealed`，不计入掌握证据。不做源码级防作弊（个人学习工具，答案暴露可接受）。
- 诚实模式（P2）："我不确定"/"直接学习解析"/"这题有歧义"。

### 2.5 误区标签体系（分层，每题错误选项 1 主 + 至多 1 次级标签）
| 顶层 | 子标签示例 |
|---|---|
| contract | multiplier、premium-quote、strike、expiration、contract-symbol |
| position | long-short、opening-closing、net-position |
| rights-obligations | buyer-right、seller-obligation、call-delivery、put-delivery |
| direction | call-bullish、put-bearish、sign-reversal、delta-sign |
| value | intrinsic、extrinsic、moneyness、breakeven |
| payoff | max-profit、max-loss、current-vs-expiry、premium-inclusion |
| time | dte、theta、nonlinear-decay、weekend |
| volatility | iv-definition、vega、iv-crush、expected-move、skew |
| greeks | delta-local、gamma、portfolio-greeks、unit |
| orders | bid-ask、mid-not-guaranteed、open-close、limit-market、partial-fill |
| liquidity | stale-last、spread、volume-vs-oi、slippage |
| exercise-assignment | early-exercise、assignment、auto-exercise、expiration、pin-risk |
| capital-margin | multiplier-exposure、cash-secured、margin-change、stock-obligation |
| strategy-structure | leg-direction、debit-credit、risk-cap、expiry-mismatch |
| risk-management | position-size、event-risk、exit-plan、correlation、tail-risk |
| probability | delta-not-probability、pop-limits、win-rate-vs-expectancy |
| data-model | timestamp、simulated-data、model-assumption、precision-illusion |

标签风险等级：`critical`（资金/指派/无限风险误判，必须变式纠错）/ `important` / `supporting`（查看解释即可）。

### 2.6 掌握状态存储（localStorage，三层，带版本号）
1. `attempts[]`：答题事件（attemptId、questionId、variantId/seed、chapterId、type、difficulty、selectedAnswer、correct、errorTags、startedAt/answeredAt、explanationViewed、isRemediation）。
2. `concepts{}`：概念状态（status: unseen/learning/needs-review/provisional-mastery/mastered/stable-mastery、attempts、correct、distinctVariantsCorrect、critical）。
3. `chapters{}`：章节状态（contentCompleted、initialQuizCompleted、masteryCheckPassed、status: not-started/in-progress/completed-not-mastered/mastered/stable-mastery、typeCoverage、criticalConceptsPassed/Total、recentMasteryAccuracy、时间戳）。

- 题目状态机：unseen→attempted→correct/incorrect→remediated。
- 提供"导出学习记录"和"清除记录"；不存姓名/券商账户/真实持仓；题库升级按版本号迁移；不因题目 ID 改名静默丢历史。
- 防刷题（P2）：同题同参连续重复只计练习，不增加掌握证据；掌握证据需不同 variantId。

### 2.7 题目 JSON 结构（`data/schemas/quiz.schema.json` 定义格式）
```json
{
  "schemaVersion": "1.0", "chapterId": "01", "questionBankVersion": "2026.1",
  "questions": [{
    "id": "ch01-rights-call-buyer", "type": "concept", "difficulty": "L1",
    "format": "single-choice", "prompt": "…",
    "concepts": ["contract.rights-obligations", "position.long-call"],
    "misconceptionsTested": ["rights-obligations.reversed"],
    "parameters": {"mode": "template", "fields": {"spot": {"values": [470,480,490]}, "strike": {"derive": "spot + 10"}}, "constraints": ["strike > spot"]},
    "choices": [{"id": "a", "text": "…", "correct": true, "feedback": "…"}, {"id": "b", "text": "…", "correct": false, "feedback": "…", "errorTags": ["rights-obligations.reversed"]}],
    "explanation": {"summary": "…", "rule": "…", "whyItMatters": "…"},
    "remediation": {"variantGroup": "ch01-rights-basic", "lessonAnchor": "rights-and-obligations", "requiredVariantCorrect": true}
  }]
}
```
- 选项必须有稳定 ID（随机打乱后按 ID 判分）；逐选项反馈（错误选项→误区标签+针对性反馈）。
- 参数化规则：参数按题目意图生成（OTM Call 必保证 strike>spot；pin risk 题到期价在 strike 附近），错误选项数字与当前参数联动，金额符合 QQQ 量级，支持固定种子。
- format 可扩展：single-choice / multiple-choice / numeric / ordering / matching / payoff-graph / option-chain-selection / scenario-decision / short-rationale。

### 2.8 第 14 章结业考核
- **大案例（60%）**：带时间戳市场背景→识别事件/IV/期限结构/流动性→写四维假设（可"不交易"）→选合约或策略→算最大风险/资金需求/股票义务→限价订单计划→三类退出计划→接受可复现随机路径→新信息下决策→复盘。评分：假设可证伪 15% / 策略匹配 15% / 合约与流动性 10% / 风险资金指派理解 20% / 订单与退出 15% / 决策一致性 10% / 复盘质量 15%。**市场盈亏不计分**。
- **综合题组（40%）**：8–12 题覆盖乘数、payoff vs 当前盈亏、Greeks 联动、IV Crush、链流动性、提前行权/指派、pin risk、部分成交、相关性、胜率与期望值、数据时间戳。至少 1 题"信息不足"、至少 1 题"不交易"为最佳答案。
- **结业通过**：大案例 ≥75%、题组 ≥80%、exercise-assignment/capital-margin/risk-management 三个安全领域 ≥80%、所有 critical 误区完成变式纠正、前 13 章核心概念达掌握。
- 多路径案例池（P2）：方向性事件 / 收益型卖方 / 多腿期限波动率，随机一个作结业。

### 2.9 出题质量原则（每道题发布前过此清单）
- 先声明考什么能力（目标概念/能力/预期错误路径/为何重要/通过证明什么）；只证明"记住一句话"的题不作为掌握证据。
- 决策题场景信息必须充分；故意缺信息时正确答案是"信息不足"并明确缺什么。
- 错误选项来自真实误区（忘乘 100、权义混淆、Last 当成交价、到期 breakeven 当当前盈亏、高 IV 当必跌、高胜率当低风险、保护腿自动解决指派）。
- 避免纯定义复述；两步作答（选行动+选最关键理由，P1 决策题）。
- 模型估计题用"在其他条件近似不变时""根据给定模型"措辞；Greeks 标单位；IV 变化写百分点。
- 不按最终盈亏判定交易好坏。

---

## 3. 目录结构（Git 规划）

```text
qqq-option-lab/
├── index.html                  # 课程首页/导航
├── README.md
├── PLAN.md                     # 本文档
├── chapters/
│   ├── 01-contract-basics/     # index.html + lesson.js + quiz.json + README.md
│   ├── 02-profit-and-loss/     # 现有 Demo 迁入本章
│   ├── 03-time-value/
│   ├── 04-delta/
│   ├── 05-theta/
│   ├── 06-gamma/
│   ├── 07-iv-and-vega/
│   ├── 08-option-chain/
│   ├── 09-long-call-and-put/
│   ├── 10-vertical-spreads/
│   ├── 11-covered-call-put-wheel/
│   ├── 12-leaps/
│   ├── 13-multi-leg-volatility/
│   └── 14-trading-system/      # + capstone/（大案例）
├── shared/
│   ├── components/             # UI 组件
│   ├── charts/                 # 盈亏图、Greeks 仪表盘
│   ├── pricing/                # Black-Scholes + Greeks
│   ├── greeks/
│   ├── portfolio/              # 组合净 Greeks
│   ├── lifecycle/              # 行权/指派/到期状态机 + 生命周期模拟器
│   ├── orders/                 # 订单动作、部分成交、net debit/credit
│   ├── assessment/             # quiz-engine.js / parameter-generator.js / mastery-engine.js / feedback-ui.js / storage.js
│   ├── data-adapters/          # 模拟/CSV 导入/未来数据源
│   └── styles/
├── data/
│   ├── schemas/                # quiz.schema.json / learner-progress.schema.json / scenario.schema.json
│   ├── taxonomy/               # concepts.json / misconceptions.json
│   ├── quiz-shared/            # scenario-templates.json / parameter-rules.json（跨章综合题）
│   ├── synthetic/              # 模拟场景（带 provenance/as-of/时区/模拟标识）
│   ├── historical-snapshots/   # 真实历史快照（带来源/许可/清洗标识）
│   └── examples/               # CSV/JSON 导入示例
└── assets/
```

数据场景三分：`synthetic`（教学生成）/ `historical-snapshot`（真实历史）/ `user-imported`（用户本地导入，浏览器解析不上传）。每场景必须带 provenance、as-of、时区、标的价格、许可说明、清洗标识，不混放。

---

## 4. 实施阶段（按用户偏好：逐 module 推进，每阶段完成即停，用户审查后继续）

### 阶段 0：基础设施（一次性，~8 任务）
- Task 0.1：建立目录骨架（chapters/14 个空目录、shared/ 子目录、data/ 子目录、.gitignore 扩展）
- Task 0.2：`data/schemas/quiz.schema.json`（题目格式）+ `learner-progress.schema.json` + `scenario.schema.json`
- Task 0.3：`data/taxonomy/concepts.json` + `misconceptions.json`（第 1 章子集先行，随章扩充）
- Task 0.4：`shared/pricing/` Black–Scholes + Greeks（从现有 app.js 提取，加单位与模型声明）
- Task 0.5：`shared/assessment/parameter-generator.js`（种子随机、约束、派生值、错误选项联动）
- Task 0.6：`shared/assessment/quiz-engine.js`（抽题、判分、变式、状态机）
- Task 0.7：`shared/assessment/mastery-engine.js`（掌握判定、criticalConcepts、延迟复测）
- Task 0.8：`shared/assessment/storage.js`（localStorage 三层 + 版本迁移 + 导出/清除）
- 验证：`node --check` 全部 JS；用 Node 跑参数生成器 1000 次无约束违反；schema 校验样例。

### 阶段 1：第 1 章样板（先做一章验证全流程风格）
- 内容页（合约字段、四种头寸、生命周期四种结束方式、术语表）
- 生命周期模拟器 v1（平仓/失效/行权/被指派分支）
- 题库：16–20 题模板（四类 × 4–5，L1:L2:L3 ≈ 50:40:10）
- 答题 UI（单卡片纠错闭环）、掌握检查、章节状态
- 验证：桌面+移动端渲染；错题→变式→纠错全链路手测；localStorage 刷新后状态保留。

### 阶段 2–13：逐章实施（每章一个交付单元）
每章任务模板（3–5 任务）：
1. 内容页（lesson.js + 互动组件，调用 shared/）
2. 该章专属互动（如第 4 章 Delta 对比器、第 8 章脏数据期权链、第 12 章两腿构建器含生命周期事件按钮）
3. 题库（按 2.2 题量与配比，标注 criticalConcepts）
4. 掌握检查 + 章节导航接入
5. 验证：章节内全部互动可用；题目 schema 校验通过；决策题两步作答；跨章提示生效。

**阶段 2 特别任务**：现有 Demo（index.html/app.js）迁入 `chapters/02-profit-and-loss/`，并按共识补 payoff/未实现盈亏视图与交易成本。

**阶段 14 特别任务**：大案例引擎（可复现随机路径、决策档案、七维评分）+ 综合题组 8–12 题 + 结业判定。

### 阶段 15：全局打磨
- 新加坡时区双显示组件（全站统一）
- 色盲友好配色/键盘操作/单位切换/移动端
- 免责声明 + 风险教学默认（模拟交易、卖方策略强制展示最大义务、到期前检查表、不按收益率排序）
- 题库构建校验脚本（schema、重复 ID、标签合法性、参数边界）

---

## 5. 验证与质量门

- 每任务完成即验证（Node 语法检查、schema 校验、手测交互），不累积欠账。
- 每章交付后：`git diff` 审查 + 桌面/移动端手测 + 题目全量 schema 校验 + 参数生成器随机性测试（固定种子可复现）。
- 前端改动后 curl 所有路由；交互问题用浏览器实测（本地 `python3 -m http.server 8080`）。
- 提交粒度：每任务一 commit；每章一 milestone commit；`.gitignore` 已覆盖 `data/*.db` 盲区（现有 `*.sqlite3` 规则不匹配 `*.db`，检查 `git ls-files data/`）。

## 6. 风险与未决问题

| 风险/问题 | 处理 |
|---|---|
| 题目数据量庞大（14 章 300+ 题模板） | 逐章产出（阶段 2–13 每章独立交付），不做完整题库一次性建设 |
| 参数化生成出现歧义/数值不一致 | 约束+固定种子+自动校验脚本兜底；高价值综合题保持静态 |
| 纯前端无法接实时行情 | 按共识用三层数据（synthetic/历史快照/本地导入），不做实时；未来可加本地数据适配器 |
| 答案暴露在源码 | 接受（个人学习工具），仅用教学层轻量约束（先作答、revealed 标记） |
| 用户在新加坡，美股时段错位 | 全站 ET/SGT 双显示 + 夏令时 + 事件日历本地化 |
| QQQ 高集中度 | 课程明示 QQQ≠美股中性代理，结论不无条件迁移 |
| 券商规则差异（指派/权限/结算） | 全站以"以你的券商规则为准"为通用原则，不写死具体规则 |
