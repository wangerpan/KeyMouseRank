<!-- 由 Characters/build.mjs 生成。请修改本目录下的设定文件，手写的更新记录保存在 CHANGELOG.md。 -->
# 流星书签 · Cometmark

<code>PgDn</code>　·　PageDown　·　v1.0.0　·　[试演](preview.html)　·　[更新记录](CHANGELOG.md)　·　[返回图鉴](../../index.html)

**拖着金尾的流星书签**　一按PgDn就拖着金光俯冲，专门带你追完下一页。

书签像一颗小流星，带着金色尾巴落到下一页。　A blazing bookmark meteor plunges straight through parted book pages.

> 直冲下页！　Diving down a page!

招牌搭配为紫藤的单片镜、怀表。原色从浅到深依次为 #eaefff · #8aa4ff · #485cd4 · #23276b。

## 动作与对白

| 场景 | 01 | 02 | 03 | 04 |
| --- | --- | --- | --- | --- |
| 靠近 | 点亮金尾 | 瞄准下页 | 竖起星尖 | 闪出微光 |
| 悬停 | 悬停读行 | 甩甩金穗 | 擦亮星角 | 静候翻章 |
| 摸头 | 金穗扫手 | 星角蹭蹭 | 书签贴掌 | 轻闪微光 |
| 点身体 | 流星俯冲 | 星尾扑击 | 闪现跨章 | 翻滚落页 |
| 三连击 | 连闪星光 | 金穗狂扫 | 书页唰唰 | 碎星乱蹦 |
| 蓄力弹射 | 前空翻坠 | 火箭直冲 | 重落书脊 | 三级跳页 |
| 拖动 | 拖出星轨 | 金尾打结 | 抓紧纸角 | 顺风滑坠 |
| 落地 | 精准插页 | 压住行尾 | 抖落星屑 | 合拢书页 |
| 躲藏 | 闪进页缝 | 金穗挂边 | 回眸眨星 | 缩入装订 |
| 藏边探头 | 星尖露角 | 金穗轻摆 | 探头看章 | 尾光微闪 |
| 重逢 | 流星飞扑 | 绕章转圈 | 撒落星屑 | 直奔新页 |

换装另有 4 句回应。全部 50 句见 [dialogue.json](dialogue.json)，试演页可逐句播放。

## 调整入口

- [角色设定](character.json)维护名字、人设、配色、招牌搭配和版本。
- [静态造型](artwork.js)与[动态造型](animation.js)分别绘制衣橱和桌面的形象，绘制函数均为 `cap_PageDown`。
- [动作设定](interaction.json)维护动作名和参数。当前使用 `wing` 动画骨架。

在项目根目录运行 `node Characters/build.mjs --only PageDown`，然后刷新[试演页](preview.html)。
