<!-- 由 Characters/build.mjs 生成。请修改本目录下的设定文件，手写的更新记录保存在 CHANGELOG.md。 -->
# 翻页纸鸢 · Kiteleaf

<code>PgUp</code>　·　PageUp　·　v1.0.0　·　[试演](preview.html)　·　[更新记录](CHANGELOG.md)　·　[返回图鉴](../../index.html)

**拉着书页的纸鸢**　风一吹就往PgUp升空，替你把上一页的句子拽回来。

小风筝从书页里升起，尾巴把纸页向上拉。　A paper kite lifts above folded book pages with a ribbon tail.

> 翻到上页！　Soaring up a page!

招牌搭配为海盐蓝的半框镜、领结。原色从浅到深依次为 #e4fff8 · #6df0db · #1db3ab · #18586d。

## 动作与对白

| 场景 | 01 | 02 | 03 | 04 |
| --- | --- | --- | --- | --- |
| 靠近 | 舒展纸翼 | 纸尾轻钩 | 迎风抬头 | 线轴轻转 |
| 悬停 | 乘风微浮 | 纸面沙沙 | 卷紧尾绳 | 折叠棱角 |
| 摸头 | 纸翼轻颤 | 线头缠指 | 折痕贴贴 | 尾穗蹭脸 |
| 点身体 | 纸鸢翻页 | 乘风盘旋 | 纸尾弹跳 | 闪现折页 |
| 三连击 | 书页连翻 | 纸鸢打旋 | 线轴吱响 | 墨香四散 |
| 蓄力弹射 | 乘风滑翔 | 缓降折翼 | 螺旋升空 | 后翻拉页 |
| 拖动 | 拉紧风筝 | 纸边哗啦 | 尾巴挂页 | 迎风兜风 |
| 落地 | 夹进书缝 | 抚平折角 | 落上眉批 | 收好线轴 |
| 躲藏 | 夹进页边 | 纸尾钩住 | 回头翻页 | 折角藏身 |
| 藏边探头 | 纸尖冒头 | 尾穗摇晃 | 线头探路 | 折角露脸 |
| 重逢 | 掀页飞扑 | 乘风绕圈 | 撒下花瓣 | 牵线起舞 |

换装另有 4 句回应。全部 50 句见 [dialogue.json](dialogue.json)，试演页可逐句播放。

## 调整入口

- [角色设定](character.json)维护名字、人设、配色、招牌搭配和版本。
- [静态造型](artwork.js)与[动态造型](animation.js)分别绘制衣橱和桌面的形象，绘制函数均为 `cap_PageUp`。
- [动作设定](interaction.json)维护动作名和参数。当前使用 `wing` 动画骨架。

在项目根目录运行 `node Characters/build.mjs --only PageUp`，然后刷新[试演页](preview.html)。
