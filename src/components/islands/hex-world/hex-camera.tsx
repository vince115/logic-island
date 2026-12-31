'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { CameraControls, CameraControlsImpl } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Box3, Spherical, Vector3 } from 'three';
import { getFocusBounds, getWorldBounds } from '@/lib/islands/data';
import { WATER_LEVEL } from '@/lib/islands/hex-world';
import { VIEW, frame, type StageRoom } from '@/lib/islands/hex-framing';
import type { IslandDefinition } from '@/lib/islands/types';

// About 40° above the water, looking from the south-east like a board on a table (the numbers: lib/islands/map-view.ts).
export { VIEW, type StageRoom };
const {ACTION}=CameraControlsImpl;
// VIEW as camera-controls angles: azimuth around the vertical axis from +z, polar angle down from straight up.
const AZIMUTH=Math.atan2(VIEW.x,VIEW.z),POLAR=Math.acos(VIEW.y);
const DISTANCE=40;
const DEGREE=Math.PI/180;

/**
 * D.3-5a free camera limits, in plain numbers (a later world file may carry them): the camera stays 28°–60° above
 * the water; zoom goes from 85% of the overview (at any azimuth) to twice the closest island focus, at most 150.
 * D.3-5b: Auto Orbit turns the overview at `orbit` degrees a second.
 */
export const FREE_CAMERA={elevation:[28,60],zoomOut:.85,zoomIn:2,maxZoom:150,orbit:6} as const;
/** How far Auto Orbit turns in one frame (radians), from the seconds since the last one: at most 50 ms worth. */
export const orbitStep=(delta:number)=>FREE_CAMERA.orbit*DEGREE*Math.min(delta,.05);
/**
 * P8.2 map controls (region maps only, `pan`): how far an arrow key moves the map (px), how much + and − zoom, how far
 * [ and ] turn it (degrees), and how far beyond the islands' middles the view's center may travel (map units).
 */
export const MAP_CONTROLS={step:72,zoom:1.25,turn:15,margin:1} as const;

/** What the free camera reports once it settles: its angles in radians (null while it looks along VIEW), and whether
 * the view differs from the default overview, which「返回全景」restores. */
export type CameraView={azimuth:number|null;polar:number|null;changed:boolean};

/** The view direction for camera-controls angles. */
export function viewAt(azimuth:number,polar:number) {
  return new Vector3().setFromSphericalCoords(1,polar,azimuth);
}
/** `a - b` wrapped to (-π, π]. */
const turn=(a:number,b:number)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

/**
 * P9.1 visual prototype: how a focused island is looked at when the scene asks for an explore view. `elevation` is the
 * tilt a new focus starts from (degrees above the water; the map's own view is about 40), `zoom` how much closer than
 * the fit that shows the whole island, `minElevation` how low the view may then be turned and `zoomIn` how far in it
 * may go (times the closest island fit; FREE_CAMERA.zoomIn is the default). `toCursor`: the wheel and two fingers zoom in on
 * what is under them, instead of on the middle of the stage.
 */
export type ExploreView={elevation:number;zoom:number;minElevation:number;zoomIn:number;toCursor?:true};

/**
 * P9.8b camera handover: a pose for a map's camera to start from as it mounts, e.g. the view another canvas showed
 * the same place in. Scene space (the map's centre at the origin): where the camera looks (`target`), its orthographic
 * `zoom` (px per unit), and its direction as camera-controls angles in radians (`azimuth` around the vertical from +z,
 * `polar` down from straight up; VIEW is the default view's).
 */
export interface CameraHandover {target:[number,number,number];zoom:number;azimuth:number;polar:number}

/** P9.6 (`onArrive`): the share of a move still left when it counts as arrived, and the smallest gaps that count as none. */
const ARRIVED=.08;
const ARRIVED_EPS=[1e-2,2e-3,2e-3,2e-3,1e-2];

/**
 * Isometric framing for the hex preview. CameraControls.fitToBox snaps to the nearest axis
 * (a flat side view here), so this keeps the view direction and fits with orthographic zoom instead.
 *
 * `free` (D.3-5a, the lab only): the mouse turns the map (left drag) and zooms it (wheel); on touch screens one finger
 * turns it left and right while up and down still scrolls the page, and two fingers zoom. Focusing an island keeps the
 * azimuth; `resetKey` changing (「返回全景」) goes back to VIEW. The content offset is a focal offset, so the map turns
 * around its own center. Without `free` nothing of this applies and the camera behaves exactly as before.
 * `orbit` (D.3-5b) turns the overview on its own, keeping tilt and zoom; any drag, pinch or wheel on the map calls
 * `onOrbitStop`, and the explorer decides everything else (focus, list mode, hidden page,「返回全景」).
 */
