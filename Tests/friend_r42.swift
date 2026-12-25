enum L10n {static func t(_ text:String,_ fallback:String)->String{text}}
enum MedalActions {static func mark(_ code:Int,day:String){};static func team(_ c:GroupChallenge,day:String){}}
enum RankDay {static func key()->String{CommandLine.arguments[3]};static func recent()->[String]{[key()]};static func label(_ s:String)->String{s}}
enum HistorySafety {static func validDay(_ s:String)->Bool{true}}
struct SharedScore: Codable {var day:String;var presses:Int;var distance:Double}
struct ChallengeScore: Codable {var day:String;var keyCount:Int;var keyTotal:Int;var topKey:String;var meters:Double;var leftClicks:Int;var rightClicks:Int}
class ActivityStore {
    struct FixturePrivacy {var failed=false; var state: Self {self};var recovery=false}
    let privacy=FixturePrivacy()
    var presses=100
    var activeSharedMemberIDs:Set<String>=[]
    var activeChallengeMemberIDs:Set<String>=[]
    var canSendScores=true
    var testScores=false
    func clearSharedScores(for id:String){testScores=false}
    func clearChallengeScores(for id:String){}
    func migrateLegacyGroupData(to id:String){}
    func scores(for id:String)->[SharedScore]{testScores ? [.init(day:RankDay.key(),presses:presses,distance:2)] : []}
    func challengeScores(for id:String)->[ChallengeScore]{testScores ? [.init(day:RankDay.key(),keyCount:5,keyTotal:5,topKey:"A",meters:0,leftClicks:0,rightClicks:0)] : []}
}
extension FriendsStore {
    func restart() throws {
        workspace=try JSONDecoder().decode(WorkspaceState.self,from:Data(contentsOf:stateURL))
        syncActivityFlags()
    }
    func checkPauseWriteError(_ id:String) throws {
        let safe = stateURL.appendingPathExtension("saved")
        try FileManager.default.moveItem(at:stateURL,to:safe)
        try FileManager.default.createDirectory(at:stateURL,withIntermediateDirectories:false)
        do {try pauseSharing(id);preconditionFailure()}catch {}
        precondition(activeSession!.privacy.pauseUnsaved == true && activeSession!.privacy.paused)
        precondition(activeSession!.sharing && activeSession!.privacy.pending.isEmpty)
        try FileManager.default.removeItem(at:stateURL)
        try FileManager.default.moveItem(at:safe,to:stateURL)
    }
    func checkWriteError(_ id:String) throws {
        let safe = stateURL.appendingPathExtension("saved")
        try FileManager.default.moveItem(at:stateURL,to:safe)
        try FileManager.default.createDirectory(at:stateURL,withIntermediateDirectories:false)
        do {try restrict("disable",id);preconditionFailure()}catch {}
        precondition(activeSession!.privacy.unsaved && !activeSession!.sharing)
        try FileManager.default.removeItem(at:stateURL)
        try FileManager.default.moveItem(at:safe,to:stateURL)
        precondition(persist())
        try restart()
        precondition(!activeSession!.privacy.unsaved && activeSession!.privacy.pending.isEmpty)
    }
    func enqueue(_ op:String,_ id:String) throws{try restrict(op,id)}
}
@main struct Test {
    @MainActor static func main() async throws {
        let url=CommandLine.arguments[2]
        func mode(_ text:String) throws {
            try text.write(toFile:CommandLine.arguments[1]+"/scenario",atomically:true,encoding:.utf8)
        }
        let am=ActivityStore(),bm=ActivityStore()
        let a=FriendsStore(activity:am),b=FriendsStore(activity:bm)
        a.endpoint=url;b.endpoint=url
        await Task.yield()
        let ok=await a.join(invite:"",title:"Fixture",nickname:"A",create:true,server:url)
        precondition(ok)
        let joined=await b.join(invite:a.membership!.invite!,title:"",nickname:"B",create:false,server:url)
        precondition(joined)
        let x=a.membership!.id,y=b.membership!.id
        precondition(am.activeSharedMemberIDs.contains(x)&&bm.activeSharedMemberIDs.contains(y))
        try await a.handlePrivacy(["op":"verify","groupId":x])
        try await b.handlePrivacy(["op":"enableChallenge","groupId":y])
        try await b.handlePrivacy(["op":"enablePlatform","groupId":y])
        bm.testScores=true
        precondition(bm.activeChallengeMemberIDs.contains(y))
        precondition(JSONSerialization.isValidJSONObject(b.privacySnapshot(detailed:true)))
        precondition(b.privacySnapshot(detailed:false)[0]["title"] == nil)
        await b.refresh(day:RankDay.key())
        precondition(b.board(RankDay.key())?.members.first(where:{$0.id==y})?.topKey=="A")
        try b.enqueue("disableChallenge",y)
        try b.enqueue("disablePlatform",y)
        precondition(b.activeSession!.privacy.pending.count==2)
        precondition(!bm.activeChallengeMemberIDs.contains(y)&&bm.activeSharedMemberIDs.contains(y))
        try b.restart()
        try mode("wrong")
        try await b.handlePrivacy(["op":"retryChallenge","groupId":y])
        precondition(b.activeSession!.privacy.pending.count==2)
        try mode("")
        try await b.handlePrivacy(["op":"retryChallenge","groupId":y])
        precondition(b.activeSession!.privacy.pending.first?.kind=="disablePlatform")
        precondition(b.activeSession!.privacy.remote?.challengeSharing==false)
        precondition(b.activeSession!.privacy.remote?.sharePlatform==true)
        try await b.handlePrivacy(["op":"retryPlatform","groupId":y])
        precondition(b.activeSession!.privacy.pending.count==0)
        try await b.handlePrivacy(["op":"enableChallenge","groupId":y])
        try await b.handlePrivacy(["op":"enablePlatform","groupId":y])
        try b.enqueue("disablePlatform",y)
        try b.enqueue("disableChallenge",y)
        try b.restart()
        try await b.handlePrivacy(["op":"retry","groupId":y])
        precondition(b.activeSession!.privacy.pending.isEmpty)
        try b.blockScores()
        precondition(bm.activeSharedMemberIDs.isEmpty)
        try b.restart()
        precondition(b.activeSession!.privacy.blocked && b.activeSession!.sharing)
        bm.presses=3
        try await b.handlePrivacy(["op":"resume","groupId":y])
        for _ in 0..<2 {
            await b.refresh(day:RankDay.key())
            precondition(b.board(RankDay.key())?.members.first(where:{$0.id==y})?.presses==103)
        }
        // Local pause must not depend on a reachable server or delete old records.
        try mode("offline")
        try b.checkPauseWriteError(y)
        precondition(!bm.activeSharedMemberIDs.contains(y))
        try await b.handlePrivacy(["op":"pauseSharing","groupId":y])
        precondition(b.activeSession!.privacy.pauseUnsaved != true)
        try b.restart()
        precondition(b.activeSession!.privacy.paused && b.activeSession!.sharing)
        precondition(!bm.testScores && !bm.activeSharedMemberIDs.contains(y) && am.activeSharedMemberIDs.contains(x))
        precondition(b.activeSession!.privacy.pending.isEmpty)
        try mode("conflict")
        do { try await b.handlePrivacy(["op":"resume","groupId":y]); preconditionFailure() } catch {}
        try mode("")
        try await b.handlePrivacy(["op":"verify","groupId":y])
        precondition(b.activeSession!.privacy.paused && !bm.activeSharedMemberIDs.contains(y))
        try await b.handlePrivacy(["op":"resume","groupId":y])
        precondition(!b.activeSession!.privacy.paused && bm.activeSharedMemberIDs.contains(y))
        bm.presses=7; bm.testScores=true
        for _ in 0..<2 {
            await b.refresh(day:RankDay.key())
            precondition(b.board(RankDay.key())?.members.first(where:{$0.id==y})?.presses==110)
        }
        try mode("hold")
        let upload=Task {await b.refresh(day:RankDay.key())}
        for _ in 0..<250 {
            if FileManager.default.fileExists(atPath:CommandLine.arguments[1]+"/blocked"){break}
            try await Task.sleep(nanoseconds:10_000_000)
        }
        precondition(b.busy)
        try await b.handlePrivacy(["op":"disable","groupId":y])
        precondition(!bm.activeSharedMemberIDs.contains(y) && b.activeSession!.privacy.pending.count==1)
        try mode("partial")
        await upload.value
        try await Task.sleep(nanoseconds:300_000_000)
        try await b.handlePrivacy(["op":"retryDisable","groupId":y])
        precondition(!b.activeSession!.privacy.withdrawn && b.activeSession!.privacy.pending.count==1)
        try mode("")
        try await b.handlePrivacy(["op":"retryDisable","groupId":y])
        precondition(b.activeSession!.privacy.withdrawn)
        try await b.handlePrivacy(["op":"enable","groupId":y])
        precondition(bm.activeSharedMemberIDs.contains(y))
        try b.enqueue("leave",y)
        let transferred=await a.transferOwner(to:y)
        precondition(transferred)
        try await b.handlePrivacy(["op":"retryLeave","groupId":y])
        precondition(b.activeSession!.privacy.staleLeave)
        precondition(!bm.activeSharedMemberIDs.contains(y) && b.activeSession!.privacy.paused)
        let code=await b.generateRecoveryCode(for:y)
        try mode("identity")
        let recovered=await b.recoverMembership(recoveryCode:code!.recoveryCode)
        precondition(recovered)
        precondition(b.activeSession!.privacy.remote?.sharing==nil)
        try mode("base")
        try await b.handlePrivacy(["op":"verify","groupId":y])
        precondition(b.activeSession!.privacy.remote?.sharing==true && b.activeSession!.privacy.remote?.challengeSharing==nil && b.activeSession!.privacy.remote?.sharePlatform==nil)
        try mode("")
        precondition(!bm.activeSharedMemberIDs.contains(y))
        precondition(b.activeSession!.privacy.pending.count==1)
        try await b.handlePrivacy(["op":"discardLeave","groupId":y])
        precondition(!b.activeSession!.sharing && b.activeSession!.privacy.remote?.sharing==true)
        let c=FriendsStore(activity:ActivityStore())
        let another=await c.join(invite:"",title:"Fixture2",nickname:"A",create:true,server:url)
        precondition(another)
        let z=c.membership!.id
        try c.checkWriteError(z)
        try mode("legacy")
        do {try await c.handlePrivacy(["op":"dissolve","groupId":z]);preconditionFailure()} catch {}
        precondition(!c.activeSession!.privacy.identityVerified && !c.activeSession!.sharing)
        try mode("")
        try await c.handlePrivacy(["op":"verify","groupId":z])
        try mode("offline")
        do {try await c.handlePrivacy(["op":"disable","groupId":z]);preconditionFailure()} catch {}
        try c.restart()
        precondition(c.activeSession!.privacy.pending.count==1)
        do {try await c.handlePrivacy(["op":"remove","groupId":z]);preconditionFailure()}catch{}
        precondition(c.activeSession!.privacy.pending.count==1)
        try await c.handlePrivacy(["op":"remove","groupId":z,"acknowledge":true])
        precondition(c.groups.isEmpty && c.unconfirmedRemovals==1)
        try mode("")
        let transferCode=await b.generateRecoveryCode(for:y)
        let fresh=FriendsStore(activity:ActivityStore())
        fresh.endpoint=url
        let imported=await fresh.recoverMembership(recoveryCode:transferCode!.recoveryCode)
        precondition(imported && fresh.activeSession!.privacy.recovered && !fresh.activeSession!.sharing)
        precondition(fresh.activeSession!.privacy.pending.isEmpty)
        try await fresh.handlePrivacy(["op":"dissolve","groupId":y])
        precondition(fresh.groups.isEmpty)
        await a.refresh(day:RankDay.key())
        precondition(!a.activeSession!.privacy.identityVerified)
        print("Swift client + loopback server checks passed")
    }
}
