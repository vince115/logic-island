import { CurriculumCatalog } from '@/components/curriculum/catalog';
import { islands, lessons } from '@/content/curriculum';
import { orderedRegions } from '@/content/world';

export const metadata = { title: `完整課綱 · ${lessons.length} 堂課`, description: `完整課綱（Curriculum）：${orderedRegions.map(r => r.name).join('、')}，共 ${islands.length} 座島，依建議順序排列，範例與練習直接在瀏覽器裡進行。` };
export default function Page() { return <CurriculumCatalog/>; }
