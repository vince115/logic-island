import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '@/components/header';
import { lessons } from '@/content/curriculum/lessons';
import { trialsEnabled } from '@/lib/trials/flag';
import { siteOrigin } from '@/lib/deploy/env';
import { p9SharedCanvasEnabled } from '@/lib/p9/flag';
import { P9SharedStageSlot } from '@/components/p9/shared-stage-slot';
import './globals.css';
const siteDescription='Logic Island 程式邏輯島：透過互動視覺化學習資料結構與演算法。支援 C++、Java、Python、JavaScript。Think · Visualize · Code。';
const origin=siteOrigin();
// './' is the page itself: the same page on another address (an old host, a test site) names this one.
// The icons are plain files in public/: Next.js makes a route handler of an icon in src/app, and the release preflight allows none.
export const metadata:Metadata={...(origin?{metadataBase:new URL(origin),alternates:{canonical:'./'}}:{}),applicationName:'Logic Island',title:{default:'Logic Island — 程式邏輯島',template:'%s | Logic Island'},description:siteDescription,icons:{icon:[{url:'/favicon.ico',sizes:'16x16 32x32 48x48'},{url:'/icon.svg',type:'image/svg+xml',sizes:'any'}]}};
// 開始學習 opens F01, the first lesson of the curriculum, by its real slug.
const startHref=(()=>{const first=lessons.find(l=>l.lessonId==='F01');if(!first) throw new Error('Curriculum lesson F01 is missing');return `/curriculum/${first.slug}`;})();
const themeScript=`try{const t=localStorage.getItem('logiclab-theme');document.documentElement.dataset.theme=t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'}catch{}`;
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="zh-Hant" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:themeScript}}/></head><body><a className="skip-link" href="#main">跳至主要內容</a><Header startHref={startHref} trials={trialsEnabled()}/>{children}{p9SharedCanvasEnabled()&&<P9SharedStageSlot/>}<footer><Link className="footer-brand" href="/">{'{ }'} Logic Island</Link><span>把抽象邏輯，變成看得見的理解。</span><span>Think · Visualize · Code</span></footer></body></html>;}
