'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, Compass, MapPin } from 'lucide-react';
import type { IslandSubject, LabGroup, LearningIsland, LearningUnit } from '@/lib/islands/types';
import { IslandProgress } from '@/components/curriculum/progress';
import { mapToneProps } from '@/lib/world/tones';
import { useProgress } from '@/components/curriculum/use-progress';
import { statusOf } from '@/lib/progress';
import styles from './islands.module.css';
import status from './island-status.module.css';

export function LearningNavigation({islands,selectedId,onSelect,listMode,more,summary,subject,onSubject}:{
  islands:LearningIsland[];selectedId:string|null;onSelect:(id:string)=>void;listMode:boolean;
  /** R6: what sits below the island list, before the footer (the home page's other regions). */
  more?:React.ReactNode;
  /** Home map: what the whole world holds, shown in place of the number of islands listed. */
  summary?:string;
  /** World Redesign P1: the subject opened on the chosen island, and how to open another (null: back to the island). */
  subject?:IslandSubject|null;onSubject?:(id:string|null)=>void;
}) {
  const selected=islands.find(i=>i.id===selectedId),choices=islands.filter(i=>!i.region);
  // Home map, a place in focus: its own panel over the map holds its lessons, so here are only where one is and the ways on.
  const beside=Boolean(summary)&&!listMode&&selected;
  return <div className={listMode?styles.listNavigation:styles.sideNavigation}>
    <div className={styles.navigationHeading}><Compass size={17}/><span>{listMode?'選擇你的學習目的地':'航行指南'}</span>{!summary&&<small>{String(choices.length).padStart(2,'0')} ISLANDS</small>}</div>
    {summary&&!beside&&<p className={styles.navigationSummary}>{summary}</p>}
    {beside&&<section {...mapToneProps(beside.id)} className={styles.current} aria-live="polite" aria-label={`${beside.name}教材入口`}>
      <small>目前所在</small><h2>{beside.name}</h2>{beside.region?<IslandProgress name="我的進度" lessonIds={beside.subjects?.flatMap(s=>lessonsOf(s.units).map(l=>l.id))??[]} tone={beside.id}/>:<small>{beside.landmark}</small>}
    </section>}
    {beside&&<div className={styles.switches}><h3 id="switch-region">切換群島</h3>
      <div className={`${styles.islandChoices} ${styles.compactChoices}`} role="group" aria-labelledby="switch-region">{islands.filter(i=>i.region).map(i=><button type="button" key={i.id}
        className={`${styles.choice} ${selectedId===i.id?styles.choiceSelected:''}`} aria-pressed={selectedId===i.id} data-region-choice={i.id} onClick={()=>onSelect(i.id)}>
        <span {...mapToneProps(i.id)} className={`${styles.statusDot} ${status.subjectDot}`} aria-hidden/><span><strong>{i.name}</strong></span>{selectedId===i.id?<Check size={15} aria-hidden/>:<ArrowRight size={15} aria-hidden/>}
      </button>)}</div>
      <h3>切換島嶼</h3></div>}
    <div className={`${styles.islandChoices}${beside?` ${styles.compactChoices}`:''}`} role="group" aria-label="選擇學習島嶼">
      {choices.map((island,index)=><button type="button" key={island.id}
        className={`${styles.choice} ${selectedId===island.id?styles.choiceSelected:''}`}
        aria-pressed={selectedId===island.id} data-island-choice={island.id} onClick={()=>onSelect(island.id)}>
        <span className={styles.choiceNumber} style={{color:`color-mix(in srgb, ${island.accent} 60%, var(--text))`}}>0{index+1}</span>
        <span><strong>{island.name}</strong><small>{island.planned?<><em className={status.plannedTag}>規劃中</em> 預計 {island.planned.lessonCount} 堂</>:island.units?`${island.units.reduce((n,u)=>n+u.lessons.length,0)} 堂課 · ${island.units.length} 個科目`:island.labGroups?`${island.lessons.length} 個互動實驗`:island.lessons.length?`${island.lessons.length} 份現有教材`:'學習起點 · 導覽入口'}{island.place&&` · ${island.place.short}`}</small></span><ArrowRight size={15}/>
      </button>)}
    </div>
    {/* R6: with no island chosen, the other regions come before the welcome; once one is, after its details. */}
    {!selected&&more}
    {beside?null:!selected?<div className={styles.welcome}><span className={styles.welcomeIcon}><MapPin size={23}/></span><h2>從好奇心，開始航行。</h2><p>選一座島，認識它的主題，再進入教材動手實驗。</p><div className={styles.guide}><span>01</span> 選擇島嶼 <span>02</span> 探索教材 <span>03</span> 動手實驗</div></div>:
      <section className={styles.detail} aria-live="polite" aria-label={`${selected.name}教材入口`}>
        <span className={styles.detailEyebrow}>{selected.englishName}</span>
        <h2>{selected.name}</h2><p>{selected.description}</p>
        <span className={styles.landmark}>{selected.landmark}</span>
        {/* With subjects or labs, they open in their own panel over the map (hex-world-explorer); the list keeps only the islands. */}
        {/* M3.1: a planned island shows what it will teach, never a link to a lesson that does not exist. */}
        {/* P8.2 (D4): its outline (topics only) is on the region's 2D overview; that is the one link a planned island has. */}
        {selected.planned?<><p className={status.plannedNote} role="note"><em className={status.plannedTag}>規劃中</em>預計 {selected.planned.lessonCount} 堂，尚未開放課程</p>
          {selected.outlineHref&&<Link className={status.plannedOutline} href={selected.outlineHref}>查看課程大綱<ArrowRight size={14}/></Link>}</>:
          // Without the map there is no panel over it, so the home page's list shows what the panel would.
          listMode&&selected.place?<IslandPanel island={selected} subject={subject} onSubject={onSubject}/>:
          selected.units||selected.labGroups||selected.region?null:selected.catalogEntry?<div className={styles.foundationEntry}><small>導覽島</small><Link href={selected.catalogEntry.href}>{selected.catalogEntry.label}<ArrowRight size={16}/></Link></div>:
          <ul className={styles.lessonLinks}>{selected.lessons.map((lesson,index)=><li key={lesson.slug}>
            <Link href={`/learn/${lesson.slug}`}><span className={styles.lessonNumber}>0{index+1}</span><span><strong>{lesson.title}</strong><small>{lesson.subtitle}</small></span><ArrowRight size={16}/></Link>
          </li>)}</ul>}
      </section>}
    {selected&&!beside&&more}
    <div className={styles.navigationFooter}><span className={styles.statusDot}/>連結現有教材，從概念走進實驗。</div>
  </div>;
}

