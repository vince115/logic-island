#!/usr/bin/env python3
"""Puts one of OPS15–OPS20 on a tree that has every OPS lesson before it: python3 -I register.py <root> <15…20> <date, 2026-12-18> [no-llm20].
Copies the lesson and its tests, registers it, and updates the lists written by hand in the tests. Stops at the first text that is not there exactly once.
no-llm20: for trying it out before LLM20 is on main, OPS15 without that prerequisite. Afterwards: the scripts' documents (curriculum-queue, course-progress)."""
import pathlib, shutil, subprocess, sys
R, n, date = sys.argv[1], int(sys.argv[2]), sys.argv[3]; trial = 'no-llm20' in sys.argv[4:]; HERE = pathlib.Path(__file__).parent
ID, LAST, NEXT, BATCH = f'OPS{n}', f'OPS{n - 1}', f'OPS{n + 1}', f'OPS-{n - 3}'
def sub(p, pairs, count=1):
    f = f'{R}/{p}'; t = open(f, encoding='utf8').read()
    for a, b in pairs:
        assert t.count(a) == count, (p, t.count(a), a[:120]); t = t.replace(a, b)
    open(f, 'w', encoding='utf8').write(t)
PY, DEV = "'python-code'", "'devops-explorer'"
# blueprint's activity, own activity, capabilities, visualization, minutes, the comment, summary, unit (title, summary)
L = {
 15: ('eval-dashboard', None, [PY], 'none', 60, "standard-library Python; the chats, the judge's and people's grades are made up, and the A/B test's manners are common practice, not a legal duty.",
      '換上比較短的提示，離線評估贏了，評審模型也說比較好，寄冷藏包裹的客人卻一直抱怨。從真實的問答抽樣並加權，用人工標註校正評審的分數，照事先寫好的計畫做 A/B 測試，知道為什麼不能每天偷看結果；再把回饋變成題目，找出離線評估漏掉了什麼。',
      ('上線後評估', '離線評估與線上評估的分工、每種問題各抽一些再加權、評審的兩種錯與人工標註、要幾個人和什麼時候看結果、人數不對先別看、每天偷看的代價、「沒幫助」的按鈕能說明什麼，以及離線贏了線上卻輸了該先查什麼')),
 16: ('cost-calculator', None, [PY], 'none', 60, "standard-library Python; every price, token count and rate is made up, and no provider's figure is given.", None, None),
 17: ('case-study-board', None, [PY], 'none', 60, "standard-library Python; keys, customers and files are invented, the law only in principles and waiting for a professional's review.", None, None),
 18: ('decision-simulation', 'monitoring-dashboard', [PY, DEV], 'none', 60, 'on one dashboard with its incident (D3) and standard-library Python; the case, the customers and every number are made up.', None, None),
 19: ('monitoring-dashboard', 'monitoring-dashboard', [PY, DEV], 'none', 60, 'on one error budget (D6) and standard-library Python; every chat, price and speed is made up.', None, None),
 20: ('challenge-stages', 'challenge-stages', [PY, "'terminal'", DEV, "'visualization'"], 'challenge-stages', 120, 'the capstone: a terminal, a rollout plan, an alert rule and standard-library Python (OPS_CAPSTONE in schema.ts).', None, None),
}
TEXT = {
 16: ('帳單七萬多元，有人想換便宜的模型，有人想縮短文件，沒有人先看錢花在哪裡。把一次回答的費用拆開，再比較提示快取、語意快取、批次 API 與模型分級路由各省在哪一項、會多付出什麼；注意別人的回答不能從快取拿給另一位客人；最後讓花費突然變大時當天就有人知道，並分清楚通知和自動停用。',
      ('成本', '一次回答的帳單逐項拆開、以解決一個問題的費用當單位成本、提示快取的期限與命中、語意快取答錯與外洩的風險、可以等的工作改用批次、依難度路由到不同大小的模型，以及花費的通知與自動停用')),
 17: ('客戶的問卷問：電話會不會送給供應商、對話留多久、模型檔從哪裡來、誰看過對話。把每一題變成可以檢查的步驟：掃描程式、日誌與提示裡的金鑰，送給模型前把個資換成代號，到期時刪掉每一份副本，不載入就看出模型檔會呼叫什麼，並讓改過的稽核紀錄看得出來。法規只談原則，待專業人士審閱，不是法律意見。',
      ('安全與法規遵循', '金鑰漏在程式、日誌與提示的哪裡、送給模型前把個資換成代號再換回來、保存期限與每一份副本、不載入就檢查模型檔、看得出被改過的稽核紀錄，以及法規常見的要求可以拿出什麼證據（待專業人士審閱，不是法律意見）')),
 18: ('助理答應客人公司沒有的全額賠償，失敗率與回答時間卻完全正常，五十二分鐘後才由客服發現。先查提示、文件、模型哪一個變了，再比較五種止血各讓多少人去排隊；設定檔壞掉時不讓退費又打開；照版本而不是照時間，找出要主動更正的客人；最後把事故裡的問題變成下一次發布前的題目。',
      ('事故應變', '指標正常時的錯誤回答、先查哪一個變了、分主題的開關與降級、止血與排隊的取捨、止血、恢復與更正三個時刻、受影響客人的名單與保存期限，以及把事故變成發布前的題目')),
 19: ('主管問三件事：現在做得夠好嗎、下週可以發布嗎、十二週後要幾台 GPU。先把可用性、延遲與品質的「好」寫成數字，知道百分位為什麼不能平均、品質要評幾題才看得出來；再用剩下的錯誤預算決定從多少流量開始發布；最後預測幾週後的尖峰，模擬排隊算出要幾台、哪一週要訂、一個月多花多少錢。',
      ('目標與容量', 'AI 服務的三個目標與哪些算失敗、百分位為什麼不能平均、品質目標要評幾題、用錯誤預算決定從多少流量開始發布、幾週後的尖峰與最晚的訂購時間，以及照延遲的目標算要幾台與多少錢')),
 20: ('把一個新的系統送上線：模型看包裹的照片找出破損。從訂目標、打包、漸進式發布、監控與抽樣、成本與應變手冊，走到上線審查，最後寫出一份報告，說明可不可以上線、還缺什麼、有哪些風險。',
      ('綜合專題', '把檢查包裹照片的系統送上線：訂目標、打包、漸進式發布、監控與抽樣、成本與應變，最後寫出上線審查報告')),
}
blueprint, activity, caps, visual, minutes, comment, summary, unit = L[n]
if summary is None: summary, unit = TEXT[n]
shape = f"  {ID}: {{ blueprint: '{blueprint}', " + (f"activity: '{activity}', " if activity else '') + f"capabilities: [{', '.join(caps)}], visualization: '{visual}' }},"
shutil.copy(HERE / f'content/{ID}.ts', f'{R}/src/content/curriculum/content/{ID}.ts')
for f in (HERE / 'tests').glob(f'ops{n}-*'): shutil.copy(f, f'{R}/tests/{f.name}')
C = 'src/content/curriculum'
sub(f'{C}/index.ts', [(f"import {{ {LAST} }} from './content/{LAST}';\n", f"import {{ {LAST} }} from './content/{LAST}';\nimport {{ {ID} }} from './content/{ID}';\n"), (f' {LAST},', f' {LAST}, {ID},')])
def after(p, start, new):
    f = f'{R}/{p}'; lines = open(f, encoding='utf8').read().split('\n'); i = [k for k, l in enumerate(lines) if l.startswith(start)]; assert len(i) == 1, (p, len(i), start)
    lines[i[0] + 1:i[0] + 1] = new; open(f, 'w', encoding='utf8').write('\n'.join(lines))
