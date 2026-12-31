'use client';

import dynamic from 'next/dynamic';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { SUBJECT_ISLANDS, homeMap, type HomeShape } from '@/lib/islands/home-map';
import { LAB_ISLAND_ID, islandsWorld } from '@/lib/islands/islands-world';
import type { LearningIsland } from '@/lib/islands/types';
import { HexWorldExplorer, useMediaQuery, type AlternativeSceneProps, type ExplorerCopy } from './hex-world-explorer';
import { SCENE_PRESETS, sceneOptions } from './hex-scene-presets';
import { HomeLandmarks } from './home-landmarks';
import { HomeRoutes } from './home-routes';
import { setWorldView, useWorldView } from '@/lib/planet/world-view';

/** Loaded only when someone asks for the planet: the chart's own code does not grow by it. */
const PlanetScene = dynamic(() => import('../../planet/planet-scene'), { ssr: false });

/** The production wording, carried over from the current /islands explorer. */
const ISLANDS_COPY: ExplorerCopy = {
  section: 'Logic Islands 邏輯群島地圖',
  overview: '群島全景',
  tag: 'ISOMETRIC EXPLORER',
  eyebrow: 'LOGIC ISLANDS ARCHIPELAGO',
  title: <>每一座島，<br/>都是理解的新起點。</>,
  hint: '拖曳旋轉 · 滾輪或雙指縮放 · 點擊島嶼或名牌探索',
  canvas: 'Logic Islands 三座學習島嶼，亦可使用場景外的清單導航',
  loading: { title: '正在準備邏輯群島…', note: '也可以先切換清單選擇教材。' },
};
const OPTIONS = sceneOptions(islandsWorld, SCENE_PRESETS.production);
// 2026-12-28: given 互動實驗島 (the home page), the map is the home page's own: every bridge and boat starts at the mother island.
// On a phone the caption and the buttons are outside the map, so the islands may use nearly all of its height.
const homeOptions = (shape: HomeShape) => ({ ...sceneOptions(homeMap(shape).layout, SCENE_PRESETS.production), roundedRoutes: true, vivid: true, labels: 'below', arrangeNames: SUBJECT_ISLANDS, explore: { elevation: 36, zoom: 1, minElevation: 28, zoomIn: 1.6, toCursor: true }, phoneRoom: { top: 6, bottom: 12, pad: 1.03 }, largeTargets: true, phoneNames: shape === 'tall' }) as const;
/** A phone (or a small tablet) held upright gets the map's tall arrangement (src/lib/islands/home-map.ts). */
const UPRIGHT = '(max-width: 780px) and (orientation: portrait)';
const HOME_COPY: ExplorerCopy = { ...ISLANDS_COPY, title: <>從母島出發，<br/>走橋或搭船到每一座島。</>, canvas: 'Logic Islands 地圖：母島基礎程式島居中，以橋通往資料結構島與演算法島，以船通往資料庫應用島、互動實驗島與五個學習群島，亦可使用場景外的清單導航' };
/** The site header's slot for page tools (src/components/header.tsx); the full-screen map puts its 清單 button there. */
export const HEADER_TOOLS_ID = 'header-tools';

/**
 * The world map as /islands will show it (D.3-3 preflight: only at the hidden /islands/candidate until the switch):
 * the production world and preset, the place list, no test controls, and the island and lesson counts below. D.3-6d:
 * on single-column screens the map caption sits above the map, so turning or zooming never brings an island under it.
 * D.3-7a: there the hint and the map buttons also leave the map, for a row below it.
 */
/*
 * 2026-11-12: the home map can open on one island, `/?island=<id>` (the sidebar's 返回 3D 島嶼). Choosing another island
 * replaces the address without a navigation, so the scene is never rebuilt and Back from a lesson returns to the island
 * that was open. Without the parameter the map opens on the whole archipelago, as before; an unknown id is ignored.
 */
const ISLAND_CHANGE='logic-island:island-param';
const subscribeIsland=(onChange:()=>void)=>{addEventListener('popstate',onChange);addEventListener(ISLAND_CHANGE,onChange);return ()=>{removeEventListener('popstate',onChange);removeEventListener(ISLAND_CHANGE,onChange);};};
const islandParam=()=>new URLSearchParams(location.search).get('island');
const subjectParam=()=>new URLSearchParams(location.search).get('subject');
/** `subject` (World Redesign P1) is the subject opened on that island; it goes with the island, so another choice drops it. */
function useIslandInAddress(islands:LearningIsland[]){
  const requested=useSyncExternalStore(subscribeIsland,islandParam,()=>null);
  const selectedId=requested&&islands.some(i=>i.id===requested)?requested:null;
  const wanted=useSyncExternalStore(subscribeIsland,subjectParam,()=>null);
  const subjectId=wanted&&islands.find(i=>i.id===selectedId)?.subjects?.some(s=>s.id===wanted)?wanted:null;
  const change=useCallback((id:string|null,subject:string|null=null)=>{
    const url=new URL(location.href);
    if(id) url.searchParams.set('island',id); else url.searchParams.delete('island');
    if(id&&subject) url.searchParams.set('subject',subject); else url.searchParams.delete('subject');
    history.replaceState(history.state,'',`${url.pathname}${url.search}${url.hash}`);
    dispatchEvent(new Event(ISLAND_CHANGE));
  },[]);
  return {selectedId,subjectId,change};
}

