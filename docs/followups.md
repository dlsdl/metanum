# 后续 issue 清单（已并入当前已知问题登记册）

> 2026-11-24 按维护者要求**移除已修复条目**：上游 #19–#24（含 not planned 的 #22/#24）、
> #26、#28 及 FU-01..FU-06 中已关闭项不再在此登记；`toBeaf` 次单位/负号（FU-03）
> 经实测已修复（`{10,320}⁻¹` / `-{5}`，不可表示抛 `MetaNumUnrepresentableError`）。
> 历史判定见 git 记录。

## 当前未决项

全部未决、暂缓与限制类问题统一登记在
[`defects.md`](defects.md)（当前已知问题登记册，K01–K12）：

| 登记册条目 | 原 FU / 来源 | 优先级 |
|---|---|---|
| K01 `expande(4,2.5)=10` 表示级非单调 | hyper_inv 验收发现 | P2 |
| K02 分数底数 `ω^2` 族正向爆栈 | hyper_inv 验收发现 | P2 |
| K03 `slog` 近似 vs 主分支实数逆（记录的冲突） | hyper_inv 冲突门禁 | P3 |
| K04 基数 1 高层正向不折叠 | hyper_inv 验收发现 | P3 |
| K05 `epsilonate` y∈(1,2) marker 编码 y+1 | hyper_inv 验收发现 | P3 |
| K06 对角小参数往返容差级 | FU-02 残余 | P3 |
| K07 token 深度 >64 退回进位近似 | #28 既定行为 | P4 |
| K08 求逆表示级限制（非缺陷） | hyper_inv 已知限制 | P4 |
| K09 测试覆盖缺口（SKIP 登记） | hyper_inv 12.4 | P4 |
| K10 `ω^ω` 层 x≥3 精确化不可行 | FU-04（not planned） | 不建议 |
| K11 F01 分隔符记法 | FU-06（feature 暂缓） | 暂缓 |
| K12 流程待办（提 PR、testing/serialization 文档） | 待办.md 残余 | P4 |

---

## v2.2.0 缺陷修复摘要（Issue #35 ~ #41）

> 项目根目录当前无 `CHANGELOG.md`，本次不新建该文件；变更摘要集中记录在本小节，详细技术变更以各里程碑 git 提交信息为准。