export function HexCamera({frames,selectedId,reducedMotion,fit,free=false,resetKey=0,onViewChange,orbit=false,onOrbitStop,insetRight=0,view:base=VIEW,pan=false,onResetRequest,room,explore,onArrive,handover,onHandover}:{frames:IslandDefinition[];selectedId:string|null;reducedMotion:boolean;
  /** Content points (scene space) to frame instead of the bounding boxes: all of them, and per island. */
  fit?:{all:Vector3[];byId:Record<string,Vector3[]>};
  free?:boolean;resetKey?:number;onViewChange?:(view:CameraView)=>void;
  orbit?:boolean;onOrbitStop?:()=>void;
  /** 2026-11-02: pixels on the right covered by a panel over the map (see `frame`); 0 everywhere but the home page. */
  insetRight?:number;
  /** M3.1 (regional world): the default view in place of VIEW, e.g. a region turned on phones; a new one goes back to it. */
  view?:Vector3;
  /**
   * P8.2 (region maps, free camera only): the map can also be moved. Right drag or two fingers pan it, and with the
   * map focused the arrow keys pan, + and − zoom, [ and ] turn, 0 or Home asks for the overview (`onResetRequest`).
   * The view's center stays within the islands' bounds. Off (the default), nothing here applies.
   */
  pan?:boolean;onResetRequest?:()=>void;
  /** P9.1 prototype (free camera only): a focused island is looked at from lower and closer (ExploreView). Without it, exactly as before. */
  explore?:ExploreView;
  /** P8.3: the room the stage needs at its top and bottom (see `frame`), in place of the built-in allowances. */
  room?:StageRoom;
  /**
   * P9.6: called with the focused island (null: the overview) once the camera has as good as reached the view this
   * focus asked for: every part of the move (center, zoom, angles, offset) is within ARRIVED of what was left when it
   * began, or camera-controls rests, whichever comes first; at once without a transition (first framing, reduced
   * motion). camera-controls' own rest comes long after the move looks done (its smoothing tails off), hence the
   * fraction. A newer framing makes an older one's report stale. Unset, nothing changes.
   */
  onArrive?:(id:string|null)=>void;
  /**
   * P9.8b (`handover`): the pose the camera starts from when it mounts (CameraHandover), applied once, before the first
   * frame; the first framing then moves from it as a new focus would (eased, or at once with reduced motion). Read at
   * mount only: a later value changes nothing. Zoom and pan limits are the map's own, as without it. `onHandover` is
   * called once it is applied. Unset, the camera starts exactly as before.
   */
  handover?:CameraHandover;onHandover?:()=>void;
}) {
  const baseAzimuth=Math.atan2(base.x,base.z),basePolar=Math.acos(base.y);
  const controls=useRef<CameraControlsImpl>(null);
  const initialized=useRef(false);
  // P9.8b: the handover pose, applied once at mount. A layout effect, so it is in place before the first frame
  // (camera-controls writes its own state to the camera in every frame), and before the first framing (a passive
  // effect), which then starts from it. Kept in refs: a new handover or callback after mount changes nothing.
  const mountHandover=useRef({handover,onHandover});
  useLayoutEffect(()=>{
    const controller=controls.current,{handover:pose,onHandover:applied}=mountHandover.current;
    if(!controller||!pose||initialized.current) return;
    const eye=new Vector3().setFromSphericalCoords(DISTANCE,pose.polar,pose.azimuth).add(new Vector3(...pose.target));
    void controller.setLookAt(eye.x,eye.y,eye.z,...pose.target,false);
    void controller.zoomTo(pose.zoom,false);
    controller.update(0);
    initialized.current=true;
    applied?.();
  },[]);
  const arrival=useRef<{seq:number;onArrive?:(id:string|null)=>void;pending:{seq:number;id:string|null;zoom:number;start:number[]}|null}>({seq:0,onArrive,pending:null});
  useEffect(()=>{arrival.current.onArrive=onArrive;},[onArrive]);
  const gapScratch=useMemo(()=>({a:new Vector3(),b:new Vector3(),s:new Spherical(),t:new Spherical()}),[]);
  /** What is left of the move: center, zoom (log), azimuth, polar angle, focal offset. */
  const gaps=useCallback((controller:CameraControlsImpl,zoom:number)=>{
    const {a,b,s,t}=gapScratch;
    const center=controller.getTarget(a,false).distanceTo(controller.getTarget(b,true));
    controller.getSpherical(s,false);controller.getSpherical(t,true);
    const offset=controller.getFocalOffset(a,false).distanceTo(controller.getFocalOffset(b,true));
    return [center,Math.abs(Math.log(controller.camera.zoom/zoom)),Math.abs(s.theta-t.theta),Math.abs(s.phi-t.phi),offset];
  },[gapScratch]);
  const finish=useCallback((seq:number)=>{
    const now=arrival.current;
    if(now.seq!==seq||now.pending?.seq!==seq) return;
    const {id}=now.pending;now.pending=null;now.onArrive?.(id);
  },[]);
  /** Reports `id` once the moves just issued are as good as done (see `onArrive`), unless a newer framing came. */
  const arriveAfter=useCallback((id:string|null,moves:Promise<unknown>[],animate:boolean,zoom:number)=>{
    const seq=++arrival.current.seq,controller=controls.current;
    // Only a map that listens pays for the per-frame check.
    if(!arrival.current.onArrive){arrival.current.pending=null;return;}
    arrival.current.pending={seq,id,zoom,start:controller?gaps(controller,zoom):[]};
    if(!animate||!controller) finish(seq); else void Promise.all(moves).then(()=>finish(seq));
  },[gaps,finish]);
  useFrame(()=>{
    const pending=arrival.current.pending,controller=controls.current;
    if(!pending||!controller) return;
    const left=gaps(controller,pending.zoom);
    if(left.every((gap,i)=>gap<=Math.max((pending.start[i]??0)*ARRIVED,ARRIVED_EPS[i]))) finish(pending.seq);
  });
  const {width,height}=useThree(state=>state.size);
  const connected=useThree(state=>state.events.connected) as HTMLElement|undefined;
  const invalidate=useThree(state=>state.invalidate);
  const selected=frames.find(i=>i.id===selectedId);
  // A box's corners sit far out in empty sea for a diagonal layout, so content points frame much tighter.
  const pointsFor=useCallback((island:IslandDefinition|undefined)=>{
    if(fit) return island?fit.byId[island.id]??fit.all:fit.all;
    const bounds=island?getFocusBounds(island):getWorldBounds(frames),out:Vector3[]=[];
    for(const x of [bounds.min[0],bounds.max[0]]) for(const y of [bounds.min[1],bounds.max[1]]) for(const z of [bounds.min[2],bounds.max[2]]) out.push(new Vector3(x,y,z));
    return out;
  },[frames,fit]);
  const points=useMemo(()=>pointsFor(selected),[pointsFor,selected]);
  // Free zoom range for this stage size: the whole world fits at every azimuth, and each island can be looked at closer.
  const zoomRange=useMemo(()=>{
    if(!free||!width||!height) return {min:4,max:150};
    const all=pointsFor(undefined);
    const out=Math.min(...Array.from({length:12},(_,i)=>frame(all,viewAt(AZIMUTH+i*Math.PI/6,POLAR),width,height,false,insetRight,room).zoom));
    const closest=Math.max(...frames.map(island=>frame(pointsFor(island),base,width,height,true,insetRight,room).zoom));
    return {min:out*FREE_CAMERA.zoomOut,max:Math.min(FREE_CAMERA.maxZoom,closest*(explore?.zoomIn??FREE_CAMERA.zoomIn))};
  },[free,width,height,pointsFor,frames,insetRight,base,room,explore]);
  const framed=useRef<{points:Vector3[];reset:number;base:Vector3;zoom:number|null;target:Vector3;shifted:[number,number]}|null>(null);
  // `explore.toCursor`: the user is zooming; cleared by the next framing.
  const zooming=useRef(false);
  const mapControls=free&&pan;
  // Camera bounds: the view's center never leaves the box around the islands' own middles (plus a margin), at any
  // height. P8.3: the middles, not every shore and caption point: on a narrow stage the wider box let a turned,
  // diagonal region be panned until only the tips of its islands were left in view.
  const boundary=useMemo(()=>{
    if(!mapControls&&!explore?.toCursor) return null;
    const box=new Box3().setFromPoints(frames.map(island=>{const points=pointsFor(island);return points.reduce((sum,p)=>sum.add(p),new Vector3()).divideScalar(points.length);}));
    box.min.set(box.min.x-MAP_CONTROLS.margin,-200,box.min.z-MAP_CONTROLS.margin);box.max.set(box.max.x+MAP_CONTROLS.margin,200,box.max.z+MAP_CONTROLS.margin);
    return box;
  },[mapControls,explore,pointsFor,frames]);
  // Only the free camera listens to「返回全景」in the overview; the fixed one reframes on selection alone, as before.
  const reset=free?resetKey:0;
  useEffect(()=>{
    const controller=controls.current;
    if(!controller||!width||!height) return;
    if(!free){
      const {center,zoom,up,right,shift,side}=frame(points,base,width,height,Boolean(selected),insetRight,room);
      center.addScaledVector(up,shift).addScaledVector(right,side);
      const eye=center.clone().addScaledVector(base,DISTANCE);
      const animate=initialized.current&&!reducedMotion;
      controller.stop();
      arriveAfter(selectedId,[controller.setLookAt(eye.x,eye.y,eye.z,center.x,center.y,center.z,animate),controller.zoomTo(zoom,animate)],animate,zoom);
      initialized.current=true;
      invalidate();
      return;
    }
    // Free: the first framing and「返回全景」look along VIEW. Otherwise the azimuth stays; a new focus goes back to the
    // default tilt, a resize keeps the current one.
    controller.stop();
    const last=framed.current,current=controller.getSpherical(new Spherical());
    const home=!last||last.reset!==reset||last.base!==base;
    // P9.1 (`explore`): a new focus starts from the explore tilt instead of the default one, and closer than its fit.
    const exploring=Boolean(selected&&explore);
    const polar=last?.points===points?current.phi:exploring?(90-explore!.elevation)*DEGREE:basePolar;
    const turned=Math.abs(turn(current.theta,baseAzimuth))>1e-4||Math.abs(polar-basePolar)>1e-4;
    const view=!turned||(home&&!exploring)?base:viewAt(home?baseAzimuth:current.theta,polar);
    const fitted=frame(points,view,width,height,Boolean(selected),insetRight,room);
    const {center,shift,side}=fitted,zoom=fitted.zoom*(exploring?explore!.zoom:1);
    const eye=center.clone().addScaledVector(view,DISTANCE);
    const animate=initialized.current&&!reducedMotion;
    if(boundary){controller.verticalDragToForward=true;controller.setBoundary(boundary.clone().expandByPoint(center));}
    const moves=[controller.setLookAt(eye.x,eye.y,eye.z,center.x,center.y,center.z,animate)];
    // The azimuth adds up full turns; take the short way to the new one.
    controller.normalizeRotations();
    moves.push(controller.setFocalOffset(side,-shift,0,animate),controller.zoomTo(zoom,animate));
    arriveAfter(selectedId,moves,animate,zoom);
    framed.current={points,reset,base,zoom:!selected&&view===base?zoom:null,target:center,shifted:[side*zoom,-shift*zoom]};
    zooming.current=false;
    initialized.current=true;
    // P8.3: the move takes effect in the next frame, and with `frameloop="demand"` nothing else may ask for one (a new
    // focus usually redraws the scene, but that frame can come before this effect; a changed `room` redraws nothing).
    invalidate();
  },[points,width,height,reducedMotion,selected,selectedId,free,reset,insetRight,base,baseAzimuth,basePolar,boundary,room,explore,invalidate,arriveAfter]);
  // camera-controls sets `touch-action: none` on the element it listens on (R3F's wrapper, which also holds the
  // labels) when it connects; free touch only turns sideways, so the page keeps its vertical scroll. Touch keeps the tilt.
  // The wheel zooms without camera-controls' `controlstart`, so it stops Auto Orbit here.
  useEffect(()=>{
    if(!free||!connected) return;
    connected.style.touchAction='pan-y';
    const down=(event:PointerEvent)=>{if(controls.current) controls.current.polarRotateSpeed=event.pointerType==='mouse'?1:0;};
    const wheel=()=>{zooming.current=true;onOrbitStop?.();};
    connected.addEventListener('pointerdown',down,{capture:true});
    connected.addEventListener('wheel',wheel,{capture:true,passive:true});
    return ()=>{connected.removeEventListener('pointerdown',down,{capture:true});connected.removeEventListener('wheel',wheel,{capture:true});};
  },[free,connected,onOrbitStop]);
  // P8.2 keyboard map controls: on the element that holds the canvas and its labels, focusable only with `pan`.
  useEffect(()=>{
    if(!mapControls||!connected) return;
    connected.tabIndex=0;
    connected.setAttribute('role','group');
    connected.setAttribute('aria-label','地圖鍵盤操作：方向鍵平移，加號與減號縮放，左右方括號旋轉，0 回到全景');
    const key=(event:KeyboardEvent)=>{
      const controller=controls.current;
      if(!controller||event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey) return;
      const smooth=!reducedMotion,unit=MAP_CONTROLS.step/controller.camera.zoom;
      // P8.3: up and down move along the ground like a drag does (not up the camera's own axis, which lifts the
      // view's center off the map and out of its bounds); a step on the ground looks shorter by the view's tilt.
      const ahead=unit/Math.max(.2,Math.cos(controller.polarAngle));
      const moves:Record<string,()=>void>={
        ArrowLeft:()=>void controller.truck(-unit,0,smooth),ArrowRight:()=>void controller.truck(unit,0,smooth),
        ArrowUp:()=>void controller.forward(ahead,smooth),ArrowDown:()=>void controller.forward(-ahead,smooth),
        '+':()=>void controller.zoomTo(Math.min(controller.maxZoom,controller.camera.zoom*MAP_CONTROLS.zoom),smooth),
        '=':()=>void controller.zoomTo(Math.min(controller.maxZoom,controller.camera.zoom*MAP_CONTROLS.zoom),smooth),
        '-':()=>void controller.zoomTo(Math.max(controller.minZoom,controller.camera.zoom/MAP_CONTROLS.zoom),smooth),
        '[':()=>void controller.rotate(-MAP_CONTROLS.turn*DEGREE,0,smooth),']':()=>void controller.rotate(MAP_CONTROLS.turn*DEGREE,0,smooth),
        '0':()=>onResetRequest?.(),Home:()=>onResetRequest?.(),
      };
      const move=moves[event.key];
      if(!move) return;
      event.preventDefault();
      onOrbitStop?.();
      move();
      invalidate();
    };
    connected.addEventListener('keydown',key);
    return ()=>{connected.removeEventListener('keydown',key);connected.removeAttribute('tabindex');connected.removeAttribute('role');connected.removeAttribute('aria-label');};
  },[mapControls,connected,reducedMotion,onResetRequest,onOrbitStop,invalidate]);
  // The bottom edge of the near plane has to stay above the sea, or a low, zoomed-out view shows the background along
  // the bottom of the stage. An orthographic camera draws the same picture from any distance along its view, so such a
  // view moves the camera further back; the default view stays at DISTANCE. Runs before camera-controls updates.
  const sphere=useMemo(()=>({now:new Spherical(),end:new Spherical(),target:new Vector3(),offset:new Vector3()}),[]);
  useFrame(()=>{
    const controller=controls.current;
    if(!free||!controller) return;
    const phi=Math.max(controller.getSpherical(sphere.now,false).phi,controller.getSpherical(sphere.end,true).phi);
    const reach=height/2/controller.camera.zoom+Math.abs(controller.getFocalOffset(sphere.offset,true).y);
    const need=(reach*Math.sin(phi)+WATER_LEVEL+1-controller.getTarget(sphere.target,false).y)/Math.cos(phi);
    const distance=Math.max(DISTANCE,need);
    if(Math.abs(controller.distance-distance)>1e-3) controller.distance=distance;
  },-2);
  // Report the view once it settles, not while a finger or button still holds it. camera-controls skips `rest` when a
  // move ends exactly on a limit (only `sleep` follows), so the end of a drag and `sleep` report too.
  const holding=useRef(false);
  const report=useCallback(()=>{
    const controller=controls.current;
    if(!controller||!onViewChange) return;
    const {theta,phi}=controller.getSpherical(new Spherical()),zoom=framed.current?.zoom;
    const turned=Math.abs(turn(theta,baseAzimuth))>1e-4||Math.abs(phi-basePolar)>1e-4;
    const zoomed=zoom==null||Math.abs(controller.camera.zoom/zoom-1)>.01;
    // P8.2: a panned map has left the overview too (only with `pan`; without it the center never moves on its own).
    const moved=mapControls&&framed.current!==null&&controller.getTarget(new Vector3()).distanceTo(framed.current.target)>.05;
    onViewChange({azimuth:turned?turn(theta,0):null,polar:turned?phi:null,changed:turned||zoomed||moved});
  },[onViewChange,baseAzimuth,basePolar,mapControls]);
  const start=useCallback(()=>{holding.current=true;onOrbitStop?.();},[onOrbitStop]);
  const end=useCallback(()=>{holding.current=false;report();},[report]);
  const rest=useCallback(()=>{if(!holding.current) report();},[report]);
  // D.3-5b Auto Orbit: turn the overview around its center. Each turned frame asks for the next one (frameloop
  // "demand"), so frames are drawn only while it turns. A frame after a pause (hidden tab) moves at most 50 ms worth.
  // The overview labels follow every 15°, not every frame.
  const orbiting=free&&orbit&&!selected;
  const sector=useRef<number|null>(null);
  const flying=useMemo(()=>({now:new Spherical(),end:new Spherical(),at:new Vector3(),to:new Vector3(),offset:new Vector3(),offsetEnd:new Vector3()}),[]);
  useEffect(()=>{if(orbiting) invalidate();},[orbiting,invalidate]);
  // World Redesign P1 (`explore.toCursor`): camera-controls zooms in on the point under the pointer as if the view had no
  // focal offset. The offset that keeps the map clear of the panels is a length in the world, so it grew on the stage with
  // every step and carried that point away; held at the same number of pixels, the point stays under the pointer.
  useFrame(()=>{
    const controller=controls.current,shifted=framed.current?.shifted;
    if(!free||!explore?.toCursor||!controller||!shifted) return;
    if(controller.currentAction===ACTION.TOUCH_ZOOM||controller.currentAction===ACTION.TOUCH_ZOOM_TRUCK) zooming.current=true;
    if(!zooming.current) return;
    // Only when it changes: every call asks for another frame, and a still map draws none.
    const x=shifted[0]/controller.camera.zoom,y=shifted[1]/controller.camera.zoom,now=controller.getFocalOffset(sphere.offset,true);
    if(Math.abs(now.x-x)>1e-4||Math.abs(now.y-y)>1e-4||Math.abs(now.z)>1e-4) void controller.setFocalOffset(x,y,0,false);
  },-2);
  useFrame((_,delta)=>{
    const controller=controls.current;
    if(!orbiting||!controller) return;
    // A camera flight still on its way (「返回全景」just before the toggle, a resize) lands first: turning with no
    // transition would snap its angles to their end values. Keep the frames coming until it is within about 0.1°
    // (and 0.01 units) of the end, which the first turn then covers unseen.
    const {now,end,at,to,offset,offsetEnd}=flying;
    controller.getSpherical(now,false);controller.getSpherical(end,true);
    if(Math.abs(now.theta-end.theta)>2e-3||Math.abs(now.phi-end.phi)>2e-3
      ||controller.getTarget(at,false).distanceTo(controller.getTarget(to,true))>1e-2
      ||controller.getFocalOffset(offset,false).distanceTo(controller.getFocalOffset(offsetEnd,true))>1e-2){invalidate();return;}
    void controller.rotate(orbitStep(delta),0,false);
    const turnedTo=Math.floor(controller.azimuthAngle/(15*DEGREE));
    if(turnedTo!==sector.current){sector.current=turnedTo;report();}
  },-3);
  if(!free) return <CameraControls ref={controls} makeDefault smoothTime={.65}
    minZoom={4} maxZoom={150}
    mouseButtons={{left:ACTION.NONE,middle:ACTION.NONE,right:ACTION.NONE,wheel:ACTION.NONE}}
    touches={{one:ACTION.NONE,two:ACTION.TOUCH_ZOOM,three:ACTION.NONE}}/>;
  return <CameraControls ref={controls} makeDefault smoothTime={.65}
    minZoom={zoomRange.min} maxZoom={zoomRange.max} dollyToCursor={Boolean(explore?.toCursor)}
    minPolarAngle={(90-FREE_CAMERA.elevation[1])*DEGREE} maxPolarAngle={(90-(explore?.minElevation??FREE_CAMERA.elevation[0]))*DEGREE}
    mouseButtons={{left:ACTION.ROTATE,middle:ACTION.NONE,right:mapControls?ACTION.TRUCK:ACTION.NONE,wheel:ACTION.ZOOM}}
    touches={{one:ACTION.TOUCH_ROTATE,two:mapControls?ACTION.TOUCH_ZOOM_TRUCK:ACTION.TOUCH_ZOOM,three:ACTION.NONE}}
    onControlStart={start} onControlEnd={end} onRest={rest} onSleep={rest}/>;
}
