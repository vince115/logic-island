import { courses, getCourse } from '@/content/courses';
import { getLessonById } from '@/content/curriculum';
import type { IslandId } from '@/content/curriculum/schema';
import { UNITS } from '@/content/curriculum/units';
import { databaseIsland, islands, labIsland } from '@/lib/islands/data';
import { getIsland } from '@/content/world';
import { lessonsOfIsland, unopenedCount } from '@/content/world/catalog';
import { IslandsWorldExplorer } from '@/components/islands/hex-world/islands-world-explorer';
import { MoreRegions } from '@/components/regions/more-regions';
import { P9Home } from '@/components/p9/p9-home';
import { p9PrototypeEnabled } from '@/lib/p9/flag';
import { SUBJECT_ISLANDS, homeRegionId, unitSubjectId } from '@/lib/islands/home-map';
import type { IslandSubject, LearningIsland } from '@/lib/islands/types';
import { REGION_ACCENT } from '@/lib/world/region-accents';
import { regionEntries, regionOverviewIslands } from '@/lib/world/region-overview';
import type { Metadata } from 'next';

// P9 builds name the home page after the product; the default build keeps the layout's title.
export const generateMetadata = (): Metadata => p9PrototypeEnabled() ? { title: 'Logic Island — 互動學習群島' } : {};
// The home page opens on the 3D archipelago (the explorer of /islands/candidate); only navigation metadata crosses the client boundary.
// Phase F.2: 資料庫應用島 joins the map after 互動實驗島, so the four islands keep their numbers in the list. An island of
// the Phase F plan opens lesson by lesson: the world registry says how many are written and where its syllabus is.
const fromPlan=(id:string)=>{
  const record=getIsland(id),anchor=record?.entryPoints.find(e=>e.target.startsWith('/curriculum#'))?.target;
  return record&&anchor?{published:{open:lessonsOfIsland(id).filter(l=>l.lessonStatus==='complete').length,total:record.lessonCount},
    curriculumHref:anchor as `/curriculum#${string}`}:{};
};
// What each of the five is among the ten places: the four subject islands are 程式與資訊群島's own, not a second set of courses.
const beside=(name:string)=>({place:{short:'程式與資訊群島',note:`${name}屬於程式與資訊群島，在地圖上另有自己的位置；課程和進度是同一份。`}});
const PLACES:Record<string,Pick<LearningIsland,'mapTag'|'place'>>={
  foundations:{mapTag:'母島',place:{short:'母島',note:'母島：所有橋與航線的起點。它屬於程式與資訊群島，課程和進度是同一份。'}},
  structures:beside('資料結構島'),algorithms:beside('演算法島'),databases:beside('資料庫應用島'),
  labs:{place:{short:'功能島',note:'功能島：放的是互動實驗，不計入學科島與課程的數量。'}},
};
const unitsOf=(id:string)=>UNITS[id as IslandId]?.map(unit=>({title:unit.title,summary:unit.summary,lessons:unit.lessonIds.map(id=>{
  const lesson=getLessonById(id);
  if(!lesson) throw new Error(`Unknown curriculum lesson: ${id}`);
  return {id,slug:lesson.slug,title:lesson.title};
})}));
// World Redesign P1: what each landmark opens. Names, order, lessons and links are the registry's.
const subjectsOf=(islandId:string,accent:string):IslandSubject[]=>(unitsOf(islandId)??[]).map((unit,i)=>({id:unitSubjectId(islandId,i),name:unit.title,short:unit.title,summary:unit.summary,accent,units:[unit],curriculumHref:'/curriculum'}));
const subjectIslandsOf=(region:Parameters<typeof regionOverviewIslands>[0]):IslandSubject[]=>regionOverviewIslands(region).map(i=>({id:i.id,name:i.name,short:i.name.replace(/\s*島$/,''),
  summary:getIsland(i.id)!.description,accent:i.accent,units:unitsOf(i.id)??[],curriculumHref:i.href??'/curriculum',unopened:unopenedCount(i.id)}));
