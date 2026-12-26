import {useState,useLayoutEffect} from "react";
import {Confirm,Row,type ToolProps} from "./PrivacyControls";
import {untrusted,type Group,type Status,type Translate,type Scope} from "./privacyRequest";

type Draft={op:string;groupId:string;signature:string;revision:number;agree?:boolean;member?:string};
interface Props {
  s:Status&{folder:boolean};id?:string;t:Translate;busy:boolean;onAction:ToolProps["onAction"];
  run:(cmd:{action:string;[key:string]:unknown})=>Promise<(Status)|undefined>;
}
const signature=(g:Group)=>JSON.stringify([g.id,g.title,g.privacy,g.offline,g.sharing,g.challengeSharing,g.sharePlatform,g.members]);
const scopes:["sharing"|"challengeSharing"|"sharePlatform",string,string,string][]=[
  ["sharing","disable","enable","retryDisable"],["challengeSharing","disableChallenge","enableChallenge","retryChallenge"],["sharePlatform","disablePlatform","enablePlatform","retryPlatform"]
];
function eligible(g:Group,k:Scope,s:Status){
  const p=g.privacy,r=p.identityVerified&&p.remote;
  return !!(r&&!untrusted(s)&&!g.offline&&g.sharing&&g.canSend&&r.sharing&&g[k]&&r[k]&&
    (k!=="challengeSharing"||g.canSendChallenge)&&!p.blocked&&!p.sharingPaused&&!p.unsaved&&!p.pauseUnsaved&&!p.staleLeave&&
    !p.pending.some(a=>a.kind==="leave"||a.kind==="disable"||a.kind===scopes.find(x=>x[0]===k)?.[1]));
}