/** What the focused place holds: an archipelago's islands, an island's subjects, or the labs. */
export function IslandPanel({island,subject,onSubject}:{island:LearningIsland;subject?:IslandSubject|null;onSubject?:(id:string|null)=>void}) {
  if(subject?.labs&&onSubject) return <LabsPanel key={subject.id} island={island} subject={subject} labs={subject.labs} onBack={()=>onSubject(null)}/>;
  if(subject&&onSubject) return <SubjectPanel key={subject.id} island={island} subject={subject} onBack={()=>onSubject(null)}/>;
  return <>{island.place&&<p className={status.placeNote}>{island.place.note}</p>}
    {island.region&&island.subjects&&onSubject?<SubjectChoices island={island} region={island.region} subjects={island.subjects} onSubject={onSubject}/>
      :island.region?<IslandRegion island={island} region={island.region}/>:island.units?<IslandSubjects island={island} units={island.units}/>:island.labGroups?<IslandLabs island={island} groups={island.labGroups}/>:null}</>;
}

/** The lessons of a subject in order, across its units. */
const lessonsOf=(units:LearningUnit[])=>units.flatMap(u=>u.lessons);

/** An archipelago's subjects, as on the map: each opens its units and lessons, with this learner's progress. */
function SubjectChoices({island,region,subjects,onSubject}:{island:LearningIsland;region:NonNullable<LearningIsland['region']>;subjects:IslandSubject[];onSubject:(id:string)=>void}) {
  const {progress}=useProgress();
  return <div className={styles.subjects}>
    <p className={status.published}>教材：已開放 {region.published}／{region.total} 堂</p>
    <ul className={`${styles.unitLessons} ${status.subjectChoices}`} aria-label={`${island.name}的學科島`}>{subjects.map(s=>{
      const tone=mapToneProps(s.id),all=lessonsOf(s.units),done=all.filter(l=>statusOf(progress.lessons[l.id])==='completed').length;
      return <li key={s.id}><button type="button" data-subject-choice={s.id} onClick={()=>onSubject(s.id)}>
        <span {...tone} className={`${styles.statusDot} ${status.subjectDot}`} style={{...tone.style,background:tone['data-tone']?undefined:s.accent}} aria-hidden/><span className={styles.unitLessonTitle}>{s.name}</span><span className={styles.labSubtitle}>{done?`${done}／`:''}{all.length} 堂課{region.islands.find(i=>i.id===s.id)?.onMap&&' · 地圖上另有位置'}</span><ArrowRight size={14} aria-hidden/>
      </button></li>;
    })}</ul>
    <Link className={styles.unitAll} href={region.href}>進入群島總覽<ArrowRight size={14}/></Link>
  </div>;
}

