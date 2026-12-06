# Changelog

## [2.2.1] - 2026-12-06

### 修复（9 个 GitHub Issues）

- **#35** `log10`/`ln`/`sqrt`/`pow`/`10^x` 在 `h ≥ 1e16` 时错误地作用到 `10↑↑h` 的内层数，导致塔高塌缩或爆炸。新增 `isTowerHeightEncoded` 辅助函数，`log10`/`pow` fast path/`root` 三处加塔形前置分支，塔高超精度时按表示级饱和返回值不变。
- **#36** `fact`/`gamma` 在 `x ≥ 1e16` 时返回原参数。新增 `factorialLog10`（MetaNum 域 Stirling 主项 `x·(log10 x − log10 e)`），`fact`/`gamma` 末尾兜底替换 `return this`。
- **#37** `slog(10)` 在刚好大于 10 处跳负至 -5，`tetr` 其结果得 NaN。闭式循环继续条件由 `Math.pow(b,b) >= v` 改为 `v > 1`，加负值防御回退 `hyper_log`。`slog(65536)` 期望值由 `1.8342488308601794` 改为 `1.6827297550016`（与 `hyper_log` 主分支一致，K03 数值冲突随之消解）。
- **#38** `arrow(k)(h)` 在 `k ≥ 20` 时分数 `h` 非单调（`maxCols = 20` 边界）。删除 `compactSmoothValue` 量纲混淆分支；结构化级联加阈值条件；`k > maxCols` 分数高度直接构造规范形态（施加 1 次 + 剩余写入整数 count 行）。
- **#39** `.format()` 在 21 arrows 起打印错误（大值被打印成小值、异值同串）。`formatFiniteRowChain` 1637 行 `finiteRows.length >= 2 → >= 1`；`aaDiagonalPair` anchor 折叠收紧为仅 `t ≈ 10`。
- **#40** ordinal hyperops 在分数 `y` 下回归（`aperiote(2.5)` 返回 `x` 自身）。分数层级插值 `target.eq(self)` 锚点修复 + `hyperAnchorReal` 极小值回退；保持 v2.2.0 的 rule-3 unification 语义。
- **#41** `MetaNum.i100` 对含 `[1|ω·k]` top row 的值返回 `null`/`NaN`。`_invHyperopFromOrdinal` hugeFs marker 泛化（最后一行 + `COEFF_BOUND` 条件 + `_hugeFs` 标记）；`tryStructuralInverse` 的 `_hugeFs` 标记检查；`_invExpandedLimit` nearest-y 返回策略（无精确命中返回 `best` 而非 `base`）。
- **#42** `hardy(10^k)` 与 `hardy(9·10^(k−1))` 在 `k ≥ 11` 时返回相同值，单调性破坏。`_hardyLeading` 内新增 Hardy 专用镜像计数适配器（截断前把 arrow 的 n−2 计数转换为 Hardy 的 n−1，连同基底共 n 段）；共享 `_hyperopFromOrdinalRaw` / `_cascadeRows` 零改动。
- **#43** `iteraperiate` 对所有有限 `(x,y)` 返回 `!2.000AaE0 [[0,1],[1,0,1]] L1`，丢失 `x/y` 依赖。新增 `Q._iteraperiateFinite` 有限 layer+constant-tail 求值；`inv_iteraperiate` 移除固定 `return 2`；descriptor 解除 `baseIndependent`；G3.31b/G9 旧断言同步更新。

### 需求复核记录

- **2026-12-02**：`slog(65536)` 期望值确认为 `1.6827297550016`（G8.11 断言与 README 差异说明同步更新）；R-41-2 改写为对 `_invExpandedLimit` 的可区分输入单元测试（nearest-y + 单调不减），不扩大范围修复 `add`。
- **2026-12-05**：Hardy 旧上界说明澄清（#42 / README:514-546）；iteraperiate constant-marker 假设推翻（#43 / descriptor + 逆运算 + 测试断言同步更新）。

### 验证

- 全套 `npm test`：EXIT=0，FAIL=0，ERROR=0
- G9.1.1 增量门禁：修复前各 G10 分组均失败，修复后全部通过
- 性能：无数量级退化；`aperiote(2.5)` 提升 57.5x，`i100` 提升 41.7x，`hardy(1e11)` 提升 1.20x

### 兼容性

- 公开 API 签名不变，不引入 breaking change
- 保持 v2.2.0 语义（rule-3 unification）
- README 记法约定 `n{λ}b = n{λ[b]}b` 保持
- K01 / K03 / K08 等历史遗留问题不被触发或扩大

## [2.2.0] - 2026-11-25

- Unify limit rules and fractional continuity; add iteraperiate with log/root inverses and ordinal-level root forms; fix formatting and large-base ordinal growth beyond y=100