| Issue | 缺陷现象 | 修复策略 | 关联需求 / 判据 |
|---|---|---|---|
| #35 | `log10`/`ln`/`sqrt`/`pow`/`10^x` 在 `h ≥ 1e16` 时作用到 `10↑↑h` 的内层数，塔高塌缩或爆炸 | 新增 `isTowerHeightEncoded` 辅助函数，`log10`/`pow` fast path/`root` 三处加塔形前置分支，塔高超精度时按表示级饱和返回值不变 | R-35-1 ~ R-35-5 / A-35-a ~ A-35-e |
| #36 | `fact`/`gamma` 在 `x ≥ 1e16` 时返回原参数 | 新增 `factorialLog10`（MetaNum 域 Stirling 主项 `x·(log10 x − log10 e)`），`fact`/`gamma` 末尾兜底替换 `return this` | R-36-1 ~ R-36-5 / A-36-a ~ A-36-e |
| #37 | `slog(10)` 在刚好大于 10 处跳负至 -5，`tetr` 其结果得 NaN | 闭式循环继续条件由 `Math.pow(b,b) >= v` 改为 `v > 1`，加负值防御回退 `hyper_log` | R-37-1 ~ R-37-5 / A-37-a ~ A-37-e |
| #38 | `arrow(k)(h)` 在 `k ≥ 20` 时分数 `h` 非单调（`maxCols = 20` 边界） | 删除 `compactSmoothValue` 量纲混淆分支；结构化级联加阈值条件；`k > maxCols` 分数高度直接构造规范形态（施加 1 次 + 剩余写入整数 count 行） | R-38-1 ~ R-38-4 / A-38-a ~ A-38-d |
| #39 | `.format()` 在 21 arrows 起打印错误（大值被打印成小值、异值同串） | `formatFiniteRowChain` 1637 行 `finiteRows.length >= 2 → >= 1`；`aaDiagonalPair` anchor 折叠收紧为仅 `t ≈ 10` | R-39-1 ~ R-39-4 / A-39-a ~ A-39-d |
| #40 | ordinal hyperops 在分数 `y` 下回归（`aperiote(2.5)` 返回 `x` 自身） | 分数层级插值 `target.eq(self)` 锚点修复 + `hyperAnchorReal` 极小值回退；保持 v2.2.0 的 rule-3 unification 语义 | R-40-1 ~ R-40-4 / A-40-a ~ A-40-d |
| #41 | `MetaNum.i100` 对含 `[1|ω·k]` top row 的值返回 `null`/`NaN` | `_invHyperopFromOrdinal` hugeFs marker 泛化（最后一行 + `COEFF_BOUND` 条件 + `_hugeFs` 标记）；`tryStructuralInverse` 的 `_hugeFs` 标记检查；`_invExpandedLimit` nearest-y 返回策略 | R-41-1 ~ R-41-2 / A-41-a ~ A-41-b |
| #42 | `hardy(10^k)` 与 `hardy(9·10^(k−1))` 在 `k ≥ 11` 时返回相同值，单调性破坏 | `_hardyLeading` 内新增 Hardy 专用镜像计数适配器（截断前把 arrow 的 n−2 计数转换为 Hardy 的 n−1，连同基底共 n 段）；共享 `_hyperopFromOrdinalRaw` / `_cascadeRows` 零改动 | R-42-1 ~ R-42-5 / A-42-a ~ A-42-e |
| #43 | `iteraperiate` 对所有有限 `(x,y)` 返回 `!2.000AaE0 [[0,1],[1,0,1]] L1`，丢失 `x/y` 依赖 | 新增 `Q._iteraperiateFinite` 有限 layer+constant-tail 求值；`inv_iteraperiate` 移除固定 `return 2`；descriptor 解除 `baseIndependent`；G3.31b/G9 旧断言同步更新 | R-43-1 ~ R-43-4 / A-43-a ~ A-43-d |

### 需求复核记录（2026-12-02）

1. **G8.11 断言更新（#37 / K03）**：`slog(65536)` 期望值由 `1.8342488308601794` 改为 `1.6827297550016`（恰等于 `hyper_log(65536,10,2)` 主分支值，K03 数值冲突随之消解）。G8.11 断言与 README 差异说明同步更新。
2. **R-41-2 可执行判据改写（#41 / 加法吸收）**：实测 `BO.add(4).eq(BO) === true`、`BO.add(1000).eq(BO) === true`（加法表示级吸收），issue 字面判据不可达。复核结论：不扩大范围修复 `add`，改为对 `_invExpandedLimit` 的可区分输入单元测试验收（nearest-y + 单调不减）。

### 需求复核记录（2026-12-05，#42 / #43）

1. **Hardy 旧上界说明澄清（#42 / README:514-546）**：原「strictly below the matching engine hyper-op」表述基于错误的 arrow 计数。修复后按 spec.md §2.2(6)，以 R-42 单调性为准，删除该无条件上界断言；`test_mixed.js:2190-2191` 旧断言由 G10.42 A-42-a/b/c 接管。
2. **iteraperiate constant-marker 假设推翻（#43）**：原 v2.2.0 实现把所有有限 `(x,y)` 折叠到同一 marker，并在 G3.31b / G9 / descriptor 中固化为「baseIndependent: true / inverse 恒为 2」契约。本次修复同步解除 descriptor 限制、改写逆运算解码、更新所有相关测试断言。

新增问题请直接登记到 [`defects.md`](defects.md)，不再维护本文件。
