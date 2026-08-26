'use client';

import { FormEvent, forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import { analyzeActivity } from './lib/activity-analysis';
import type { Activity, CoachingAnalysis as Analysis, DashboardData as Data, RiderProfile as Profile } from './lib/cadence-repository';
import { canonicalSyntheticData, createBrowserCadenceRepository } from './lib/synthetic-cadence-repository';
import { summarizeWeek } from './lib/training';
import { createCadenceServices } from './lib/cadence-services';
import { registerCadenceTools } from './lib/webmcp-tools';
import type { LegFeel, WorkoutDecision } from './lib/workout-decision';

type IconName = 'home'|'activity'|'insights'|'plan'|'profile'|'add'|'sync'|'check'|'bolt'|'wave'|'arrow'|'more'|'close';

function Icon({name,size=16}:{name:IconName;size?:number}) {
  const paths:Record<IconName,React.ReactNode> = {
    home:<><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5M9.5 21v-7h5v7"/></>,
    activity:<><path d="M4 17 10 11l4 4 6-8"/><path d="M14 7h6v6"/></>,
    insights:<><path d="M4 14c2.2 0 2.2-4 4.4-4s2.2 7 4.4 7 2.2-10 4.4-10S19.4 11 22 11"/></>,
    plan:<><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4m8-4v4M4 10h16m-12 4h3m2 0h3"/></>,
    profile:<><circle cx="12" cy="8" r="3.5"/><path d="M5 21a7 7 0 0 1 14 0"/></>,
    add:<path d="M12 5v14M5 12h14"/>,
    sync:<><path d="M20 7v5h-5M4 17v-5h5"/><path d="M18.5 9A7 7 0 0 0 6.8 6.3L4 9m16 6-2.8 2.7A7 7 0 0 1 5.5 15"/></>,
    check:<path d="m5 12 4 4L19 6"/>,
    bolt:<path d="m13 2-8 12h7l-1 8 8-12h-7z"/>,
    wave:<path d="M3 13c2 0 2-5 4-5s2 8 4 8 2-11 4-11 2 8 4 8 2-4 3-4"/>,
    arrow:<><path d="M5 12h14"/><path d="m14 7 5 5-5 5"/></>,
    more:<><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none"/></>,
    close:<><path d="M6 6l12 12M18 6 6 18"/></>,
  };
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const fallback = canonicalSyntheticData;

const formatMinutes = (minutes:number) => minutes >= 60 ? `${Math.floor(minutes/60)}h ${minutes%60}m` : `${minutes}m`;
const formatTsb = (value:number) => `${value > 0 ? '+' : ''}${value}`;
const localDateValue = () => {
  const now = new Date();
  return new Date(now.getTime()-now.getTimezoneOffset()*60_000).toISOString().slice(0,10);
};

export default function Dashboard() {
  const [data,setData] = useState<Data>(fallback);
  const [modal,setModal] = useState<'profile'|'activity'|'activity-analysis'|'analysis'|'workout'|null>(null);
  const [selectedActivity,setSelectedActivity] = useState<Activity|null>(null);
  const [toast,setToast] = useState('');
  const [profile,setProfile] = useState<Profile>(fallback.profile);
  const [loading,setLoading] = useState(true);
  const [activeSection,setActiveSection] = useState('today');
  const [visiblePreviewId,setVisiblePreviewId] = useState<string|undefined>();
  const visiblePreviewRef = useRef<string|undefined>(undefined);
  const [decisionError,setDecisionError] = useState('');
  const [decisionBusy,setDecisionBusy] = useState(false);
  const decisionRef = useRef<HTMLElement|null>(null);

  const refresh = () => {
    const next=createBrowserCadenceRepository().getDashboard();
    setData(next);
    setProfile(next.profile);
    setLoading(false);
  };
  const showToast=(message:string)=>{setToast(message);window.setTimeout(()=>setToast(''),2600)};
  useEffect(()=>{
    const refreshTimer=window.setTimeout(refresh,0);
    return ()=>window.clearTimeout(refreshTimer);
  },[]);
  useEffect(()=>{visiblePreviewRef.current=visiblePreviewId},[visiblePreviewId]);
  useEffect(()=>{
    if(!document.modelContext?.registerTool)return;
    let disposed=false;
    let unregister:(()=>void)|undefined;
    const services=createCadenceServices(createBrowserCadenceRepository(),{
      visiblePreviewId:()=>visiblePreviewRef.current,
      showDecision:(previewId)=>{setVisiblePreviewId(previewId);window.setTimeout(()=>decisionRef.current?.focus(),0)},
      showActivity:(activityId)=>{const current=createBrowserCadenceRepository().getDashboard();const found=current.activities.find(item=>item.id===activityId);if(found){setSelectedActivity(found);setModal('activity-analysis')}},
      changed:(next)=>setData(next),
      failed:(message)=>setDecisionError(message),
    });
    registerCadenceTools(document.modelContext,services).then((cleanup)=>{if(disposed)cleanup();else unregister=cleanup}).catch((error)=>setDecisionError(error instanceof Error?error.message:'Site tools could not be registered.'));
    return()=>{disposed=true;unregister?.()};
  },[]);
  useEffect(()=>{
    const updateActiveSection=()=>setActiveSection(window.location.hash.slice(1)||'today');
    updateActiveSection();
    window.addEventListener('hashchange',updateActiveSection);
    return ()=>window.removeEventListener('hashchange',updateActiveSection);
  },[]);
  useEffect(()=>{
    if(!modal)return;
    const onKeyDown=(event:KeyboardEvent)=>{if(event.key==='Escape')setModal(null)};
    const previousOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    window.addEventListener('keydown',onKeyDown);
    return ()=>{document.body.style.overflow=previousOverflow;window.removeEventListener('keydown',onKeyDown)};
  },[modal]);
  const analysis = data.analyses[0] || fallback.analyses[0];
  const recoveryDay = analysis.recommendation.startsWith('Recovery');
  const scenarioDate = data.readiness.updated_at.slice(0,10);
  const week = useMemo(()=>summarizeWeek(data.activities,scenarioDate),[data.activities,scenarioDate]);
  const weeklyLoad = week.totalLoad;
  const maxDailyLoad = Math.max(...week.dailyLoads, 1);
  const todayIndex = (new Date(`${scenarioDate}T12:00:00Z`).getUTCDay()+6)%7;
  const displayDate = new Date(`${scenarioDate}T12:00:00Z`).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',timeZone:'UTC'}).toUpperCase();

  function saveProfile(e:FormEvent){e.preventDefault();setData(createBrowserCadenceRepository().updateProfile(profile));setModal(null);showToast('Synthetic rider profile saved in this browser');}
  function addActivity(e:FormEvent<HTMLFormElement>){e.preventDefault();const body=Object.fromEntries(new FormData(e.currentTarget));const next=createBrowserCadenceRepository().addActivity({sport:String(body.sport||'cycling'),title:String(body.title||'Activity'),activity_date:String(body.activity_date||localDateValue()),duration_minutes:Number(body.duration_minutes)||0,training_load:Number(body.training_load)||0,distance_km:null,avg_power:null,notes:String(body.notes||'')});setData(next);setModal(null);showToast('Demo activity saved in this browser');}
  function submitFeedback(answer:'yes'|'not-yet'){setData(createBrowserCadenceRepository().saveFeedback(analysis.id,answer));showToast('Thanks — demo feedback was saved locally.');}
  function resetDemo(){const next=createBrowserCadenceRepository().reset();setData(next);setProfile(next.profile);setVisiblePreviewId(undefined);setDecisionError('');setModal(null);showToast('Synthetic demo reset');}
  const openActivity = (activity:Activity) => { setSelectedActivity(activity); setModal('activity-analysis'); };
  const services=()=>createCadenceServices(createBrowserCadenceRepository(),{
    visiblePreviewId:()=>visiblePreviewRef.current,
    showDecision:(previewId)=>{visiblePreviewRef.current=previewId;setVisiblePreviewId(previewId);window.setTimeout(()=>decisionRef.current?.focus(),0)},
    changed:(next)=>setData(next),
  });
  const runDecision=(operation:()=>unknown,success:string)=>{setDecisionBusy(true);setDecisionError('');try{operation();showToast(success)}catch(error){setDecisionError(error instanceof Error?error.message:'The decision could not be updated.')}finally{setDecisionBusy(false)}};
  function previewDecision(constraints:{availableMinutes:number;legFeel:LegFeel;preserveProtectedSession:boolean}){runDecision(()=>services().previewWorkoutAdjustment(constraints),'Proposal staged for review');}
  function authorizeDecision(previewId:string){runDecision(()=>services().authorizeWorkoutAdjustment(previewId),'Exact proposal authorized');}
  function applyDecision(previewId:string){runDecision(()=>services().applyWorkoutAdjustment(previewId),'Workout adjustment applied');}
  function discardDecision(previewId:string,disposition:'keep_original'|'reject'){runDecision(()=>services().discardWorkoutAdjustment(previewId,'human',disposition),disposition==='keep_original'?'Original workout kept':'Proposal rejected');}

  return <main className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">C</span><span>Cadence</span></div>
      <nav className="nav" aria-label="Main navigation"><a className={activeSection==='today'?'active':''} href="#today"><span><Icon name="home"/></span> Today</a><a href="/studio"><span><Icon name="wave"/></span> Workout Studio</a><a className={activeSection==='activities'?'active':''} href="#activities"><span><Icon name="activity"/></span> Activities</a><a className={activeSection==='insights'?'active':''} href="#insights"><span><Icon name="insights"/></span> Insights</a><a className={activeSection==='plan'?'active':''} href="#plan"><span><Icon name="plan"/></span> Training plan</a></nav>
      <div className="sidebar-bottom"><button className="profile-link" onClick={()=>setModal('profile')}><span><Icon name="profile"/></span> Rider profile</button><div className="rider-chip"><span className="avatar">{data.profile.name.slice(0,2).toUpperCase()}</span><div><strong>{data.profile.name}</strong><small>FTP {data.profile.ftp} W</small></div><span className="dots"><Icon name="more"/></span></div></div>
    </aside>

    <section className="content">
      <header className="topbar"><div><span className="eyebrow">{displayDate}</span><h1>Good morning, {data.profile.name}.</h1></div><div className="top-actions"><span className="demo-badge"><Icon name="check"/> Synthetic challenge demo</span><button className="add-button" onClick={()=>setModal('activity')} aria-label="Add demo activity"><Icon name="add"/> <span>Add activity</span></button><button className="reset-button" onClick={resetDemo}>Reset demo</button></div></header>
      <section className="readiness" id="today"><div className="readiness-copy"><span className="section-label"><i className="status-dot"/> TODAY&apos;S READINESS · SYNTHETIC</span><h2>{recoveryDay?'You’re ready to absorb.':'You’re ready to build.'}</h2><p>{recoveryDay?analysis.narrative:data.readiness.rationale}</p><div className="recommendation" id="plan"><div className="workout-icon"><Icon name="wave" size={20}/></div><div><span className="mini-label">TODAY&apos;S WORKOUT · {data.today_workout.duration_minutes} MIN</span><h3>{data.today_workout.name}</h3><p>Protected: {data.protected_sessions[0].day} · {data.protected_sessions[0].name} · {formatMinutes(data.protected_sessions[0].duration_minutes)}</p></div><div className="workout-entry-actions"><a className="studio-launch" href="/studio">Open Studio <Icon name="arrow"/></a><button className="start-button" onClick={()=>setModal(recoveryDay?'analysis':'workout')}>{recoveryDay?'Guidance':'View'} <Icon name="arrow"/></button></div></div></div><div className="score-card"><div className="score-ring" style={{background:`conic-gradient(var(--green) 0 ${data.readiness.score}%,#edf0eb ${data.readiness.score}%)`}}><div><strong>{data.readiness.score}</strong><span>MODERATE</span></div></div><div className="score-metrics"><div className="score-row"><span>Readiness</span><b>{data.readiness.recovery_status}</b><i className="positive">{data.readiness.score}/100</i></div><div className="score-row"><span>TSB · Form</span><b>{data.readiness.form_status}</b><i>{formatTsb(data.readiness.tsb)}</i></div><div className="score-row"><span>Context</span><b>Fictional</b><i>v1</i></div></div><div className="demo-source"><Icon name="check"/><span><b>Resettable synthetic rider</b><small>Stored only in this browser · not medical guidance</small></span></div></div></section>

      <DecisionWorkspace ref={decisionRef} decision={data.workout_decision} visiblePreviewId={visiblePreviewId} error={decisionError} busy={decisionBusy} onPreview={previewDecision} onAuthorize={authorizeDecision} onApply={applyDecision} onDiscard={discardDecision}/>

      <section className="dashboard-grid"><article className="panel weekly" id="insights"><div className="panel-heading"><div><span className="section-label">THIS WEEK</span><h2>Training balance</h2></div><button className="text-button" onClick={()=>setModal('analysis')}>Full analysis <Icon name="arrow" size={14}/></button></div><div className="week-summary"><div className="load-number"><strong>{weeklyLoad}</strong><span>LOAD</span><small>of 350 target</small></div><div className="bars" aria-label="Weekly training load chart">{week.dailyLoads.map((load,i)=><div className="bar-item" key={i}><span className={i===todayIndex?'bar today':'bar'} style={{height:`${load ? Math.max(12,Math.round(load/maxDailyLoad*82)) : 0}%`}}/><small>{['M','T','W','T','F','S','S'][i]}</small></div>)}</div></div><p className="week-note"><b>{weeklyLoad >= 210 ? 'Absorb the work.' : 'Building steadily.'}</b> {week.activityCount} {week.activityCount===1?'activity has':'activities have'} contributed {weeklyLoad} load since Monday. Use the daily bars to place the next hard session after enough recovery.</p></article>
      <article className="panel coach-note"><div className="note-top"><span className="coach-avatar">C</span><div><span className="section-label">COACH&apos;S NOTE</span><h2>{analysis.title}</h2></div></div><p>{analysis.narrative}</p><div className="lesson"><span>LEARN THIS · {analysis.lesson_title}</span><p>{analysis.lesson_body}</p></div><button className="text-button" onClick={()=>setModal('analysis')}>Continue the narrative <Icon name="arrow" size={14}/></button></article></section>

      <section className="memory-strip"><div><span className="section-label">COACHING MEMORY</span><h2>Your coach is learning how you respond.</h2></div><p>{data.memories[0]?.insight || 'Patterns will appear as your activity history grows.'}</p><span className="confidence">{data.memories[0]?.confidence || 0}% confidence · {data.memories[0]?.evidence_count || 0} observations</span></section>

      <section className="activity-section" id="activities"><div className="panel-heading"><div><span className="section-label">RECENT · SYNTHETIC</span><h2>Activity timeline</h2></div><button className="text-button" onClick={()=>setModal('activity')}>Add demo activity <Icon name="add" size={14}/></button></div><div className="activity-list">{data.activities.length?data.activities.slice(0,5).map((activity)=><button className="activity" type="button" key={activity.id} onClick={()=>openActivity(activity)} aria-label={`Analyze ${activity.title}`}><time><b>{activity.activity_date.slice(-2)}</b><span>{new Date(activity.activity_date+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'}).toUpperCase()}</span></time><span className={`activity-mark ${activity.sport==='cycling'?'steady':'easy'}`}><Icon name={activity.sport==='cycling'?'wave':'activity'} size={15}/></span><span className="activity-name"><strong>{activity.title}</strong><small>{activity.sport==='cycling'?'Cycling':'Supporting activity'} · {activity.source==='synthetic'?'Synthetic':'Demo edit'}</small></span><span className="activity-metric"><small>TIME</small><strong>{formatMinutes(activity.duration_minutes)}</strong></span><span className="activity-metric"><small>LOAD</small><strong>{activity.training_load}</strong></span><span className="activity-arrow" aria-hidden="true"><Icon name="arrow" size={16}/></span></button>):<div className="activity-empty"><span className="activity-mark"><Icon name="activity"/></span><div><strong>Your demo timeline is ready.</strong><p>Add a local activity or reset the synthetic scenario.</p></div><button className="add-button" onClick={()=>setModal('activity')}><Icon name="add"/> <span>Add activity</span></button></div>}</div></section>
      <section className="decision-activity" aria-labelledby="decision-activity-heading"><div><span className="section-label">SHARED ACTIVITY</span><h2 id="decision-activity-heading">Recent decision events</h2></div>{data.activity_log.length?<ol>{data.activity_log.slice(0,5).map(item=><li key={item.id}><span className={`actor ${item.actor}`}>{item.actor==='site_tool'?'SITE TOOL':'HUMAN UI'}</span><p>{item.summary}</p><time>{new Date(item.timestamp).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}</time></li>)}</ol>:<p className="empty-log">Preview a workout manually or ask an agent to use Cadence’s site tools. Both appear here.</p>}</section>
      {loading && <span className="loading-note" role="status"><Icon name="sync"/> Updating your coaching view…</span>}
    </section>

    {modal && <div className="modal-backdrop" role="presentation" onMouseDown={()=>setModal(null)}><section className="modal" role="dialog" aria-modal="true" onMouseDown={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setModal(null)} aria-label="Close"><Icon name="close"/></button>{modal==='profile'&&<ProfileForm profile={profile} setProfile={setProfile} onSubmit={saveProfile}/>} {modal==='activity'&&<ActivityForm onSubmit={addActivity}/>} {modal==='activity-analysis'&&selectedActivity&&<ActivityAnalysisView activity={selectedActivity} data={data}/>} {modal==='analysis'&&<AnalysisView data={data} analysis={analysis} onFeedback={submitFeedback}/>} {modal==='workout'&&<WorkoutView ftp={data.profile.ftp} recommendation={analysis.recommendation} onDone={()=>setModal(null)}/>}</section></div>}
    {toast&&<div className="toast" role="status"><Icon name="check"/> {toast}</div>}
  </main>;
}

const DecisionWorkspace = forwardRef<HTMLElement,{
  decision:WorkoutDecision|null;visiblePreviewId?:string;error:string;busy:boolean;
  onPreview:(constraints:{availableMinutes:number;legFeel:LegFeel;preserveProtectedSession:boolean})=>void;
  onAuthorize:(previewId:string)=>void;onApply:(previewId:string)=>void;onDiscard:(previewId:string,disposition:'keep_original'|'reject')=>void;
}>(function DecisionWorkspace({decision,visiblePreviewId,error,busy,onPreview,onAuthorize,onApply,onDiscard},ref){
  const [availableMinutes,setAvailableMinutes]=useState(45);
  const [legFeel,setLegFeel]=useState<LegFeel>('heavy');
  const [preserveProtectedSession,setPreserveProtectedSession]=useState(true);
  const visible=decision&&decision.previewId===visiblePreviewId;
  const active=visible&&['awaiting_review','authorized'].includes(decision.status);
  const submit=(event:FormEvent)=>{event.preventDefault();onPreview({availableMinutes,legFeel,preserveProtectedSession})};
  const label=(value:string)=>value.replaceAll('_',' ');
  return <section className={`decision-workspace ${decision?'has-decision':''}`} id="decision" ref={ref} tabIndex={-1} aria-labelledby="decision-heading">
    <div className="decision-header"><div><span className="section-label">WORKOUT DECISION · SHARED ARTIFACT</span><h2 id="decision-heading">Review the work. Protect the week.</h2><p>Cadence stages one bounded change. The current workout stays in place until you authorize and apply the exact preview.</p></div>{decision&&<span className={`decision-status ${decision.status}`}>{label(decision.status)}</span>}</div>
    <form className="constraint-bar" onSubmit={submit} aria-label="Workout adjustment constraints">
      <label><span>AVAILABLE TIME</span><div className="input-suffix"><input aria-label="Available minutes" type="number" min="20" max="240" step="1" value={availableMinutes} onChange={event=>setAvailableMinutes(Number(event.target.value))}/><i>MIN</i></div></label>
      <label><span>LEG FEEL</span><select value={legFeel} onChange={event=>setLegFeel(event.target.value as LegFeel)}><option value="good">Good</option><option value="normal">Normal</option><option value="heavy">Heavy</option><option value="very_heavy">Very heavy</option></select></label>
      <label className="protect-toggle"><input type="checkbox" checked={preserveProtectedSession} onChange={event=>setPreserveProtectedSession(event.target.checked)}/><span><b>Protect Saturday</b><small>Preserve the long ride</small></span></label>
      <button className="preview-button" type="submit" disabled={busy}>{decision?'Preview revised plan':'Preview adjustment'} <Icon name="arrow"/></button>
    </form>
    {error&&<p className="decision-error" role="alert">{error} <span>Nothing was changed; revise the inputs or create a fresh preview.</span></p>}
    {!decision&&<div className="decision-empty"><span className="decision-line"/><p>Start with the demonstration constraints above, or let an agent inspect the structured training context first.</p><span className="decision-line"/></div>}
    {decision&&<>
      <div className="comparison" aria-label="Original and proposed workout comparison">
        <WorkoutCard title="ORIGINAL · CURRENT" workout={decision.original}/>
        <div className="comparison-arrow"><Icon name="arrow" size={19}/></div>
        <WorkoutCard title="PROPOSED · NOT APPLIED" workout={decision.proposed} proposed/>
      </div>
      <div className="decision-detail-grid"><div><span className="detail-title">WHAT CHANGES</span><ul>{decision.changes.map(change=><li key={change}>{change}</li>)}</ul></div><div><span className="detail-title">WHY CADENCE CHOSE IT</span><ul>{decision.rationale.map(reason=><li key={reason}>{reason}</li>)}</ul></div><div><span className="detail-title">EVIDENCE USED</span><ul>{decision.evidence.map(item=><li key={item}>{item}</li>)}</ul></div></div>
      <div className={`protected-impact ${decision.protectedSessionImpact}`}><Icon name="check"/><div><span>{decision.protectedSessionImpact==='preserved'?'SATURDAY REMAINS PROTECTED':'PROTECTION NOT REQUESTED'}</span><p>{decision.protectedSessionImpact==='preserved'?'Lower duration and training cost preserve recovery space before the North Ridge endurance ride.':'This preview does not promise to preserve the upcoming priority session.'}</p></div></div>
      <div className="decision-actions"><div><small>Preview <code>{decision.previewId}</code> · expires {new Date(decision.expiresAt).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}</small></div>{active&&<><button className="reject-link" type="button" onClick={()=>onDiscard(decision.previewId,'reject')} disabled={busy}>Reject proposal</button><button className="reject-button" type="button" onClick={()=>onDiscard(decision.previewId,'keep_original')} disabled={busy}>Keep original</button>{decision.status==='awaiting_review'?<button className="authorize-button" type="button" onClick={()=>onAuthorize(decision.previewId)} disabled={busy}>Authorize exact proposal</button>:<button className="apply-button" type="button" onClick={()=>onApply(decision.previewId)} disabled={busy}>Apply authorized proposal <Icon name="arrow"/></button>}</>}</div>
      {decision.status==='authorized'&&<p className="authorization-note"><Icon name="check"/> Human authorization recorded. The exact preview may now be applied by the UI or a site tool.</p>}
      {decision.status==='applied'&&<p className="authorization-note applied"><Icon name="check"/> Applied and persisted in this browser. Reload to verify the workout remains current.</p>}
      {decision.status==='rejected'&&<p className="authorization-note rejected">Proposal rejected. Today’s original workout remains unchanged.</p>}
    </>}
  </section>;
});

function WorkoutCard({title,workout,proposed=false}:{title:string;workout:WorkoutDecision['original'];proposed?:boolean}){
  return <article className={`workout-card ${proposed?'proposed':''}`}><span>{title}</span><div className="workout-duration"><strong>{workout.duration_minutes}</strong><small>MIN</small></div><h3>{workout.name}</h3><p>{workout.intervals??'3 × 12 min · 5 min easy between'}</p><dl><div><dt>INTENSITY</dt><dd>{workout.intensity_band.replaceAll('_',' ')}</dd></div><div><dt>TRAINING COST</dt><dd>{workout.training_cost.replaceAll('_',' ')}</dd></div>{workout.target_power_watts&&<div><dt>POWER</dt><dd>{workout.target_power_watts.minimum}–{workout.target_power_watts.maximum} W</dd></div>}</dl></article>;
}

function ProfileForm({profile,setProfile,onSubmit}:{profile:Profile;setProfile:(p:Profile)=>void;onSubmit:(e:FormEvent)=>void}){return <form onSubmit={onSubmit}><span className="section-label">RIDER PROFILE</span><h2>Make the coaching yours.</h2><p className="modal-intro">Your profile shapes workout intensity, load targets, and the way your coach interprets each ride.</p><div className="form-grid"><label>Name<input value={profile.name} onChange={e=>setProfile({...profile,name:e.target.value})}/></label><label>Age<input type="number" value={profile.age} onChange={e=>setProfile({...profile,age:+e.target.value})}/></label><label>Current FTP (watts)<input type="number" value={profile.ftp} onChange={e=>setProfile({...profile,ftp:+e.target.value})}/></label><label>Weekly time (hours)<input type="number" value={profile.weekly_hours} onChange={e=>setProfile({...profile,weekly_hours:+e.target.value})}/></label><label className="wide">Primary goal<textarea value={profile.goal} onChange={e=>setProfile({...profile,goal:e.target.value})}/></label></div><button className="primary-action" type="submit">Save profile</button></form>}
function ActivityForm({onSubmit}:{onSubmit:(e:FormEvent<HTMLFormElement>)=>void}){return <form onSubmit={onSubmit}><span className="section-label">SYNTHETIC DEMO HISTORY</span><h2>Add supporting data.</h2><p className="modal-intro">This optional demo edit stays in this browser. Reset restores the canonical fictional activity history.</p><div className="form-grid"><label>Activity type<select name="sport"><option value="cycling">Cycling</option><option value="strength">Strength</option><option value="walking">Walking</option><option value="running">Running</option><option value="recovery">Recovery session</option></select></label><label>Date<input name="activity_date" type="date" defaultValue={localDateValue()}/></label><label className="wide">Title<input name="title" placeholder="Morning recovery walk" required/></label><label>Duration (minutes)<input name="duration_minutes" type="number" min="0" defaultValue="45"/></label><label>Training load<input name="training_load" type="number" min="0" defaultValue="10"/></label><label className="wide">Notes<textarea name="notes" placeholder="Fictional demo note"/></label></div><button className="primary-action" type="submit">Save demo activity</button></form>}
function ActivityAnalysisView({activity,data}:{activity:Activity;data:Data}) {
  const result=analyzeActivity(activity,data.profile.ftp);
  const date=new Date(activity.activity_date+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
  const week=summarizeWeek(data.activities,activity.activity_date);
  const metrics = [
    ['TIME',formatMinutes(activity.duration_minutes)],
    ['LOAD',String(activity.training_load)],
    activity.distance_km!=null?['DISTANCE',`${activity.distance_km} km`]:null,
    activity.avg_power!=null?['AVG POWER',`${activity.avg_power} W`]:null,
    activity.normalized_power!=null?['NORMALIZED',`${activity.normalized_power} W`]:null,
    activity.avg_heart_rate!=null?['AVG HR',`${activity.avg_heart_rate} bpm`]:null,
    activity.avg_cadence!=null?['CADENCE',`${activity.avg_cadence} rpm`]:null,
    activity.elevation_m!=null?['CLIMBING',`${activity.elevation_m} m`]:null,
    activity.calories!=null?['ENERGY',`${activity.calories} kcal`]:null,
  ].filter(Boolean) as [string,string][];
  return <div className="activity-analysis"><span className="section-label">ACTIVITY ANALYSIS · {activity.source.toUpperCase()}</span><h2>{activity.title}</h2><p className="modal-intro">{date} · {activity.sport==='cycling'?'Cycling':'Supporting activity'}</p><div className="activity-evidence">{metrics.map(([label,value])=><div key={label}><span>{label}</span><b>{value}</b></div>)}</div><h3>Coach&apos;s read</h3><p className="lead">{result.verdict}</p><p>{result.detail}</p><h3>How it fits</h3><p>This activity sits in a week with {week.activityCount} {week.activityCount===1?'session':'sessions'} and {week.totalLoad} total load.{activity.training_load>0?` Its load density was ${result.loadDensity} per hour.`:' It adds context without inflating the training-load chart.'}</p>{activity.notes&&<div className="lesson"><span>RECORDED DETAIL</span><p>{activity.notes}</p></div>}</div>;
}
function AnalysisView({data,analysis,onFeedback}:{data:Data;analysis:Analysis;onFeedback:(answer:'yes'|'not-yet')=>void}){const week=summarizeWeek(data.activities);return <div className="narrative"><span className="section-label">SYNTHETIC COACHING NARRATIVE · DAILY</span><h2>{analysis.title}</h2><p className="lead">{analysis.narrative}</p><h3>What I&apos;m seeing</h3><p>{week.activityCount} {week.activityCount===1?'activity has':'activities have'} contributed {week.totalLoad} load since Monday. The recommendation balances that fictional work with Maya&apos;s bounded profile and protected Saturday ride.</p><h3>What to do next</h3><p>{analysis.recommendation}. Keep the effort controlled and use perceived leg feel as a planning constraint. This demonstration is not medical guidance.</p><div className="lesson"><span>LEARN THIS · {analysis.lesson_title}</span><p>{analysis.lesson_body}</p></div><div className="narrative-footer"><span>Built from {data.activities.length} synthetic activities</span><span className="feedback">Was this useful? <button onClick={()=>onFeedback('yes')}>Yes</button><button onClick={()=>onFeedback('not-yet')}>Not yet</button></span></div></div>}
function WorkoutView({ftp,recommendation,onDone}:{ftp:number;recommendation:string;onDone:()=>void}){const recovery=recommendation.startsWith('Recovery');const aerobic=recommendation.startsWith('Aerobic');return <div><span className="section-label">TODAY&apos;S WORKOUT</span><h2>{recommendation}</h2><p className="modal-intro">Structured around your {ftp} W FTP and today&apos;s coaching recommendation</p><ol className="steps">{recovery?<><li><b>10 min</b><span>Easy warm-up below {Math.round(ftp*.55)} W</span></li><li><b>20–30 min</b><span>Conversational spinning below {Math.round(ftp*.6)} W</span></li><li><b>5 min</b><span>Very easy cool-down</span></li></>:aerobic?<><li><b>10 min</b><span>Progressive warm-up to {Math.round(ftp*.65)} W</span></li><li><b>40–55 min</b><span>{Math.round(ftp*.65)}–{Math.round(ftp*.75)} W · smooth and conversational</span></li><li><b>10 min</b><span>Easy cool-down</span></li></>:<><li><b>15 min</b><span>Progressive warm-up to {Math.round(ftp*.7)} W</span></li><li><b>3 × 12 min</b><span>{Math.round(ftp*.88)}–{Math.round(ftp*.92)} W · 5 min easy between</span></li><li><b>10 min</b><span>Easy cool-down, light pressure on the pedals</span></li></>}</ol><div className="lesson"><span>EXECUTION CUE</span><p>{recovery?'Keep breathing conversational and finish fresher than you started.':aerobic?'Hold steady pressure and resist turning the final third into a threshold test.':'Let the first two minutes of each interval feel almost too easy. Aim for even power and repeatable form.'}</p></div><button className="primary-action" onClick={onDone}>Close workout</button></div>}