/**
 * World Redesign P1, the third level: one subject's units and lessons, how far this learner is, and one way in. The next
 * lesson is one already begun, else the first not finished; every link is the lesson's own page.
 */
function SubjectPanel({island,subject,onBack}:{island:LearningIsland;subject:IslandSubject;onBack:()=>void}) {
  const {progress}=useProgress(),all=lessonsOf(subject.units),state=(id:string)=>statusOf(progress.lessons[id]);
  const begun=all.some(l=>state(l.id)!=='not-started'),next=all.find(l=>state(l.id)==='in-progress')??all.find(l=>state(l.id)!=='completed');
  const go=next??all[0];
  return <div {...mapToneProps(subject.id,subject.accent)} className={`${styles.subjects} ${status.subjectPanel}`}>
    <button type="button" className={status.subjectBack} data-subject-back onClick={onBack}><ArrowLeft size={14} aria-hidden/>{island.name}</button>
    <h3>{subject.name}</h3>
    {go&&<Link className={status.subjectStart} href={`/curriculum/${go.slug}`}><strong>{next?begun?'繼續學習':'開始學習':'重新複習'}</strong><span>{go.id} {go.title}</span><ArrowRight size={16} aria-hidden/></Link>}
    <IslandProgress name={subject.name} lessonIds={all.map(l=>l.id)} unopened={subject.unopened}/>
    <p className={status.subjectSummary}>{subject.summary}</p>
    <UnitList label={`${subject.name}的單元`} accent={subject.accent} units={subject.units} open={next&&Math.max(0,subject.units.findIndex(u=>u.lessons.includes(next)))}/>
    <Link className={styles.unitAll} href={subject.curriculumHref}>查看完整課綱<ArrowRight size={14}/></Link>
  </div>;
}

/** 互動實驗島, the third level: the labs of one kind, each its own page. Labs keep no progress. */
function LabsPanel({island,subject,labs,onBack}:{island:LearningIsland;subject:IslandSubject;labs:NonNullable<IslandSubject['labs']>;onBack:()=>void}) {
  return <div {...mapToneProps(subject.id,subject.accent)} className={`${styles.subjects} ${status.subjectPanel}`}>
    <button type="button" className={status.subjectBack} data-subject-back onClick={onBack}><ArrowLeft size={14} aria-hidden/>{island.name}</button>
    <h3>{subject.name}</h3>
    <p className={status.subjectSummary}>{subject.summary}</p>
    <LabLinks labs={labs}/>
    <Link className={styles.unitAll} href="/learn">前往互動實驗島<ArrowRight size={14}/></Link>
  </div>;
}
const LabLinks=({labs}:{labs:LabGroup['labs']})=><ul className={styles.unitLessons}>{labs.map(lab=><li key={lab.slug}><Link href={`/learn/${lab.slug}`}>
  <span className={styles.unitLessonTitle}>{lab.title}</span><span className={styles.labSubtitle}>{lab.subtitle}</span>
</Link></li>)}</ul>;