after(f'{C}/lessons.ts', f'  {LAST}: {{ blueprint:', [shape])
made = f"opsFromBlueprint('{ID}', '{summary}', {minutes})"
last = f"  opsFromBlueprint('{LAST}', " if not (trial and n == 16) else "  { ...opsFromBlueprint('OPS15', "
after(f'{C}/lessons.ts', last, [f'  // {BATCH} ({date}): {ID}, {comment}', f"  {{ ...{made}, prerequisites: ['OPS13'] }}," if trial and n == 15 else f'  {made},'])
f = f'{R}/{C}/units.ts'; lines = open(f, encoding='utf8').read().split('\n'); i = [k for k, l in enumerate(lines) if f"'{LAST}'] }}," in l]; assert len(i) == 1, ('units', len(i))
lines[i[0] + 1:i[0] + 1] = [f"    {{ title: '{unit[0]}', summary: '{unit[1]}', lessonIds: ['{ID}'] }},"]; open(f, 'w', encoding='utf8').write('\n'.join(lines))
mark, said = (f'OPS-{n - 4}: {LAST}', f'OPS-{n - 4}: {LAST}, {BATCH}: {ID}')
sub('tests/region-overview.test.ts', [(mark + ')', said + ')')]); sub('tests/world.test.ts', [(mark + ')', said + ')')])
sub('tests/curriculum.test.ts', [(f'expect(OPS_DONE).toBe({n - 1});', f'expect(OPS_DONE).toBe({n});'), (f'{mark}\n', f'{mark}; {BATCH}: {ID}\n')])
if DEV in caps: # the lists of the lessons with the devops-explorer, and of the monitoring-dashboard lessons
    was = {18: 'OPS14', 19: 'OPS18', 20: 'OPS19'}[n]; sub('tests/curriculum.test.ts', [(f"'{was}']);", f"'{was}', '{ID}']);")])
    if n < 20: sub('tests/devops-capability.test.ts', [(f"'{was}', 'CICD11', 'CICD12', 'KUB12', 'KUB13', 'KUB14']", f"'{was}', '{ID}', 'CICD11', 'CICD12', 'KUB12', 'KUB13', 'KUB14']"), (f"['{was}', true, false], ['CICD11', true, false]", f"['{was}', true, false], ['{ID}', true, {'true' if n == 19 else 'false'}], ['CICD11', true, false]" )])