export function IslandsWorldExplorer({islands,layout,islandInAddress=false,listMore,summary}:{islands:LearningIsland[];layout?:'card'|'fullscreen';islandInAddress?:boolean;listMore?:React.ReactNode;/** Home page: what the whole world holds (archipelagos, islands, lessons). */summary?:string}) {
  const lessons=islands.reduce((sum,island)=>sum+island.lessons.length,0);
  const home=islands.some(island=>island.id===LAB_ISLAND_ID);
  const shape:HomeShape=useMediaQuery(UPRIGHT)?'tall':'wide';
  const address=useIslandInAddress(islands),{selectedId,subjectId,change}=address;
  // A press on the island already in focus (its ground, beside a landmark) leaves the open subject as it is.
  const choosePlace=useCallback((id:string|null)=>change(id,id===selectedId?subjectId:null),[change,selectedId,subjectId]);
  // An archipelago's island that has its own place on the map is opened there, where its landmarks are.
  const chooseSubject=useCallback((subject:string|null)=>subject&&islands.some(i=>i.id===subject)?change(subject):change(selectedId,subject),[change,selectedId,islands]);
  // Each island's own colour: on its sails, and on its landmarks.
  const drawn=useMemo(()=>{
    if(!home) return null;
    const accents=Object.fromEntries(islands.flatMap(i=>[[i.id,i.accent],...(i.region?.islands??[]).map(r=>[r.id,r.accent]),...(i.subjects??[]).map(s=>[s.id,s.accent])]));
    const {layout:{world},sites}=homeMap(shape);
    const places=islands.flatMap(i=>i.subjects?[{islandId:i.id,subjects:i.subjects}]:[]);
    return {options:homeOptions(shape),world,sites,accents,places};
  },[home,islands,shape]);
  // Planet View P0: the same places on a round world, on the full-screen home map only.
  const view=useWorldView(),planet=useMemo(()=>drawn&&islandInAddress&&layout==='fullscreen'?{on:view==='planet',onChange:(on:boolean)=>setWorldView(on?'planet':'chart'),home:'foundations',
    hint:'拖曳旋轉星球 · 滾輪或雙指縮放 · 點擊島嶼或名牌探索',
    render:(props:AlternativeSceneProps)=><PlanetScene {...props} subjectId={subjectId} places={drawn.places} accents={drawn.accents} onSubject={change}/>}:undefined,[drawn,islandInAddress,layout,view,subjectId,change]);
  const listOver=useMediaQuery('(min-width: 781px)');
  const options=useMemo(()=>{
    if(!drawn) return OPTIONS;
    const {world,sites,accents,places}=drawn;
    return {...drawn.options,extras:<><HomeLandmarks world={world} sites={sites} accents={accents}
      subjects={islandInAddress?{places,selectedId,subjectId,onSubject:change,onPlace:choosePlace,insetRight:listOver?300:0}:undefined}/><HomeRoutes world={world} accents={accents}/></>};
  },[drawn,islandInAddress,selectedId,subjectId,change,choosePlace,listOver]);
  return <HexWorldExplorer alternative={planet} islands={islands} world={(home?homeMap(shape).layout:islandsWorld).world} options={options} poiPanel captionAbove controlsBelow layout={layout} modeSwitchTarget={layout==='fullscreen'?HEADER_TOOLS_ID:undefined} copy={home?{...HOME_COPY,...(summary?{eyebrow:summary}:{})}:ISLANDS_COPY}
    {...islandInAddress?{selectedId:address.selectedId,onSelectedChange:choosePlace,subjectId,onSubjectChange:chooseSubject}:{}} listMore={listMore} listSummary={summary}
    // The island and lesson counts stay with the inner map page; the full-screen home map leaves them out.
    footer={layout==='fullscreen'?undefined:<span>{islands.length} 座主題島嶼 <b>/</b> {lessons} 份教材入口 <b>/</b> 一步步建立理解</span>}/>;
}
