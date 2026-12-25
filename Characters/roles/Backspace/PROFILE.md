<!-- 由 Characters/build.mjs 生成。请修改本目录下的设定文件，手写的更新记录保存在 CHANGELOG.md。 -->
# 橡皮鳄 · Nibble

<code>⌫</code>　·　Backspace　·　v1.0.0　·　[试演](preview.html)　·　[更新记录](CHANGELOG.md)　·　[返回图鉴](../../index.html)

**贪吃的乐天派**　擦掉烦恼，也爱偷吃橡皮屑。

嘴朝左张开，尾巴擦掉身后的笔迹。　A left-facing eraser croc sweeps the last mark away.

> 这笔我擦掉啦。　One mark gone!

招牌搭配为紫藤的棒球帽、领带。原色从浅到深依次为 #c9ffee · #42e3ae · #219887 · #105659。

## 动作与对白

| 场景 | 01 | 02 | 03 | 04 |
| --- | --- | --- | --- | --- |
| 靠近 | 斜眼瞄准 | 探鼻嗅嗅 | 左右找食 | 尾尖竖起 |
| 悬停 | 张嘴哈欠 | 磨磨门牙 | 小脚跺地 | 尾巴打拍 |
| 摸头 | 假咬指针 | 脸颊蹭蹭 | 摸背摇尾 | 眯眼打滚 |
| 点身体 | 甩尾擦字 | 张嘴猛咬 | 翻身打滚 | 吞掉橡皮屑 |
| 三连击 | 咔嚓连咬 | 门牙发抖 | 尾巴扫圈 | 吐出碎屑 |
| 蓄力弹射 | 大嘴弹射 | 鳄鱼翻滚 | 甩尾旋转 | 肚皮拍水 |
| 拖动 | 爪子乱蹬 | 叼住不放 | 摆尾挣扎 | 尾尖打转 |
| 落地 | 肚皮弹跳 | 滚进草丛 | 爪子刹车 | 摇尾抖屑 |
| 躲藏 | 咬边不放 | 倒车入洞 | 尾巴舍不得 | 打滚钻入 |
| 藏边探头 | 门牙探头 | 鼻尖轻嗅 | 探头找食 | 尾尖探路 |
| 重逢 | 打滚拍尾 | 扑来讨吃 | 抖掉橡皮屑 | 翻身亮牙 |

换装另有 4 句回应。全部 50 句见 [dialogue.json](dialogue.json)，试演页可逐句播放。

## 调整入口

- [角色设定](character.json)维护名字、人设、配色、招牌搭配和版本。
- [静态造型](artwork.js)与[动态造型](animation.js)分别绘制衣橱和桌面的形象，绘制函数均为 `cap_Backspace`。
- [动作设定](interaction.json)维护动作名和参数。当前使用独立动作。特殊动作见 [interaction.js](interaction.js)。

在项目根目录运行 `node Characters/build.mjs --only Backspace`，然后刷新[试演页](preview.html)。