sub('e2e/curriculum.spec.ts', [(f'(OPS01–{LAST} since OPS-{n - 4})', f'(OPS01–{ID} since {BATCH})')])
import json
b = next(l for l in json.load(open(f'{R}/src/content/world/planning-data.json', encoding='utf8'))['plannedLessons'] if l['lessonId'] == ID); js = lambda xs: '[' + ', '.join(f"'{x}'" for x in xs) + ']'
need = ['OPS13'] if trial and n == 15 else b['prerequisites']
f = f'{R}/tests/ops-capability.test.ts'; t = open(f, encoding='utf8').read(); t = t.replace(f"'{LAST}'])", f"'{LAST}', '{ID}'])").replace(f"'{LAST}']) {{", f"'{LAST}', '{ID}']) {{").replace(f'OPS01–{LAST}', f'OPS01–{ID}')
q = f"'{activity}'" if activity else 'null'; row = f"    expect(row('{ID}')).toEqual(['{blueprint}', {q}, [{', '.join(caps)}], '{visual}']);\n"; langs = "['Python']" if PY in caps else '[]'
P = [(f"tests/ops{n - 1}-numbers.test.ts).\n */", f"tests/ops{n - 1}-numbers.test.ts);\n * {BATCH} {ID} (its numbers: tests/ops{n}-numbers.test.ts).\n */")]
for a, b2 in P: assert t.count(a) == 1, (t.count(a), a); t = t.replace(a, b2)
def line_after(start, new):
    global t; ls = t.split('\n'); i = [k for k, l in enumerate(ls) if l.startswith(start)]; assert len(i) == 1, (len(i), start); ls[i[0] + 1:i[0] + 1] = [new.rstrip('\n')]; t = '\n'.join(ls)
