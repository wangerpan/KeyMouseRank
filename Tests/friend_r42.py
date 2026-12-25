"""Synthetic R4.2 sharing integration. Run from the project root on macOS.
Only a disposable loopback service, ephemeral credentials and test directories are used."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import time

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "Server"))
import server


def swift_probe(folder):
    data = (ROOT / "App/Friends.swift").read_text()
    data = data[:data.index("    private func keychainQuery")] + """    private var mock = [String:String]()
    private func storeToken(_ token:String, for id:String) throws { mock[id]=token }
    private func token(for id:String) throws -> String {
        guard let token=mock[id] else {throw FriendsError.keychain}
        return token
    }
}
"""
    data = data.replace("SecItemDelete(keychainQuery(groupID) as CFDictionary)", "mock[groupID]=nil")
    data = data.replace('URL.applicationSupportDirectory.appending(path: "KeyMouseRank/friends-state-v17.json")',
                        'URL(fileURLWithPath: CommandLine.arguments[1]).appending(path: UUID().uuidString)')
    data = data.replace("UserDefaults.standard", "testDefaults")
    data += "\nlet testDefaults = UserDefaults(suiteName: \"kmr-probe-\"+UUID().uuidString)!\n"
    data += (ROOT / "App/CustomEvents.swift").read_text().split("struct CustomEventView:")[0]
    data += (ROOT / "App/PairState.swift").read_text()
    data += (ROOT / "Tests/friend_r42.swift").read_text()
    assert "SecItem" not in data and "URL.applicationSupportDirectory" not in data
    (folder / "friends.swift").write_text(data)
    subprocess.run(["swiftc", "-parse-as-library", folder / "friends.swift", "-o", folder / "client"], check=True)
    return [folder / "client"]


def rust_probe(folder):
    base = ROOT / "Windows/src-tauri"
    (folder / "src").mkdir()
    (folder / "src/main.rs").write_text((ROOT / "Tests/friend_r42.rs").read_text())
    (folder / "Cargo.toml").write_text(f"""[package]
name="kmr-sharing-harness"
version="0.0.0"
edition="2021"
[dependencies]
client={{package="keymouserank-windows",path="{base}"}}
tokio={{ version="1", features=["rt-multi-thread"] }}
serde_json="1"
""")
    return ["cargo", "run", "--quiet", "--offline", "--manifest-path", folder / "Cargo.toml", "--"]


def run(probe):
    original = server.Handler.route
    observed = set()
    with tempfile.TemporaryDirectory() as name:
        folder = Path(name)
        scenario = folder / "scenario"

        def controlled(self, db, path, query):
            mode = scenario.read_text().strip() if scenario.exists() else ""
            assert not (path == "/v1/membership" and self.command == "DELETE")
            if mode == "legacy" and path == "/v1/privacy/check":
                observed.add(mode)
                raise server.Problem(404, "No protected operation")
            if mode == "conflict" and path == "/v1/privacy":
                observed.add(mode)
                raise server.Problem(409, "当日挑战键频不能安全合并，请于北京时间次日核对接续。")
            if mode == "offline" and path.startswith("/v1/privacy"):
                observed.add(mode)
                raise server.Problem(503, "Offline")
            if mode == "hold" and path == "/v1/scores":
                observed.add(mode)
                (folder/"blocked").touch()
                for _ in range(400):
                    if scenario.read_text() != "hold":
                        break
                    time.sleep(.01)
                else:
                    raise RuntimeError("Client waited for the network before stopping.")
            reply = original(self, db, path, query)
            if path == "/v1/privacy/check" and mode in ("identity", "base"):
                observed.add(mode)
                for k in ("sharing", "challengeSharing", "sharePlatform"):
                    if k != "sharing" or mode == "identity":
                        reply.pop(k)
            if path == "/v1/privacy" and mode in ("wrong", "partial"):
                observed.add(mode)
                if mode == "wrong":
                    reply["operation"]["requestId"] = "0" * 32
                else:
                    reply["covered"] = ["disable"]
            return reply

        server.Handler.route = controlled
        env = dict(os.environ, CARGO_TARGET_DIR=str(ROOT / "Windows/src-tauri/target"),
                   NO_PROXY="127.0.0.1", no_proxy="127.0.0.1")
        command = probe(folder)
        try:
            with server.RankServer(("127.0.0.1", 0), folder / "db") as service:
                thread = threading.Thread(target=service.serve_forever, daemon=True)
                thread.start()
                try:
                    subprocess.run([*command, folder, f"http://127.0.0.1:{service.server_port}", str(server.today())],
                                   env=env, check=True, timeout=240)
                    assert observed == {"hold", "wrong", "partial", "legacy", "offline", "identity", "base", "conflict"}, observed
                    print(probe.__name__, sorted(observed), "OK", flush=True)
                finally:
                    service.shutdown()
                    thread.join()
        finally:
            server.Handler.route = original


if __name__ == "__main__":
    # Non-Windows build of win_system uses in-memory credentials.
    if sys.platform != "darwin":
        sys.exit("Use macOS for this isolated dual-client fixture.")
    for target in (swift_probe, rust_probe):
        if len(sys.argv) == 1 or target.__name__.startswith(sys.argv[1]):
            run(target)
