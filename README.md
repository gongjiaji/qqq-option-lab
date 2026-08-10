# Option Lab — 用 QQQ 学期权

一个纯前端、中文界面的 QQQ 互动期权学习网站。当前完成基础设施与第 1 章样板：合约字段、四种头寸、生命周期模拟、参数化题组、纠错变式和掌握检查。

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
- `scripts/validate-quiz.mjs`：题库结构、错误标签与配比校验

## 当前限制

- 学习记录、章节状态和固定题组种子会保存在浏览器本地；刷新页面后，尚未完成题组的当前题号不会恢复，题组会从第 1 题重新开始。

运行本地质量门：

```bash
npm run validate
```

> 仅供教学演示，不构成投资建议。当前数据不是实时行情。
