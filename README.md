# Option Lab — 用 QQQ 学期权

一个纯前端、中文界面的 QQQ 互动期权学习网站。当前完成全部 14 章、组合风险整合与结业考核。

## 本地运行

无需安装依赖：

```bash
python3 -m http.server 8080
```

然后访问 <http://localhost:8080>。

## 当前范围

- `shared/pricing/`：教学用 Black–Scholes 与 Greeks（含单位和模型声明）
- `shared/assessment/`：参数、答题、掌握度与 localStorage 引擎
- `chapters/01-contract-basics/`：第 1 章完整学习闭环
- `chapters/02-profit-and-loss/`：四种头寸、三种盈亏视图、交易成本与平仓/行权比较
- `chapters/03-time-value/`：内在/外在价值、IV 最小定义、提前行权经济性与 parity 直觉
- `chapters/04-delta/`：Delta 局部近似、符号、约当股数、组合净敞口和重定价误差
- `chapters/05-theta/`：Theta 局部敏感度、非匀速衰减、风险交换和 Greeks 一日归因
- `chapters/06-gamma/`：Gamma 二阶近似、ATM 到期集中、负 Gamma 风险与冲击残差
- `chapters/07-iv-and-vega/`：IV/Vega、surface、隐含移动及事件前后 IV Crush
- `chapters/08-option-chain/`：模拟脏数据期权链、订单动作、时间戳与交易前安全门
- `chapters/09-long-call-and-put/`：交易四问、风险预算、退出规则与多维合约选择器
- `chapters/10-vertical-spreads/`：四种 Vertical、含成本盈亏边界与生命周期事件
- `chapters/11-covered-call-wheel/`：Covered Call、CSP、资本义务与 Wheel 失败路径
- `chapters/12-leaps/`：LEAPS 三基准比较、提前行权经济性与滚仓
- `chapters/13-multi-leg/`：假设驱动多腿构建、日期切片与盈亏图反推
- `chapters/14-trading-system/`：组合压力测试、交易系统、capstone 与综合题组
- `shared/components/timezone.js`：统一 ET/SGT 双时区与夏令时提示

时区组件按真实绝对时间场景接入：首页显示当前 ET/SGT，第 8 章在标的与期权链快照旁显示双时区，第 14 章在结业事件快照旁显示双时区；其他章节只使用 DTE、经过天数或未指定日期的概念事件，因此不机械添加时钟。
- `scripts/validate-quiz.mjs`：题库结构、错误标签与配比校验

题库 taxonomy 采用跨章节单文件约定：`data/taxonomy/concepts.json` 与 `misconceptions.json` 的 `chapterIds` 声明当前覆盖章节，ID 在全课程范围唯一；校验脚本会自动发现并检查所有 `chapters/*/quiz.json`。

## 当前限制

- 学习记录、章节状态和固定题组种子会保存在浏览器本地；刷新页面后，尚未完成题组的当前题号不会恢复，题组会从第 1 题重新开始。

运行本地质量门：

```bash
npm run validate
```

> 仅供教学演示，不构成投资建议。当前数据不是实时行情。
