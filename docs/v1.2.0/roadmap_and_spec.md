# 键鼠趣味榜（KeyMouseRank）v1.2.0 → v1.2.1 跨平台与功能演进规范

> 本文档在 [v1.1.0 需求清单](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/docs/v1.1.0/requirements_backlog.md) 与 [v1.1.0 好友榜架构](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/docs/v1.1.0/friends_architecture.md) 基础上制定，定义 **v1.2.0（主版本）** 与 **v1.2.1（跟进迭代）** 的统一数据口径、端云协议、Windows 客户端技术架构以及隐私边界。

> [!IMPORTANT]
> **隐私与架构红线（对齐 [AGENTS.md](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/AGENTS.md)）**
> - **系统与架构**：macOS 最低部署版本维持 `macOS 13.0`（AppKit 管理菜单栏与窗口、SwiftUI 绘制页面）；Windows 端采用独立 `Windows/` 目录（Tauri 2 + Rust 原生后台 + React/TypeScript UI）。
> - **零隐私越界**：跨应用键盘/鼠标/滚轮输入只在内存即时聚合为标量汇总，**严禁落盘或上传原始按键序列、逐次时间戳、前台应用信息与坐标轨迹**。
> - **北京时间零点**：切日、自然周（周一至周日）、年度统计与服务端挑战结算严格按 `Asia/Shanghai`（UTC+8）执行。
> - **分级共享与撤回**：好友榜默认仅同步日期、按键总次数与光标距离；挑战扩展指标与平台展示徽标需成员独立确认；关闭共享立即撤回服务端个人记录（含平台标与轻点赞关联）。
> - **本机合账与社交隔离**：v1.2.1 多设备叠加合账仅保存在本机 `externalDevices` 用于个人历史与报告展示，**绝不混入当前设备的 `days` 或好友榜上报**。

---

## 1. 版本节奏与交付范围

### v1.2.0（主版本）
1. **跨端服务端升级（[Server/server.py](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/server.py)）**
   - 可选设备平台徽标（`PUT /v1/membership/platform`）与好友榜轻点赞（`POST/DELETE /v1/kudos`）。
   - `GET /join/<invite>` 落地页支持根据 `User-Agent` 识别 Windows / macOS 并展示双端安装引导。
   - `GET /health` 版本升级至 `1.2`，`capabilities` 增加 `"platform_badge"`、`"kudos"`。
2. **鼠标滚轮与中键统计（macOS + Windows 双端一致）**
   - `MouseClicks` 新增可选 `middle: Int?`（中键按下并松开且无拖动计 1 次）。
   - `DailyActivity` 新增可选 `scroll: MouseScroll?`（独立于 `distance` 光标位移，绝不污染既有马拉松口径）。
   - 分享卡新增「滚轮距离」「中键点击」可选开关（默认关闭）。
3. **双端好友榜可选平台标与轻点赞**
   - 成员可按小组独立开关「展示设备平台」（默认关闭）。
   - 支持单日对同组队友轻点赞 / 取消点赞，展示当日与本周获赞数，严防跨组越权与自赞。
4. **Windows 客户端（`Windows/`）**
   - Rust 后台基于 Win32 Raw Input API（`RegisterRawInputDevices` + `RIDEV_INPUTSINK`）只读采集，配合 `WM_POWERBROADCAST` / `WTSRegisterSessionNotification` 感知锁屏休眠，Credential Manager 存储小组 Bearer Token。
   - React + TypeScript 实现今日面板、历史与 Windows ANSI 热力图（含可选小键盘）、好友榜与周挑战、经典/收工小票/热力图分享卡导出、备份导入导出、托盘常驻与 Deep Link 注册。

### v1.2.1（跟进迭代）
1. **双持党多设备叠加合并（macOS + Windows）**
   - `LocalHistoryBackup` 升级至 `version: 2`，携带本地随机 `deviceId`、`deviceLabel` 与 `platform`（向后 100% 兼容 `version: 1`）。
   - `ActivityFile` 新增 `externalDevices: [String: ExternalDeviceSnapshot]?`；导入异机备份支持「作为其他设备叠加合账」，支持随时按设备一键移除且不污染本机记录与好友榜。
2. **年度键鼠报告（Year in Review，macOS + Windows）**
   - 扩展周期报告支持 `.year`（「年度报告」）维度，提供全年总览、52 周贡献热力图、年度键盘磨损图、数字生物钟、全年解锁快捷键、年度趣味称号与 3x PNG 长图导出。
3. **macOS 桌面小组件（WidgetKit）**
   - 新增 `KeyMouseRankWidget` Extension Target，通过共享快照 `widget_snapshot.json` 展示 Small（今日按键、光标米数、运行状态）与 Medium（按键/光标/滚轮、工作日连胜、近 7 日迷你柱状图）桌面小组件。

---

## 2. 跨平台数据口径对齐规范

### 2.1 光标距离跨端折算
- **macOS 基准**：CoreGraphics 逻辑坐标为 `72 pt = 1 inch = 0.0254 m`（`referenceMetersPerPoint = 0.0254 / 72`）。
- **Windows 基准**：Win32 屏幕坐标基准为 `96 DPI`（`1 inch = 96 logical px`）。
- **统一上报口径**：Windows 计算本机物理米数时结合多显示器 `EnumDisplayMonitors` 与物理尺寸/DPI 分段估算；向好友榜服务端上报的 `distance`（逻辑点数）统一乘以 **`72 / 96 = 0.75`**，确保双端在好友榜与光标马拉松完全公平。

