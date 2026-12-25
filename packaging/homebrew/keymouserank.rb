cask "keymouserank" do
  version "1.7.1"
  sha256 :no_check

  url "https://github.com/wangerpan/KeyMouseRank/releases/download/v#{version}/KeyMouseRank-#{version}-universal.dmg"
  name "KeyMouseRank"
  name "键鼠趣味榜"
  desc "Privacy-first cross-platform keyboard & mouse activity insights and friends leaderboard"
  homepage "https://github.com/wangerpan/KeyMouseRank"

  depends_on macos: ">= :ventura"

  app "KeyMouseRank.app"

  zap trash: [
    "~/Library/Application Support/KeyMouseRank",
    "~/Library/Preferences/com.opc.keymouserank.plist",
  ]
end