const LAB_GROUPS=[...new Set(courses.map(c=>c.category))].map(title=>({title,
  labs:courses.filter(c=>c.category===title).map(c=>({slug:c.slug,title:c.title,subtitle:c.subtitle}))}));
const learningIslands=[...islands,labIsland,databaseIsland].map(island=>({...island,...(island.id===databaseIsland.id?fromPlan(island.id):{}),unopened:unopenedCount(island.id),lessons:island.courseSlugs.map(slug=>{
  const course=getCourse(slug);
  if(!course) throw new Error(`Unknown island course: ${slug}`);
  return {slug:course.slug,title:course.title,subtitle:course.subtitle};
}),
// Each island is a subject area: its curriculum lessons by unit, shown when the island is chosen.
units:unitsOf(island.id),...(SUBJECT_ISLANDS.includes(island.id)&&unitsOf(island.id)?{subjects:subjectsOf(island.id,island.accent)}:{}),
// 互動實驗島: the labs of /learn, grouped by course category in course order; each group has its landmark on the map.
...(island.id===labIsland.id?{labGroups:LAB_GROUPS,subjects:LAB_GROUPS.map((g,i):IslandSubject=>({id:unitSubjectId(island.id,i),name:g.title,short:g.title,summary:`${g.labs.length} 個互動實驗`,accent:island.accent,units:[],curriculumHref:'/curriculum',labs:g.labs}))}:{}),...PLACES[island.id]}));
// 2026-12-28: the regions are on the map too, each an archipelago reached by boat. Its panel lists its islands, so the
// ones that have no place of their own on this map can be found from it.
const onMap=(id:Parameters<typeof regionOverviewIslands>[0])=>regionOverviewIslands(id).filter(i=>PLACES[i.id]);
const regionIslands=regionEntries().map((r):LearningIsland=>({
  id:homeRegionId(r.id),name:r.name,englishName:r.nameEn.toUpperCase(),accent:REGION_ACCENT[r.id],lessons:[],courseSlugs:[],
  description:`${r.islandCount} 座學科島，從母島搭船前往。`,landmark:`群島 · ${r.islandCount} 座學科島`,mapTag:`${r.islandCount} 座島`,
  place:{short:'群島',note:r.id==='cs'?`群島：共 ${r.islandCount} 座學科島。其中${onMap(r.id).map(i=>i.name).join('、')}在地圖上另有自己的位置，課程和進度是同一份。`:`群島：共 ${r.islandCount} 座學科島。`},
  modelId:'data-harbor',position:[0,0,0],bounds:{min:[-3,-2,-3],max:[3,3,3]},
  subjects:subjectIslandsOf(r.id),
  region:{href:r.href,published:r.published,total:r.lessonCount,islands:regionOverviewIslands(r.id).map(i=>({...i,onMap:Boolean(PLACES[i.id])}))},
}));
const mapIslands=[...learningIslands,...regionIslands];
// The world in numbers, from the registry: the ten places on the map are not ten learning islands.
const total=(count:(r:ReturnType<typeof regionEntries>[number])=>number)=>regionEntries().reduce((n,r)=>n+count(r),0);
const WORLD_SUMMARY=`${regionEntries().length} 個群島、${total(r=>r.islandCount)} 座學科島、${total(r=>r.lessonCount)} 堂課`;
// P9: in a build made with LOGIC_ISLAND_P9_PROTOTYPE=1 (never a Vercel Production build) the home page is the P9 world overview.
export default function Home(){if(p9PrototypeEnabled()) return <P9Home/>;return <main id="main"><h1 className="visually-hidden">Logic Island 程式邏輯島</h1><div className="home-world"><IslandsWorldExplorer islands={mapIslands} layout="fullscreen" islandInAddress listMore={<MoreRegions/>} summary={WORLD_SUMMARY}/></div></main>;}