/** The island's subjects (units), each opening to its lessons with this learner's progress; then its labs. */
export function IslandSubjects({island,units}:{island:LearningIsland;units:LearningUnit[]}) {
  return <div className={styles.subjects}>
    {/* Phase F.2: what is written (content) stays apart from what this learner finished (the progress line below). */}
    {island.published&&<p className={status.published}>教材：已開放 {island.published.open}／{island.published.total} 堂</p>}
    <IslandProgress name={island.name} lessonIds={units.flatMap(u=>u.lessons.map(l=>l.id))} unopened={island.unopened}/>
    <UnitList label={`${island.name}的科目`} accent={island.accent} units={units}/>
    {island.lessons.length>0&&<div className={styles.unitLabs}><small>相關互動實驗</small>{island.lessons.map(lesson=>
      <Link key={lesson.slug} href={`/learn/${lesson.slug}`}>{lesson.title}<ArrowRight size={13}/></Link>)}</div>}
    <Link className={styles.unitAll} href={island.curriculumHref??'/curriculum'}>查看完整課綱<ArrowRight size={14}/></Link>
  </div>;
}

/** Units, each opening to its lessons with this learner's progress; `open` is the one open at first. */
function UnitList({label,accent,units,open=0}:{label:string;accent:string;units:LearningUnit[];open?:number}) {
  const { progress }=useProgress();
  return <ol className={styles.unitList} aria-label={label}>{units.map((unit,i)=>{
      const done=unit.lessons.filter(l=>statusOf(progress.lessons[l.id])==='completed').length;
      return <li key={unit.title}><details open={i===open}>
        <summary><span className={styles.unitNumber} style={{color:`var(--tone-fg, ${accent})`}}>{String(i+1).padStart(2,'0')}</span>
          <span><strong>{unit.title}</strong><small>{unit.summary} · {unit.lessons.length} 堂{done?`，已完成 ${done}`:''}</small></span></summary>
        <ul className={styles.unitLessons}>{unit.lessons.map(lesson=>{
          const status=statusOf(progress.lessons[lesson.id]);
          return <li key={lesson.id}><Link href={`/curriculum/${lesson.slug}`}>
            <span className={styles.unitLessonId}>{lesson.id}</span><span className={styles.unitLessonTitle}>{lesson.title}</span>
            {status!=='not-started'&&<span className={styles.unitStatus} data-status={status}>{status==='completed'?<><Check size={12}/>已完成</>:'進行中'}</span>}
          </Link></li>;
        })}</ul>
      </details></li>;
  })}</ol>;
}

/** An archipelago of the home map: its islands, each to its syllabus, then the region's own page. */
export function IslandRegion({island,region}:{island:LearningIsland;region:NonNullable<LearningIsland['region']>}) {
  return <div className={styles.subjects}>
    <p className={status.published}>教材：已開放 {region.published}／{region.total} 堂</p>
    <ul className={styles.unitLessons} aria-label={`${island.name}的學科島`}>{region.islands.map(i=>{
      const text=<><span {...mapToneProps(i.id)} className={`${styles.statusDot} ${status.subjectDot}`} aria-hidden/><span className={styles.unitLessonTitle}>{i.name}</span><span className={styles.labSubtitle}>{i.published} 堂課{i.onMap&&' · 地圖上另有位置'}</span></>;
      return <li key={i.id}>{i.href?<Link href={i.href}>{text}</Link>:<span>{text}</span>}</li>;
    })}</ul>
    <Link className={styles.unitAll} href={region.href}>進入群島總覽<ArrowRight size={14}/></Link>
  </div>;
}

/** 互動實驗島's labs (/learn), by category: each opens the lab with its own input and step-by-step playback. */
export function IslandLabs({island,groups}:{island:LearningIsland;groups:LabGroup[]}) {
  return <div className={styles.subjects}>
    <ol className={styles.unitList} aria-label={`${island.name}的實驗`}>{groups.map((group,i)=><li key={group.title}><details open>
      <summary><span className={styles.unitNumber} style={{color:island.accent}}>{String(i+1).padStart(2,'0')}</span>
        <span><strong>{group.title}</strong><small>{group.labs.length} 個互動實驗</small></span></summary>
      <LabLinks labs={group.labs}/>
    </details></li>)}</ol>
    <Link className={styles.unitAll} href="/learn">前往互動實驗島<ArrowRight size={14}/></Link>
  </div>;
}
