# 键帽伙伴角色库

[打开离线图鉴](index.html) · [月牙猫档案](roles/C/PROFILE.md) · [月牙猫试演](roles/C/preview.html) · [胖胖蜂试演](roles/B/preview.html) · [珍珠贝贝试演](roles/Period/preview.html) · [竞品与动画参考](REFERENCES.md)

用浏览器打开本地 `Characters/index.html`，可以按角色名、键名和符号搜索。点击角色进入试演页，切换原貌与招牌穿搭，点击头部、身体、动作名或具体台词试演。选中「蓄力弹射」可调整按压时长。预览遵循系统的减弱动态效果设置。网页不启动输入监听，也不读取个人统计、穿搭存档或好友榜。

## 只改一位伙伴

以 C 键月牙猫为例，所有专属源文件都在 [roles/C/](roles/C/)。目录名使用稳定 ID，改名或换造型时保留 ID 和键位。相同键帽上的多个符号共用角色，例如 `《`、`<` 和逗号都对应 `Comma`。数字行 `Digit2` 与小键盘 `Num2` 分开维护。

1. 先看 [PROFILE.md](roles/C/PROFILE.md)，再按下表修改源文件。也可以用经审查的同 ID 完整目录替换旧目录，保留旧版便于恢复。避免混用两个版本的文件。
2. 更新该角色的 `character.json` 版本，并在 `CHANGELOG.md` 里记下行为变化、保留点和验证结果。初始角色版本统一为 `1.0.0`，对应客户端 v1.5.2 的原有设计。
3. 在仓库根目录用 Node.js 20 或更高版本执行以下命令。构建本身只使用 Node.js 标准库。

```sh
node Characters/build.mjs --only C
node Characters/build.mjs --check
```

4. 刷新 [C 的试演页](roles/C/preview.html) 核对变化。检查两种穿搭、动作衔接和气泡显示，再用原有流程构建 macOS 与 Windows 客户端。已安装的旧版应用不会自动读取工作区的改动。
5. 需要撤回时，恢复该 ID 上次确认的整份目录，再执行相同命令。公共引擎或其他角色也有变化时，单角色命令会停止并指出差异。多角色开发可统一执行 `node Characters/build.mjs`。

| 要调整的内容 | 维护位置 |
| --- | --- |
| 轮班互动 | [shifts.json](engine/shifts.json) 按名册 ID 保存中文上班、中文下班、英文上班、英文下班四句。重逢复用角色欢迎语。主动互动才有机会展示，自动换班和自动贴边静默。更新后全量构建 |
| 角色名、性格、形象来源、问候、色板、配饰、版本 | [character.json](roles/C/character.json) 中 `line` 和 `hello` 的顺序为中文、英文。帽子、眼镜、颈饰和染色编号见 [wardrobe.json](engine/wardrobe.json) |
| 衣橱、图鉴和分享卡造型 | [artwork.js](roles/C/artwork.js) 负责静态绘制，含配饰定位和表情 |
| 桌面造型、部件形变与装扮随动 | [animation.js](roles/C/animation.js) 负责动态绘制，改轮廓时同时检查静态和动态文件 |
| 动作名称、速度、幅度、特效和轨迹 | [interaction.json](roles/B/interaction.json) 的 `actions` 是名称，`motion` 是实际参数。只改名称不会改变动作 |
| 特殊动作逻辑 | [interaction.js](roles/C/interaction.js) 按场景调整姿态。其余角色也可添加同名文件 |
| 8 组中文对白 | [dialogue.json](roles/C/dialogue.json) 按动作序号配对。英文沿用各角色的英文问候、介绍和公共短句 |
| 版本记录 | [CHANGELOG.md](roles/C/CHANGELOG.md) 手动维护。档案页 `PROFILE.md` 由打包工具生成 |

## 交互约定

每个互动场景有 4 个变体，内部编号为 0 到 3。对白按相同下标取第一句，第二句取下标加 4 的位置。例如点身体时，试演页第 2 个动作对应对白数组中的第 2、6 句。靠近、悬停、拖动中和探头保持安静，换装单独使用 4 句台词。

首批 A、C、Backspace、Space、Esc、Enter、Comma、Period 使用独立动作脚本，保留各自的贴边部件和弹射逻辑。另 94 位通过 `motion.rig` 选择随动部件，`tricks` 定义四种动作与特效组合，`jumps` 指定弹射轨迹。比如 [胖胖蜂](roles/B/interaction.json) 的 `tempo` 控制待机节奏，`amp` 影响动作幅度。

需要脚本扩展时，参考 [月牙猫的实现](roles/C/interaction.js)。下面的例子演示如何在胖胖蜂原有摸头动作上增加轻微摆动。写入 `roles/B/interaction.js` 后单独构建 B 即可试演。

```js
function react_B(f, kind, { v, u }) {
  if (kind === "pat" && v === 0) {
    f.swing += 5 * Math.sin(2 * Math.PI * u);
  }
}
```

`f` 是当前帧的姿态，`v` 是变体编号，`u` 是常规动作从 0 到 1 的进度。蓄力时用 `pressure`，探头时用 `phase`。共用手势识别、透明区穿透、暂停与窗口位置继续由客户端和公共引擎负责。角色脚本应只操作姿态或绘制，避免访问文件、网络、原始按键与个人统计。

## 构建与验证

[roster.json](roster.json) 固定角色顺序和规范键名。[engine/](engine/) 管理公共绘制、装扮和动画。打包工具将角色函数放回各自的 Canvas 绘制环境，两个客户端继续加载相同的离线脚本。维护时一并保留以下产物。

- [art.js](../Windows/src/studio/art.js) 中 `BEGIN Characters` 与 `END Characters` 之间的内容由工具生成。勋章与分享卡等其他实现保留在原文件。
- [motion.js](../Windows/src/studio/motion.js) 整个文件由工具生成。
- [manifest.json](manifest.json) 和角色目录内的 `PROFILE.md` 随源文件更新。

```sh
node Characters/build.mjs --check
node Characters/tests/build.mjs
```

以上两项已接入 CI。第一项只检查产物，第二项在临时副本修改 C 的造型、对白和交互，测试错误输入、其他角色隔离与整包回退。浏览器回归另需可由 Node 加载的 Playwright 和 Chromium。也可以通过 `CHROME_PATH` 指定本机 Chrome 可执行文件。

```sh
node Characters/tests/viewer.mjs
node Characters/tests/art.mjs
node Characters/tests/motion.mjs
```

迁移时可以分别向后两个命令传入旧版 `art.js` 和 `motion.js` 路径，在同一浏览器中核对新旧画面和动作。试演页能检查角色表现，双击、全局拖动、贴边穿透和多屏切换还需在真实客户端验证。

## 后续在线更新的边界

第一阶段只支持仓库内的本地替换、校验和随客户端打包。清单中的 `schema` 标识清单格式，`engine` 表示引擎兼容版本。每个角色有自己的版本号、设定与台词摘要 `dataSha256` 和绘制与动作脚本摘要 `codeSha256`。两个摘要可以区分内容调整和代码改动。

尚未接入更新服务器、远端下载、签名验证或在线回退。将来可先支持经过签名校验的声明式数据更新，按角色验证兼容性、保留上一版并在失败时回退。当前摘要用于比较内容，无法证明发布者身份。JavaScript 脚本仍由本地开发者审查并随应用构建。