export function Sharing({s,t,id,busy,onAction,run}:Props){
  const [all,setAll]=useState(!id);
  const [draft,setDraft]=useState<Draft>();
  const [message,setMessage]=useState("");
  const groups=s.groups?.filter(g=>all||g.id===id).sort((a,b)=>Number(!!b.privacy.pending.length)-Number(!!a.privacy.pending.length));
  const group=groups?.find(g=>g.id===draft?.groupId);
  const valid=draft&&group&&s.revision===draft.revision&&signature(group)===draft.signature;
  const remote=group?.privacy.remote;
  const names:Record<Scope,string>={sharing:t("基础成绩","Basic scores"),challengeSharing:t("挑战成绩","Challenge scores"),sharePlatform:t("平台标识","Platform")};
  const data:Record<Scope,string>={
    sharing:t("北京日期、按键总数、光标距离","Beijing date, key total and cursor distance"),
    challengeSharing:t("常用键与候选键及次数、有效按键、光标米数、左右点击、滚动估距与格数","Top and alternate keys with counts, valid presses, cursor distance, left/right clicks, scroll distance and notches"),
    sharePlatform:t("设备的操作系统名称","Operating system name")
  };
  const labels:Record<string,string>={
    verify:t("核实身份与授权","Verify identity & access"),pauseSharing:t("暂停共享","Pause sharing"),
    resume:t("继续共享","Resume sharing"),disable:t("撤回我的共享","Withdraw my sharing"),
    disablePlatform:t("撤回平台标识","Withdraw platform"),disableChallenge:t("撤回挑战成绩","Withdraw challenges"),
    enable:t("授权基础成绩","Allow basic scores"),enablePlatform:t("授权平台标识","Allow platform"),
    enableChallenge:t("授权挑战成绩","Allow challenges"),transfer:t("转让群主","Transfer ownership"),
    leave:t("退出小组","Leave group"),dissolve:t("解散小组","Dissolve group"),remove:t("仅从本机移除","Disconnect locally"),
    discardLeave:t("放弃旧退出","Discard stale leave"),preview:t("发送预览","Preview batch"),
  };
  const loss=t("删除挑战成绩、自定义挑战参与、个人阶段章与关联双人赛。","Removes challenges, custom participation, individual badges and linked pair games.");
  const body:Record<string,string>={
    pauseSharing:group?.privacy.pauseUnsaved?t("只重试保存暂停设置，不提交撤回。","Retry saving the pause. No withdrawal is sent."):
      t("只暂停这台设备向本组发送新成绩。保留授权、已上传成绩和平台。未发批次作废，在途请求可能送达。个人统计及其他小组不受影响。","On this device, stop sending new scores to this group. Keep grants, uploaded scores and platform. Discard unsent batches. Requests in flight may arrive. Other groups and local counts continue."),
    resume:t("联网复核原授权范围。只累计确认后的新活动，不补发暂停期间的成绩。","Check existing permissions online. Count only new activity after confirmation. No backfill.")+" "+scopes.filter(([k])=>group?.[k]).map(([k])=>names[k]).join(" · "),
    disable:loss+t("同时删除本人基础成绩、双向点赞、平台与个人状态。保留成员身份和小组奖章。","Also remove my basic scores, kudos, platform and status. Membership and group medals stay."),
    disableChallenge:loss+t("基础成绩、平台、点赞、成员及小组奖章保留。","Keep basic scores, platform, kudos, membership and group medals."),
    disablePlatform:t("仅清除本组平台标识，保留成绩、挑战、成员与点赞。","Only remove the platform label. Keep scores, challenges, membership and kudos."),
    enable:t("仅从此刻起累计，不补发，挑战和平台标识需另行同意。共享内容为","No backfill. Challenges and platform require separate consent. Shared fields include ")+data.sharing,
    enableChallenge:t("授权后仅累计新活动。共享内容为","Only new activity will count. Shared fields include ")+data.challengeSharing,
    enablePlatform:t("立即向本组显示操作系统名称，不改变成绩累计。","Show the OS now. Existing scores stay unchanged."),
    transfer:t("在线移交管理权限，成功后你仍是成员，退出需单独确认。","Transfer group controls online. You stay a member. Leaving requires separate consent."),
    dissolve:t("所有成员将失去本组排行榜、共同记录与访问权限。无法撤销。","Everyone loses this group’s scores, shared records and access. Irreversible.")+" "+t("共 ","Members ")+(remote?.memberCount??"—"),
    leave:t("仅移除本人在本组的成员身份和个人记录，不影响其他成员。","Remove only my membership and records in this group."),
    discardLeave:t("丢弃失效的退出请求，继续停发。其他待办不变，远端状态仍需核实。","Discard the obsolete request. Sending stays off. Verify remote status separately."),
    remove:t("只断开本机连接，不请求退出或远端删除。服务端记录可能保留，断开后无法自动重试未决请求。建议先撤回。","Remove this connection only. Server membership and records may remain. Pending requests will no longer retry. Withdraw first."),
  };
  useLayoutEffect(()=>{
    if(draft&&!busy&&!valid){setDraft(undefined);setMessage(t("小组范围或状态已变化，原确认已失效。","Group state changed. Review again."))}
  },[valid,busy]);
  async function act(g:Group,op:string){
    if(busy)return;
    setMessage("");
    if(op==="verify"||op.startsWith("retry")){await run({action:"group",groupId:g.id,op,confirmed:true,revision:s.revision});return}
    if(op==="transfer"){
      const fresh=await run({action:"group",groupId:g.id,op:"members",revision:s.revision});
      const target=fresh?.groups?.find(a=>a.id===g.id);
      if(fresh&&target?.privacy.identityVerified&&target.privacy.remote?.owner&&!target.offline)
        setDraft({groupId:g.id,op,revision:fresh.revision,signature:signature(target)});
    }else setDraft({groupId:g.id,op,revision:s.revision,signature:signature(g)});
  }
  async function submit(){
    if(!valid||!draft||!group||busy)return;
    if(draft.op!=="preview"){
      const {groupId,op,member,revision,agree}=draft;
      await run({action:"group",groupId,op,confirmed:true,revision,targetMemberId:member,
        roleVersion:remote?.roleVersion,memberCount:remote?.memberCount,acknowledge:!!agree});
    }
    setDraft(undefined);
  }
  const op=draft?.op??"";
  const requireConsent=op.startsWith("enable")||["disable","leave","transfer","dissolve","remove"].includes(op);
  const restricted=s.paused||!!s.fault||untrusted(s);
  return <>
    <div className="r3-row">
      <strong className="r3-grow">{t("好友榜共享","Group sharing")}</strong>
      {!all&&<button className="btn" onClick={()=>setAll(true)}>{t("全部小组","All groups")}</button>}
      <button className="btn" onClick={()=>onAction({action:"friends"})}>{t("前往好友榜","Open groups")}</button>
    </div>
    <div className="r3-muted">{t("暂停保留已有成绩，撤回须等待服务端回执，无需其他组员确认。核实身份不会恢复共享。应用明细和任务始终留在本机。","Pausing keeps existing scores. Withdrawals require server receipts, never a vote. Verifying membership does not grant access. Apps and tasks stay local.")}</div>
    {!!s.unconfirmedRemovals&&<div className="r3-alert">{t("断开的连接仍有删除未确认，请联系小组管理员。","Some disconnected groups have pending removals. Check with the owner.")}</div>}
    {!groups?<div className="r3-alert">{t("小组状态待核对","Review group state")} <button className="btn" onClick={()=>run({action:"read"})}>{t("刷新","Refresh")}</button></div>:
      !groups.length&&<div className="r3-card">{all?t("暂无小组","No groups"):t("原小组已不可用","Original group unavailable")}</div>}
    {groups?.map(g=>{
      const p=g.privacy,r=p.identityVerified?p.remote:null,member=r&&typeof r.owner==="boolean";
      const whole=p.pending.find(x=>x.kind==="leave")??p.pending.find(x=>x.kind==="disable");
      const ready=member&&!g.offline&&!p.unsaved&&!p.pauseUnsaved&&!p.staleLeave&&!p.pending.length;
      const allow=ready&&!restricted&&!p.sharingPaused&&!p.blocked;
      const status=whole||p.staleLeave?t("我的共享已停止","My sharing stopped"):p.sharingPaused?t("共享已暂停","Sharing paused"):eligible(g,"sharing",s)?t("正在共享","Sharing"):t("已停发","Stopped");
      const button=(op:string,label=labels[op],primary=false)=><button className={"btn"+(primary?" btn-primary":"")} disabled={busy} onClick={()=>act(g,op)}>{label}</button>;
      return <section className="r3-card" key={g.id}>
        <Row title={g.title+" · "+status} detail={[member?r.owner?t("群主","Owner"):t("成员","Member"):t("身份待核实","Verify identity"),r?.memberCount,g.offline&&t("离线","Offline"),g.sharedToday!=null&&t("最近显示 ","Last board ")+g.sharedToday].filter(Boolean).join(" · ")}>
          {g.sharing&&!whole&&!p.sharingPaused&&!p.blocked&&button("pauseSharing")}
          {button("verify")}
        </Row>
        {(!member||p.unsaved||p.staleLeave||p.pauseUnsaved||p.pending.length>0||p.sharingPaused||p.blocked||g.offline||g.sharing!==r?.sharing)&&
        <div className="r3-alert r3-row">
          <span className="r3-grow">{p.pauseUnsaved?t("本次停发，暂停尚未保存","Paused for now, change not saved"):p.unsaved?t("本次已停发，未保存，未提交","Stopped, not saved or submitted"):
            !member?t("先核实身份，失效时可去好友榜找回。","Verify identity first. Recover expired membership in Groups."):
            p.staleLeave?t("角色有变化，退出尚未完成","Role changed. Exit incomplete."):
            whole||p.pending.length?t("等待服务端确认删除","Waiting for server deletion"):
            p.sharingPaused?t("授权与已上传成绩保留，继续后不补发。","Existing scores stay. No backfill."):
            p.blocked?t("需要核对接续状态","Check baseline"):t("请重新核实身份与授权","Recheck identity and permissions")}</span>
          {p.pauseUnsaved?button("pauseSharing",t("重试保存","Retry save"),true):
            p.staleLeave&&member?button("discardLeave"):whole&&member?button(whole.requiresReview?whole.kind:whole.kind==="leave"?"retryLeave":"retryDisable",
              whole.requiresReview?t("查看撤回范围","Review scope"):t("重试撤回","Retry withdrawal"),true):
            (p.sharingPaused||p.blocked)&&ready&&g.sharing&&r?.sharing&&!restricted&&button("resume",labels.resume,true)}
        </div>}
        {scopes.map(([k,disable,enable,retry])=>{
          const task=p.pending.find(i=>i.kind===disable);
          const eligibleNow=eligible(g,k,s);
          const state=whole||task?t("撤回待确认","Pending withdrawal"):eligibleNow?t("可发送","Eligible"):
            !g[k]?t("已关闭","Off"):p.sharingPaused?t("共享已暂停","Sharing paused"):t("已停发","Stopped");
          return <Row key={k} title={names[k]+" · "+state} detail={data[k]+" · "+t("服务端 ","Remote ")+(r?.[k]==null?t("待核对","Unknown"):r[k]?t("已授权","Allowed"):t("已关","Off"))}>
            {!whole&&!p.staleLeave&&(task?member&&button(task.requiresReview?disable:retry,task.requiresReview?t("核对撤回范围","Review scope"):t("重试撤回","Retry")):
              g[k]||r?.[k]?button(disable):allow&&r?.[k]===false&&(k==="sharing"||eligible(g,"sharing",s))&&button(enable,k==="sharing"&&p.withdrawn?t("重新授权基础成绩","Re-authorize scores"):labels[enable],true))}
          </Row>
        })}
        <div className="r3-row">
          {button("preview")}
          <details className="r3-menu"><summary className="btn">{t("更多操作","More")}</summary>
            <div>{ready&&!untrusted(s)&&(r.owner?<>{button("transfer")}{button("dissolve")}</>:button("leave"))}{button("remove")}</div>
          </details>
        </div>
      </section>
    })}
    <section className="r3-card"><Row title={t("个人同步目录","Personal sync folder")} detail={s.folder?t("已开","On"):t("已关","Off")}>
      <button className="btn" onClick={()=>onAction({action:"settings"})}>{t("前往设置","Settings")}</button></Row></section>
    {draft&&valid&&group&&<Confirm title={labels[op]} busy={busy} hide={()=>void onAction({action:"hide"})} t={t}
      cancel={()=>setDraft(undefined)} submit={submit} disabled={(requireConsent&&!draft.agree)||(op==="transfer"&&!group.members?.some(m=>m.id===draft.member))}
      label={op==="preview"?t("关闭","Close"):t("确认","Confirm")} danger={op.startsWith("disable")||["leave","remove","dissolve"].includes(op)}>
      <strong>{group.title}</strong>
      {op==="preview"?<>
        {scopes.map(([k])=>{
          const rows=k==="sharing"?group.scores:group.challengeScores;
          const fields=k==="sharing"?["day","presses","distance"]:["day","topKey","keyCount","keyTotal","altKey","altKeyCount","meters","leftClicks","rightClicks","scrollMeters","scrollNotches"];
          return <div key={k}><strong>{names[k]}</strong>
            {!eligible(group,k,s)?t(" · 不发送"," · Not sent"):k==="sharePlatform"?" · Windows":rows?.length?rows.map((entry,i)=>
              <p key={i}>{fields.filter(f=>entry[f]!=null).map(f=>f+" "+entry[f]).join(" · ")}</p>):t(" · 暂无待发成绩"," · No scores queued")}</div>
        })}
        <p>{t("可发送不代表已送达，双人赛须逐局同意。","Eligibility is not a receipt. Pair games require consent per match.")}</p>
      </>:<>
        <p>{body[op]}</p>
        {(op.startsWith("disable")||op==="leave")&&<p>{t("本机先停发，已在途的请求可能送达，仅匹配回执能确认完成。其他小组和本机历史保留。","Sending stops locally first. In-flight requests may arrive. Wait for the matching receipt. Other groups and local history stay.")}</p>}
        {op==="transfer"&&<select aria-label={labels.transfer} value={draft.member??""} onChange={e=>setDraft({...draft,member:e.target.value,agree:false})}>
          <option value="">{t("选择新群主","Select owner")}</option>{group.members?.map(m=><option key={m.id} value={m.id}>{m.nickname}</option>)}</select>}
        {requireConsent&&<label><input type="checkbox" checked={!!draft.agree} onChange={e=>setDraft({...draft,agree:e.target.checked})}/>{t("已核对小组、范围并同意以上操作","I checked the group and scope and agree to proceed")}</label>}
      </>}
    </Confirm>}
    {message&&<div role="alert" className="r3-alert">{message}</div>}
  </>
}