### 2.2 鼠标滚轮口径
- **过滤惯性**：macOS 必须校验 `scrollWheelEventMomentumPhase == 0`，仅统计用户主动驱动的滚动，过滤触控板惯性尾波。
- **双硬件归一化**：
  - 离散机械滚轮（macOS `scrollWheelEventIsContinuous == 0` / Windows `RI_MOUSE_WHEEL` 除以 `WHEEL_DELTA = 120`）：每 1 格记为 `notches += 1`，同时按 **`1 格 = 54.0 pt`**（约 3 行 / 1.9 cm）折算进 `verticalPoints` 或 `horizontalPoints`；
  - 连续触控板/高精度滚轮（macOS `scrollWheelEventIsContinuous != 0`）：直接累加 `abs(pointDelta)`（Windows 高精度滚轮若产生亚格增量同样按 `delta / 120.0 * 54.0` 折算）。
- **数据结构**：
  ```json
  {
    "verticalPoints": 1080.0,
    "horizontalPoints": 108.0,
    "notches": 22
  }
  ```

### 2.3 Win32 `VK_*` → 统一键名映射
为保证跨平台加入同一小组的「键帽收集」和「默契键」完全一致，Windows 端必须把 `VK_*` 映射为与 [Activity.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Activity.swift#L773-L798) 完全一致的中文键名：

| 按键类别 | Win32 `VK_*` | 统一键名 | 归入 `nonPrimaryNames` |
| :--- | :--- | :--- | :--- |
| 字母 | `0x41`–`0x5A` (`A`–`Z`) | `"A"`–`"Z"` | 否 |
| 主键盘数字 | `0x30`–`0x39` (`0`–`9`) | `"0"`–`"9"` | 否 |
| 符号 | `VK_OEM_PLUS/MINUS/4/6/1/7/5/COMMA/PERIOD/2/3` | `"="` / `"-"` / `"["` / `"]"` / `";"` / `"'"` / `"反斜杠"` / `","` / `"."` / `"/"` / `"反引号"` | 否 |
| 控制/编辑 | `VK_RETURN` / `VK_SPACE` / `VK_BACK` / `VK_TAB` / `VK_ESCAPE` / `VK_DELETE` | `"回车"` / `"空格"` / `"退格"` / `"Tab"` / `"Esc"` / `"向前删除"` | 否 |
| 导航 | `VK_LEFT/RIGHT/UP/DOWN/HOME/END/PRIOR/NEXT` | `"← 左"` / `"→ 右"` / `"↑ 上"` / `"↓ 下"` / `"Home"` / `"End"` / `"Page Up"` / `"Page Down"` | 否 |
| 功能键 | `VK_F1`–`VK_F12` | `"F1"`–`"F12"` | 否 |
| 小键盘 | `VK_NUMPAD0`–`9`, `VK_DECIMAL/ADD/SUBTRACT/MULTIPLY/DIVIDE/CLEAR` | `"小键盘 0"`–`"小键盘 9"`, `"小键盘 ."`, `"小键盘 +"`, `"小键盘 -"`, `"小键盘 *"`, `"小键盘 /"`, `"Clear"` | 否 |
| 修饰键 | `VK_CONTROL` / `VK_SHIFT` / `VK_MENU` / `VK_LWIN`/`VK_RWIN` / `VK_CAPITAL` | `"⌃ Control"` / `"⇧ Shift"` / `"Alt"` / `"Win"` / `"Caps Lock"` | **是** |
| 未映射键 | 其他键码 | `"其他键"` | **是** |

---

## 3. 备份 Schema v2 与服务端 v1.2 接口规格

### 3.1 本地备份 JSON v2（macOS & Windows 互通）
```json
{
  "version": 2,
  "exportedAt": "2026-12-05T15:00:00Z",
  "deviceId": "8f2b...",
  "deviceLabel": "公司 Windows",
  "platform": "windows",
  "days": { "2026-12-05": { "presses": 1200, "distance": 5400.0, "keys": {}, "scroll": {}, "mouseClicks": {} } },
  "unlockedShortcuts": { "copy": "2026-12-05" }
}
```
- `version == 1` 的老备份文件缺省 `deviceId` / `deviceLabel` / `platform`，导入时无缝兼容。

### 3.2 服务端 v1.2 新增/扩展接口

| 方法与路径 | 鉴权 | 请求/响应 | 说明 |
| :--- | :--- | :--- | :--- |
| `GET /health` | 无 | `{"ready": true, "version": "1.2", "capabilities": [..., "platform_badge", "kudos"]}` | 能力探测 |
| `PUT /v1/membership/platform` | Bearer | `{"platform": "macos" \| "windows" \| null}` → `{"platform": ...}` | 设置或清除本人可见平台徽标 |
| `POST /v1/kudos` | Bearer | `{"targetMemberId": "<hex32>", "day": "YYYY-MM-DD"}` → `{"day": ..., "targetMemberId": ..., "liked": true, "count": N}` | 给同组且开启共享的成员点赞（每日每对 1 次，禁止自赞） |
| `DELETE /v1/kudos` | Bearer | Query `?targetMemberId=...&day=...` 或 Body → `{"day": ..., "targetMemberId": ..., "liked": false, "count": N}` | 取消当日点赞 |
| `GET /v1/board?day=...` | Bearer | 数组每行新增可选 `platform`, `kudosToday`, `kudosWeek`, `likedByMe` | 100% 向后兼容 v1.0/v1.1 客户端 |
| `GET /join/<invite>` | 无 | HTML 落地页 | 根据 `User-Agent` 突出显示对应平台指引，同时保留双端入口 |
