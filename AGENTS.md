# 键鼠趣味榜

- macOS 最低部署版本为 13。客户端使用 AppKit 管理菜单栏及窗口，SwiftUI 绘制页面。
- 本机数据与只读输入监听位于 `App/Activity.swift`。跨应用输入事件即时计数，禁止落盘或上传原始按键、逐次时间、应用信息与坐标轨迹。
- 好友榜同步位于 `App/Friends.swift`，本地联调服务位于 `Server/server.py`。默认同步日期和两项累计值。成员单独同意后才同步挑战所需的每日最常用键及次数、有效按键总数、光标米数和左右键点击总数。关闭对应共享要撤回服务器个人记录。默认只在回环地址启动联调服务。
- 本地构建使用 `xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' build`。
- 改动后至少核对授权与暂停、北京时间零点、离线重试去重、非组员访问隔离和分享卡可选字段。真实全局输入需由测试者授予系统输入监控权限后验证。
