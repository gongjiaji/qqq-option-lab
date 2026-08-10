# Option Lab — 用 QQQ 学期权

一个中文互动期权学习网站原型。通过调整 QQQ 价格、行权价、剩余时间与隐含波动率，观察 Call 价格、盈亏图和 Greeks 如何变化。

## 本地运行

无需安装依赖：

```bash
python3 -m http.server 8080
```

然后访问 <http://localhost:8080>。

## 当前 Demo

- Black–Scholes Call 理论价格（教学模拟）
- QQQ 价格、行权价、到期时间与 IV 滑杆
- 动态盈亏曲线、盈亏平衡点和 Greeks
- 情景判断题与即时反馈
- 响应式桌面/移动界面

> 仅供教学演示，不构成投资建议。当前数据不是实时行情。
