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
import { homeRegionId } from '@/lib/islands/home-map';
import type { LearningIsland } from '@/lib/islands/types';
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
const learningIslands=[...islands,labIsland,databaseIsland].map(island=>({...island,...(island.id===databaseIsland.id?fromPlan(island.id):{}),unopened:unopenedCount(island.id),lessons:island.courseSlugs.map(slug=>{
  const course=getCourse(slug);
  if(!course) throw new Error(`Unknown island course: ${slug}`);
  return {slug:course.slug,title:course.title,subtitle:course.subtitle};
}),
// Each island is a subject area: its curriculum lessons by unit, shown when the island is chosen.
units:UNITS[island.id as IslandId]?.map(unit=>({title:unit.title,summary:unit.summary,lessons:unit.lessonIds.map(id=>{
  const lesson=getLessonById(id);
  if(!lesson) throw new Error(`Unknown curriculum lesson: ${id}`);
  return {id,slug:lesson.slug,title:lesson.title};
})})),
// 互動實驗島: the labs of /learn, grouped by course category in course order.
labGroups:island.id===labIsland.id?[...new Set(courses.map(c=>c.category))].map(title=>({title,
  labs:courses.filter(c=>c.category===title).map(c=>({slug:c.slug,title:c.title,subtitle:c.subtitle}))})):undefined}));
// 2026-12-28: the regions are on the map too, each an archipelago reached by boat. Its panel lists its islands, so the
// ones that have no place of their own on this map can be found from it.
const regionIslands=regionEntries().map((r):LearningIsland=>({
  id:homeRegionId(r.id),name:r.name,englishName:r.nameEn.toUpperCase(),accent:REGION_ACCENT[r.id],lessons:[],courseSlugs:[],
  description:`${r.islandCount} 座主題島，從母島搭船前往。`,landmark:`群島 · ${r.islandCount} 座主題島`,
  modelId:'data-harbor',position:[0,0,0],bounds:{min:[-3,-2,-3],max:[3,3,3]},
  region:{href:r.href,published:r.published,total:r.lessonCount,islands:regionOverviewIslands(r.id)},
}));
const mapIslands=[...learningIslands,...regionIslands];
// P9: in a build made with LOGIC_ISLAND_P9_PROTOTYPE=1 (never a Vercel Production build) the home page is the P9 world overview.
export default function Home(){if(p9PrototypeEnabled()) return <P9Home/>;return <main id="main"><h1 className="visually-hidden">Logic Island 程式邏輯島</h1><div className="home-world"><IslandsWorldExplorer islands={mapIslands} layout="fullscreen" islandInAddress listMore={<MoreRegions/>}/></div></main>;}