line_after(f"    expect(row('{LAST}'))", row); line_after(f"    expect(outline('{LAST}')).toMatchObject", f"    expect(outline('{ID}')).toMatchObject({{ prerequisites: {js(b['prerequisites'])}, recommended: {js(b['recommended'])} }});"); line_after(f"      ['{LAST}', [", f"      ['{ID}', [{', '.join(caps)}], {q}, {langs}, {'true' if n == 20 else 'false'}, false],")
U = t.index("expect(UNITS['ai-engineering']).toMatchObject(["); e = t.index(']);', U); t = t[:e] + f", {{ title: '{unit[0]}', lessonIds: ['{ID}'] }}" + t[e:]
T = [(f'planned.slice(0, {n - 1})', f'planned.slice(0, {n})'), (f'planned.slice({n - 1})', f'planned.slice({n})')]
if n < 20: T += [(f'refuses {ID} onwards', f'refuses {NEXT} onwards'), (f"outline('{ID}')).toThrow(/{ID}: no", f"outline('{NEXT}')).toThrow(/{NEXT}: no")]
else: T += [('refuses OPS20 onwards (not mapped yet) and lessons of other islands', 'refuses lessons of other islands'), ("    expect(() => outline('OPS20')).toThrow(/OPS20: no ai-engineering lesson shape/);\n", ''), ('written in id order and in its units; the rest stay planned outlines without a page', 'written in id order and in its units')]
for a, b2 in T: assert t.count(a) == 1, (t.count(a), a); t = t.replace(a, b2)
open(f, 'w', encoding='utf8').write(t)
was = 'OPS12' if n == 15 else LAST; sub('tests/python-capability.test.ts', [(f"'{was}']);", f"'{was}', '{ID}']);")]) # all six have Python
if n == 18: sub('tests/python-capability.test.ts', [("(l.lessonId === 'OPS12' && l.capabilities", "(['OPS12', 'OPS18'].includes(l.lessonId) && l.capabilities"), ('OPS12 has the pipelines over the days beside its Python.', 'OPS12 has the pipelines over the days beside its Python; OPS-15, OPS-16: OPS18 and OPS19 their dashboard; OPS-17: the capstone, OPS20, all four.')])
if n == 19: sub('tests/python-capability.test.ts', [("['OPS12', 'OPS18'].includes", "['OPS12', 'OPS18', 'OPS19'].includes")])
if n == 20: # the island is complete: its status in the three tests that name it
    sub('tests/python-capability.test.ts', [("'python-code,devops-explorer'));", "'python-code,devops-explorer')\n        || (l.lessonId === 'OPS20' && l.capabilities.join() === 'python-code,terminal,devops-explorer,visualization'));")])
    sub('tests/world-config.test.ts', [("completedIslands: ['ai-engineering'] }, progress(ids('OPS', 20)))).toBe(false);", "completedIslands: ['ai-agents'] }, progress(ids('AG', 25)))).toBe(false);\n    expect(meetsCondition({ completedIslands: ['ai-engineering'] }, progress(ids('OPS', 20)))).toBe(true);")])
    S14 = "'ai-engineering')).toMatchObject({ status: 'available', mapState: 'planned' })"
    sub('tests/ops-capability.test.ts', [(S14, S14.replace('available', 'complete'))])
    sub('tests/region-overview.test.ts', [("expect(island).toMatchObject({ status: 'available', published: openOnIsland('ai-engineering')", "expect(island).toMatchObject({ status: 'complete', published: openOnIsland('ai-engineering')"), ('OPS open since OPS-1,', 'OPS complete since OPS-17,')])
    sub('tests/world.test.ts', [("'deep-learning', 'ui-design'", "'deep-learning', 'ai-engineering', 'ui-design'"), ("'generative-ai', 'ai-engineering']);", "'generative-ai']);"), ('OPS open (OPS-1), ', 'OPS complete (OPS-17), '), (S14, S14.replace('available', 'complete'))])
if n == 20: subprocess.run(['patch', '-p1', '--no-backup-if-mismatch', '-i', str(HERE / 'ops20-shared-files.patch')], cwd=R, check=True)
print('registered', ID)
