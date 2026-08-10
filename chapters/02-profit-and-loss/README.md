# 第 2 章：四种基础头寸与盈亏

本章将根目录早期 Demo 的价格与盈亏实验迁入课程结构，并改用 `shared/pricing/black-scholes.js`。互动严格区分到期 payoff、到期前理论盈亏和按 Bid/Ask 平仓的简化可成交盈亏，同时计入价差与开平仓手续费。

从仓库根目录启动 `python3 -m http.server 8080`，访问 `/chapters/02-profit-and-loss/`。
