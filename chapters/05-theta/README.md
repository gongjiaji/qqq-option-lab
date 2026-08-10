# 第 5 章：Theta 与持有时间风险

本章将 Theta 定义为当前模型点的每日历日局部敏感度，展示非匀速衰减、受控的 ITM/ATM/OTM 比较、Long/Short 符号与正 Theta 的风险交换。互动用 Delta/Gamma/Theta/Vega 对持有一天后的盈亏作近似归因，并与完整重定价比较。

Theta 单位为美元/日历日/股；Vega 单位为美元/IV 变化 1 个百分点/股。两者转为单张合约贡献时乘 100。

从仓库根目录启动 `python3 -m http.server 8080`，访问 `/chapters/05-theta/`。
