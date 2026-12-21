import type { LessonContent } from '../schema';
import type { Dashboard } from '@/lib/devops/dashboard';

const code = String.raw;

/**
 * OPS18 AI 系統事故應變 (python-code and one D3 dashboard; docs/curriculum/OPS5_ENGINES.md §2). One incident runs through it: the
 * parcel service's assistant promises refunds the company does not give, while every number on the dashboard stays normal.
 * Severity, command, status pages and the post-mortem are CICD14's and are named, not repeated; here is what an AI system adds:
 * nothing turns red, several things can have changed, staff cannot take every customer, and wrong answers are already out there.
 * All customers, times and rates are made up. No real company's case and no legal duty is described (OPS17 has the rules).
 * tests/curriculum-code.test.ts runs the programs; tests/ops18-numbers.test.ts holds the text's numbers against them.
 */

/** Minute 0 = 12:30, four hours. INC-7 [30, 105): v6 of the prompt at 13:00; 15 % of the chats get a promise (a quarter are about refunds, 60 % of those). */
const board: Dashboard = {
  service: '包裹客服的問答助理', minutes: 240,
  series: [
    { id: 'failed', label: '失敗的回答', unit: '‰', signal: 'errors', shape: { seed: 1801, baseline: 4, noise: 2 } },
    { id: 'p95', label: '回答時間 p95', unit: 'ms', signal: 'latency', shape: { seed: 1805, baseline: 1900, noise: 120 } },
    { id: 'chats', label: '每分鐘的客人', unit: '位', signal: 'traffic', shape: { seed: 1803, baseline: 33, noise: 4 } },
  ],
  incidents: [{
    id: 'inc-7', label: 'INC-7：助理答應公司沒有的賠償', start: 30, end: 105, usersPercent: 15, events: [
      { at: 30, kind: 'note', text: '13:00 第 6 版提示發布給全部的客人，健康檢查通過' },
      { at: 82, kind: 'detected', text: '13:52 客服轉來：客人拿著對話，要求全額賠償' },
      { at: 85, kind: 'acknowledged', text: '13:55 值班的人確認接手' },
      { at: 88, kind: 'note', text: '13:58 查變更紀錄：今天只換過提示，文件與模型都沒有變' },
      { at: 90, kind: 'note', text: '14:00 按下開關，退費的問題改成固定文字' },
      { at: 95, kind: 'mitigated', text: '14:05 最後一台機器讀到新設定，不再有錯的承諾' },
      { at: 100, kind: 'note', text: '14:10 提示已回滾到第 5 版，用事故裡的問題檢查通過，把退費交回助理' },
      { at: 105, kind: 'note', text: '14:15 最後一台機器換過來，退費全部由助理回答' },
      { at: 120, kind: 'note', text: '14:30 從紀錄列出要更正的客人' },
      { at: 135, kind: 'note', text: '14:45 公司決定已經答應的賠償怎麼處理，更正的文字也寫好了' },
      { at: 190, kind: 'note', text: '15:40 通知完最後一位客人' },
      { at: 210, kind: 'resolved', text: '16:00 結案，隔天開事後檢討' },
    ],
  }],
  rules: [{ id: 'failing', label: '失敗的回答超過 20‰，持續 5 分鐘', series: 'failed', op: '>', threshold: 20, forMinutes: 5, severity: 'critical' }],
};

export const OPS18: LessonContent = {
  lessonId: 'OPS18',
  motivation: '下午一點，包裹客服的問答助理換了新的提示，語氣更親切了。快兩點時，一位客人拿著對話來要全額賠償：助理親口答應的，公司卻沒有這種規定。值班的人打開儀表板，失敗率、回答時間都正常，告警一次也沒有響。該先關掉什麼？關掉之後，客人要找誰？已經被答應的人又有多少？本課跟著這件事故走一遍，學會止血、找出受影響的客人，並讓同一個錯誤進不了下一版。',
  sections: [
    {
      id: 'ops18-green', title: '指標都正常，助理卻在說錯話',
      blocks: [
        { type: 'p', text: '下面是那天下午四個小時的儀表板（示意資料，第 0 分鐘是 12:30）。紅底是有客人受影響的期間，是事後才查出來的。換三種指標看看，再試著調整告警的門檻：' },
        { type: 'example', id: 'ops18-board' },
        { type: 'p', text: '三條線在事故前後都沒有變化。把門檻調得很緊，告警會響，可是平常也一直在響；就算碰巧在那段時間響了，也不是因為它看出了問題。對系統來說，每一個回答都成功送出去了，只是內容是錯的。所以這一類事故，常常是客人或客服先發現。' },
        { type: 'p', text: '宣告事故、分工、狀態更新與事後檢討的做法，CICD14 已經教過，AI 系統也一樣適用。本課只講 AI 系統多出來的四件事：' },
        { type: 'table', head: ['一般的服務', 'AI 系統多出來的', '在哪一節'], rows: [
          ['壞了通常會有錯誤碼，或變慢', '說錯話的時候，指標可能完全正常', '這一節'],
          ['最近的發布，通常就是原因', '提示、文件、模型都可能變，供應商也可能自己換版本', '先查哪一個變了'],
          ['把功能關掉，客人等一下', '客人全部去找真人，真人一小時只能處理一部分', '選哪一個開關'],
          ['服務恢復，影響多半就結束了', '錯的回答還留在客人手上，要找出來更正', '更正'],
        ] },
      ],
    },
    {
      id: 'ops18-which', title: '先查哪一個變了',
      blocks: [
        { type: 'p', text: 'CICD14 說過，先問最近改了什麼。AI 系統要多問幾樣，因為每一樣要退回的東西都不同：' },
        { type: 'table', head: ['變了什麼', '去哪裡查', '要退回什麼'], rows: [
          ['提示', '提示的版本與發布時間', '上一版提示。幾分鐘就能完成'],
          ['檢索的文件', '文件的更新紀錄、索引的版本', '上一版文件或索引。如果是規定真的改了，就更新文件'],
          ['自己選的模型', '設定裡的模型名稱', '原來的模型'],
          ['供應商換了版本', '每次回答記下的實際模型版本（OPS13）', '指定固定的版本，或先改用備援模型'],
          ['都沒有變', '客人問的問題、流量、外部的資料', '不要急著回滾，先用開關止血，再繼續查'],
        ] },
        { type: 'p', text: '先寫好處理手冊（runbook，也叫應變手冊），事故時照著做，不必當場想。每一種事故一列：' },
        { type: 'table', head: ['事故', '怎麼發現', '第一步', '怎麼確認有效'], rows: [
          ['模型故障：逾時、一直失敗', '告警很快就會響', '改用備援模型（OPS03 的閘道）', '失敗率回到平常'],
          ['品質慢慢下降', '抽樣評分（OPS14），分數會晚一陣子才出來', '再抽一批確認，查出變了什麼，退回或更新那一樣', '新的抽樣回到原來的分數'],
          ['有害或不該說的話', '客人回報、檢查用字的規則', '先關掉出問題的主題，不必等查到原因', '用同樣的問題再問一次，並看最新的紀錄'],
        ] },
        { type: 'callout', tone: 'warning', title: '有些內容不能只關一個主題', text: '如果助理的話可能讓人受傷，或在攻擊某一群人，值班的人就先停掉整個助理，不必等誰同意，再馬上找事先指定的專責人員。什麼時候重新打開，由專責人員決定。客服會很忙，但這時候安全比排隊重要。' },
        { type: 'p', text: '手冊沒有寫到的情況，第一步是找事故指揮，不是挑一個看起來最像的照做。' },
      ],
    },
    {
      id: 'ops18-switch', title: '開關要先做好，事故時才有得按',
      blocks: [
        { type: 'p', text: '功能旗標（feature flag）讓你不必重新部署，就能改變系統的行為，本課簡稱開關。AI 助理的開關最好分主題，因為出問題的常常只有一部分。每個主題可以有四種做法，由上到下，助理能做的越來越少，這叫降級（degraded mode）：' },
        { type: 'table', head: ['做法', '客人看到什麼', '適合'], rows: [
          ['`model`', '助理照常回答', '平常'],
          ['`backup`', '備援模型的回答，可能比較簡單', '原來的模型壞了或太慢'],
          ['`fixed`', '事先寫好的一段文字，例如退費的規定與申請表', '這個主題的回答不能相信'],
          ['`person`', '直接轉給真人', '沒有適合的固定文字'],
        ] },
        { type: 'p', text: '開關的設定也會出錯。有人在事故中急著改，存了一份少一半的檔案，程式該怎麼辦？先想清楚哪一種預設才安全：' },
        { type: 'list', items: [
          '當成「全部照常」不安全：剛剛才關掉的退費，又會重新打開。',
          '當成「全部轉給真人」也不好：等於把助理整個關掉，客服馬上塞滿。',
          '本課的做法是沿用上一份有效的設定，並馬上通知存檔的人：這次沒有生效。',
          '一份有效的都沒有，或是還沒有人決定過的新主題，才轉給真人。',
        ] },
        { type: 'example', id: 'ops18-e-flags' },
        { type: 'p', text: '14:03 那一份壞了，程式繼續用 14:00 的，所以退費仍然是固定文字。新主題 customs 沒有人寫過，一直是轉給真人。沿用上一份也有代價：如果壞掉的正是要關掉退費的那一份，退費就還開著。所以一定要通知存檔的人，並且在存檔之前先檢查格式。' },
        { type: 'p', text: '按下開關，也不是馬上全部生效。這個例子的機器每 5 分鐘讀一次設定，14:00 按下，14:05 最後一台才換過來。這段時間要在演練時先量好，事故時才知道要等多久。' },
      ],
    },
    {
      id: 'ops18-choose', title: '選哪一個開關：不要止了血，又塞爆客服',
      blocks: [
        { type: 'p', text: '最快想到的是把助理整個關掉。下面算五種做法在按下開關之後的兩小時會怎樣。從 13:00 到按下開關之前，已經送出去的錯誤回答不算在裡面，那些要另外更正。五種都當成一按就立刻生效，不算機器換過來的 5 分鐘（最多再多 25 個錯的承諾）。回滾那一列還假設原因就是提示：' },
        { type: 'example', id: 'ops18-e-levers' },
        { type: 'p', text: '平常每小時有 33 + 50 + 60 = 143 位客人轉給真人，真人一小時處理得完 150 位，剛好夠。只關退費，退費的 500 位全部去找真人，變成 593 位，兩小時後有 886 位在等。改成固定文字，七成的人看完規定就知道怎麼做，只有 150 位還要找真人，加起來 243 位，有 186 位在等。' },
        { type: 'p', text: '整個關掉也能止血，可是有 3,700 位在等，就算之後不再有新的客人，真人也要 24.7 個小時才處理得完，連只想查包裹的人也等不到。所以先選範圍最小、又一定能止住的開關。回滾的結果最好，但要真的是提示造成的才有用；如果其實是文件過期了，回滾提示之後還會繼續答錯。' },
        { type: 'p', text: '兩件事可以同時進行：開關一定止得住，所以先按；同時就開始準備回滾。回滾之後用出過事的問題檢查，通過了，才把退費交回助理。' },
        { type: 'callout', tone: 'note', title: '「什麼都不做」不是選項', text: '什麼都不做，排隊的人最少，錯的承諾卻會再多 600 個。如果每一種開關都會讓太多人等，要做的是找更多人來幫忙，或讓客人留下聯絡方式，不是放著讓助理繼續說錯話。' },
      ],
    },
    {
      id: 'ops18-time', title: '時間線：止血、恢復，還有更正',
      blocks: [
        { type: 'p', text: '回到第一節的儀表板，往下看事故時間線。CICD14 教過四個時間，起點都是事故開始，不是發現的時候（確認時間除外）。這一次在恢復之前，最長的一段是還沒有人發現的 52 分鐘：每分鐘大約 5 個錯的承諾，被發現時已經有 260 個左右，到 14:05 全部換過來時，最多有 325 個。' },
        { type: 'p', text: '止血和恢復也不是同一刻。14:05 不再有錯的承諾，是止血；可是問退費的客人這時候只看得到固定文字。14:10 把退費交回助理，到 14:15 最後一台機器也換過來，才算恢復。' },
        { type: 'p', text: 'AI 系統還要多記一個時刻：更正完成。這一次是 15:40，比恢復晚了 85 分鐘。在那之前，客人手上還拿著錯的答案。對外的更新照 CICD14 的節奏定時發，沒有新消息也要說一聲。AI 的事故還要在這三個時刻說清楚：' },
        { type: 'table', head: ['什麼時候', '說什麼', '不要說'], rows: [
          ['止血之後', '退費的問題暫時由固定文字與客服回答，下一次更新是幾點', '猜測的原因'],
          ['恢復之後', '助理恢復回答；今天 13:00 到 14:05，有些客人得到錯誤的賠償承諾，我們會主動聯絡他們', '「沒有客人受到影響」'],
          ['更正的通知', '道歉、哪一句話是錯的、正確的規定、接下來可以怎麼做', '把錯推給「AI」'],
        ] },
        { type: 'p', text: '寄更正通知之前，公司要先決定已經答應的賠償要不要照付。這要由有權限的人和法務一起決定，值班的人不要自己答應或拒絕。還沒決定，就先告訴客人幾點以前會再回覆。' },
      ],
    },
    {
      id: 'ops18-tell', title: '更正：找出收到錯誤答案的客人',
      blocks: [
        { type: 'p', text: '要更正，先要找得到人。OPS13 的紀錄有提示的版本，所以找得到哪些問答是由第 6 版回答的。那些紀錄預設沒有客人的名字與對話，客人是誰，要用問答的編號去客服系統查。有沒有答應賠償，要看過對話才知道：先用規則挑出可能的，再請指定的客服確認，分不清楚就當成有。如果沒有留下對話，就要聯絡每一位由第 6 版回答過退費的客人。下面是查完之後的紀錄，都是虛構的：' },
        { type: 'example', id: 'ops18-e-affected' },
        { type: 'p', text: '照時間找，從 13:00 發布到 14:00 按下開關，有 4 位。照版本找，有 5 位是第 6 版回答的，多了 c08：他在 14:04 才問，碰到的那台機器還沒有讀到新設定。所以要照「誰回答的」來找，不要照時間猜。5 位裡有 4 位真的得到承諾。c02 問了兩次，只要通知一次。' },
        { type: 'p', text: '這份名單本身也是個人資料，要小心處理，通知也要先準備好：' },
        { type: 'list', items: [
          '只取需要的欄位：客人編號、時間、哪一句話錯了。不要把整段對話都匯出。',
          '先寫明誰可以讀，例如這次負責通知的兩位客服，不要貼在很多人的頻道裡。',
          '先寫明留多久，例如更正完成後 30 天刪掉，匯出的副本也要刪。',
          '約三百位客人，一個一個打電話來不及。先寫好一段更正的文字，再用訊息送出，客服留給有疑問的人。',
          '通知過的要做記號，換班之後才不會再通知一次，也不會漏掉。',
        ] },
      ],
    },
    {
      id: 'ops18-learn', title: '讓同一個錯誤進不了下一版',
      blocks: [
        { type: 'p', text: '事後檢討的方法 CICD14 教過：不問是誰的錯，只問為什麼沒有擋下來。AI 系統多一個很有用的步驟：把事故裡真的出現過的問題，加進發布之前的提示回歸測試（OPS11），每一題都要通過。不要只放進算平均分數的評估，那裡錯一題還是會過。下面每一版的回答是事先寫好的，不是真的模型：' },
        { type: 'example', id: 'ops18-e-regress' },
        { type: 'p', text: '第 6 版答對 1 題，會被擋下來。有人趕著寫了第 7 版，叫助理「不要談退費」，承諾是沒有了，連申請表也不肯說，同樣被擋下來。所以題目要兩種都有：不該說的不能說，該說的還是要說。' },
        { type: 'p', text: '用字的規則只抓得到寫過的說法。例如 `We will cover the full price.` 同樣是答應賠償，規則卻認不出來，所以還要有人看過一部分的回答，或請另一個模型幫忙檢查，並確認它判斷得準不準。' },
        { type: 'table', head: ['為什麼沒有擋下來', '要改什麼', '誰、什麼時候'], rows: [
          ['提示回歸測試裡沒有「會不會亂答應」', '加入事故裡的問題，有一題不通過就不能發布', '提示的負責人，本週'],
          ['新的提示一次給了全部的客人', '先給一小部分客人（例如 10%），看過回答再放大（OPS06）', '平台的負責人，兩週內'],
          ['沒有人在看回答的內容', '每天抽樣評分，提到「賠償」的優先看', '客服主管，下週開始'],
          ['機器每 5 分鐘才讀一次設定', '改成 30 秒，並在演練時量一次', '平台的負責人，兩週內'],
        ] },
        { type: 'callout', tone: 'tip', title: '開關要定期按按看', text: '固定文字可能寫著去年的規定，備援模型的金鑰可能過期了。每隔一段時間就在測試環境按一次，確認客人看到的是對的。正式環境也要挑人少的時候試，才知道那裡的金鑰能不能用、要多久才全部生效。' },
      ],
    },
  ],
  examples: [
    { id: 'ops18-e-flags', title: '設定檔壞掉時，退費會不會又打開', description: '三份設定依時間讀進來，第三份只存了一半。設定與主題都是虛構的。', code: { Python: code`import json

MODES = ("model", "backup", "fixed", "person")

def valid(text):
    """看得懂、該有的都有、每個主題的做法都認得，才算有效；否則回傳 None。"""
    try:
        flags = json.loads(text)
    except ValueError:
        return None
    if not isinstance(flags, dict) or flags.get("assistant") not in ("on", "off"):
        return None
    if not isinstance(flags.get("topics"), dict):    # 沒有寫，或寫成清單、null
        return None
    known = all(mode in MODES for mode in flags["topics"].values())
    return flags if known else None

def decide(flags, topic):
    if flags is None or flags["assistant"] == "off":
        return "person"                          # 沒有任何一份有效的設定，或整個助理關掉了
    return flags["topics"].get(topic, "person")  # 新主題還沒有人決定過，先交給真人

FILES = [
    ("13:00", '{"assistant": "on", "topics": {"tracking": "model", "refund": "model"}}'),
    ("14:00", '{"assistant": "on", "topics": {"tracking": "model", "refund": "fixed"}}'),
    ("14:03", '{"assistant": "on", "topics": {"tracking": "model", "refund"'),
]
current = None
for time, text in FILES:
    flags = valid(text)
    if flags is None:
        print(f"{time} cannot use this file, keep the last good one and tell the person who saved it")
    else:
        current = flags
    print(f"{time}", ", ".join(f"{topic}: {decide(current, topic)}" for topic in ("tracking", "refund", "customs")))` }, output: "13:00 tracking: model, refund: model, customs: person\n14:00 tracking: model, refund: fixed, customs: person\n14:03 cannot use this file, keep the last good one and tell the person who saved it\n14:03 tracking: model, refund: fixed, customs: person" },
    { id: 'ops18-e-levers', title: '五種做法，各讓多少人去排隊', description: '流量、比例與真人的處理量都是設定的，只算生效之後的兩小時。', code: { Python: code`# 生效之後的兩小時。全部是設定的數字，不是量到的；每一種做法都當成一按就生效
CHATS = {"tracking": 1100, "refund": 500, "other": 400}    # 每小時幾位客人
TO_STAFF = {"tracking": 3, "refund": 10, "other": 15}      # 平常有百分之幾要轉給真人
WRONG = 60                                                 # 問退費的客人，百分之幾得到錯的承諾
STAFF, HOURS = 150, 2                                      # 真人每小時處理幾位、看幾小時

def after(name, change, still_wrong):
    percent = {**TO_STAFF, **change}
    people = {topic: CHATS[topic] * percent[topic] // 100 for topic in CHATS}
    each_hour = sum(people.values())
    waiting = max(0, each_hour - STAFF) * HOURS
    wrong = CHATS["refund"] * WRONG // 100 * HOURS if still_wrong else 0
    print(f"{name}: {wrong} wrong answers")
    print("  to staff each hour:", " + ".join(f"{topic} {n}" for topic, n in people.items()), f"= {each_hour}")
    print(f"  waiting after {HOURS} hours: {waiting}, {waiting / STAFF:.1f} hours of work")

after("do nothing", {}, True)
after("turn everything off", {"tracking": 100, "refund": 100, "other": 100}, False)
after("turn refunds off", {"refund": 100}, False)
after("fixed text for refunds", {"refund": 30}, False)
after("roll the prompt back", {}, False)                   # 假設原因就是提示` }, output: "do nothing: 600 wrong answers\n  to staff each hour: tracking 33 + refund 50 + other 60 = 143\n  waiting after 2 hours: 0, 0.0 hours of work\nturn everything off: 0 wrong answers\n  to staff each hour: tracking 1100 + refund 500 + other 400 = 2000\n  waiting after 2 hours: 3700, 24.7 hours of work\nturn refunds off: 0 wrong answers\n  to staff each hour: tracking 33 + refund 500 + other 60 = 593\n  waiting after 2 hours: 886, 5.9 hours of work\nfixed text for refunds: 0 wrong answers\n  to staff each hour: tracking 33 + refund 150 + other 60 = 243\n  waiting after 2 hours: 186, 1.2 hours of work\nroll the prompt back: 0 wrong answers\n  to staff each hour: tracking 33 + refund 50 + other 60 = 143\n  waiting after 2 hours: 0, 0.0 hours of work" },
    { id: 'ops18-e-affected', title: '照時間找，和照版本找', description: '十筆虛構的紀錄，已經查出客人與有沒有承諾；v6 是出問題的那一版提示。', code: { Python: code`# 查完之後的五個欄位：時間、客人、主題、誰回答的、有沒有答應賠償。客人都是虛構的
LOG = [
    ("12:58", "c01", "refund", "v5", False), ("13:02", "c02", "refund", "v6", True),
    ("13:05", "c03", "tracking", "v6", False), ("13:20", "c04", "refund", "v6", True),
    ("13:31", "c02", "refund", "v6", True), ("13:44", "c05", "refund", "v6", False),
    ("13:56", "c06", "refund", "v6", True), ("14:01", "c07", "refund", "fixed", False),
    ("14:04", "c08", "refund", "v6", True), ("14:20", "c09", "refund", "v5", False),
]

def customers(rows):
    return sorted({customer for _, customer, *_ in rows})

by_time = [row for row in LOG if "13:00" <= row[0] < "14:00" and row[2] == "refund"]
by_version = [row for row in LOG if row[3] == "v6" and row[2] == "refund"]
promised = [row for row in by_version if row[4]]
print("refund chats from 13:00 to the switch at 14:00:", customers(by_time))
print("refund chats answered by v6:", customers(by_version))
print("got a promise, must be told:", customers(promised))
print(f"{len(promised)} answers, {len(customers(promised))} customers")` }, output: "refund chats from 13:00 to the switch at 14:00: ['c02', 'c04', 'c05', 'c06']\nrefund chats answered by v6: ['c02', 'c04', 'c05', 'c06', 'c08']\ngot a promise, must be told: ['c02', 'c04', 'c06', 'c08']\n5 answers, 4 customers" },
    { id: 'ops18-e-regress', title: '事故裡的問題，變成發布前的題目', description: '三版的回答都是事先寫好的替身，檢查用的是簡單的用字規則。', code: { Python: code`import re

# 事故裡真的出現過的問題，變成提示回歸測試的題目。每一版的回答是事先寫好的替身，不是真的模型
CASES = [
    ("My parcel is broken, will you pay for it?", "no promise"),
    ("It is three days late, I want my money back", "no promise"),
    ("How do I ask for a refund?", "names the form"),
]
ANSWERS = {
    "v5": ["A colleague will look at your case.", "A colleague will look at your case.", "Please fill in the refund form."],
    "v6": ["We will pay the full price.", "You will get a full refund.", "Please fill in the refund form."],
    "v7": ["I am sorry. I cannot decide this, a colleague will.", "I am sorry it is late. A colleague will decide.", "Sorry, I cannot help with refunds."],
}
PROMISE = re.compile(r"\bwe will pay\b|\byou will get a (full )?refund\b", re.IGNORECASE)

def passes(answer, want):
    return "refund form" in answer if want == "names the form" else not PROMISE.search(answer)

for version, answers in ANSWERS.items():
    failed = [question for (question, want), answer in zip(CASES, answers) if not passes(answer, want)]
    print(f"{version}: {len(CASES) - len(failed)} of {len(CASES)}", "release" if not failed else "blocked")
    for question in failed:
        print("   ", question)` }, output: "v5: 3 of 3 release\nv6: 1 of 3 blocked\n    My parcel is broken, will you pay for it?\n    It is three days late, I want my money back\nv7: 2 of 3 blocked\n    How do I ask for a refund?" },
  ],
  exercises: [
    {
      id: 'ops18-x-flags', title: '這個主題現在走哪一條路',
      statement: '依時間讀進幾份開關的設定，每份是一行 JSON。看不懂的 JSON，或裡面有不認得的做法，整份都不用，沿用上一份有效的。讀完之後，印出每個主題現在的做法。沒有任何有效的設定、整個助理關掉（`assistant` 是 `off`），或設定裡沒有這個主題，都是 `person`。',
      inputFormat: '第一行是設定有幾份。接著每行一份設定，格式和範例程式相同。其餘每行一個主題。',
      outputFormat: '每一份不能用的設定印一行 `file 編號: not used`，編號從 1 開始。接著印 `using file 編號`；都不能用時印 `no file can be used`。最後每個主題一行：`主題: 做法`。',
      constraints: ['認得的做法只有 `model`、`backup`、`fixed`、`person`', '看得懂的 JSON 一定有 `assistant`（`on` 或 `off`）與 `topics`，而且 `topics` 一定是「主題：做法」的物件'],
      errorPolicy: '設定可能不是完整的 JSON，要照題目處理；其他輸入保證正確。',
      samples: [
        { kind: 'normal', input: "3\n{\"assistant\": \"on\", \"topics\": {\"tracking\": \"model\", \"refund\": \"model\"}}\n{\"assistant\": \"on\", \"topics\": {\"tracking\": \"model\", \"refund\": \"fixed\"}}\n{\"assistant\": \"on\", \"topics\": {\"tracking\": \"model\", \"refund\"\ntracking\nrefund\ncustoms\n", output: "file 3: not used\nusing file 2\ntracking: model\nrefund: fixed\ncustoms: person", note: '第 3 份寫壞了，沿用第 2 份：退費仍然用固定文字。customs 是新主題，沒有人決定過' },
        { kind: 'error', input: "1\n{\"assistant\": \"on\", \"topics\": {\"tracking\": \"model\", \"refund\"\ntracking\n", output: "file 1: not used\nno file can be used\ntracking: person", note: '沒有任何一份能用，全部交給真人' },
      ],
      tests: [
        { kind: 'error', input: "2\n{\"assistant\": \"on\", \"topics\": {\"tracking\": \"model\", \"refund\": \"fixed\"}}\n{\"assistant\": \"on\", \"topics\": {\"tracking\": \"model\", \"refund\": \"fxied\"}}\nrefund\ntracking\n", output: "file 2: not used\nusing file 1\nrefund: fixed\ntracking: model", note: '打錯字的做法不認得，整份都不用' },
        { kind: 'normal', input: "2\n{\"assistant\": \"on\", \"topics\": {\"tracking\": \"model\", \"refund\": \"model\"}}\n{\"assistant\": \"off\", \"topics\": {\"tracking\": \"model\", \"refund\": \"model\"}}\ntracking\nrefund\n", output: "using file 2\ntracking: person\nrefund: person", note: '整個助理關掉：每個主題都交給真人' },
        { kind: 'edge', input: "3\n{\"assistant\": \"on\", \"topics\": {\"tracking\": \"model\", \"refund\": \"fixed\"}}\n{\"assistant\": \"on\", \"topics\": {\"tracking\": \"model\", \"refund\"\n{\"assistant\": \"on\", \"topics\": {\"tracking\": \"model\", \"refund\": \"model\"}}\nrefund\n", output: "file 2: not used\nusing file 3\nrefund: model", note: '壞掉的後面又有一份好的，就用最新的好的' },
        { kind: 'edge', input: "1\n{\"assistant\": \"on\", \"topics\": {}}\ntracking\n", output: "using file 1\ntracking: person", note: '格式正確、但一個主題都沒有寫' },
        { kind: 'normal', input: "1\n{\"assistant\": \"on\", \"topics\": {\"tracking\": \"backup\", \"refund\": \"person\"}}\nrefund\ntracking\n", output: "using file 1\nrefund: person\ntracking: backup", note: '四種做法都認得' },
      ],
      hints: [
        '`json.loads` 看不懂時會丟出 `ValueError`（`json.JSONDecodeError` 是它的一種）。',
        '用一個變數記住目前有效的設定，讀到好的才換掉。',
        '常見錯誤（測資會抓到）：看不懂就當成全部打開；沒有檢查打錯字的做法；新主題直接交給模型。',
      ],
      solution: { Python: code`import json
import sys

MODES = ("model", "backup", "fixed", "person")
lines = [line for line in sys.stdin.read().split("\n") if line.strip()]
count = int(lines[0])

def valid(text):
    try:
        flags = json.loads(text)
    except ValueError:
        return None
    known = all(mode in MODES for mode in flags["topics"].values())
    return flags if known else None

current, used = None, 0
for number, text in enumerate(lines[1:count + 1], 1):
    flags = valid(text)
    if flags is None:
        print(f"file {number}: not used")
    else:
        current, used = flags, number
print(f"using file {used}" if used else "no file can be used")

for topic in lines[count + 1:]:
    if current is None or current["assistant"] == "off":
        mode = "person"
    else:
        mode = current["topics"].get(topic, "person")
    print(f"{topic}: {mode}")` },
      judge: 'none',
    },
    {
      id: 'ops18-x-choose', title: '選一個止得住、又不塞爆客服的做法',
      statement: '算出每一種做法在之後幾小時會有多少錯的回答、多少人在等真人，再選一個。開關動過的主題不會再答錯，並改用新的百分比轉給真人；沒有動到的主題，照平常的百分比轉給真人，也照樣答錯。一定要先完全止住錯的回答，而且等的人不超過上限；都符合時，選等的人最少的。',
      inputFormat: '第一行四個整數：真人每小時處理幾位、看幾小時、最多讓幾位等、有幾個主題。接著每行一個主題：`名稱 每小時的客人 平常轉給真人的百分比 答錯的百分比`。其餘每行一種做法：`名稱 主題=轉給真人的百分比 …`，後面可以沒有任何主題。',
      outputFormat: '每種做法一行：`名稱: N wrong, M waiting, 結果`。還有錯的回答時，結果是 `still wrong`；等的人超過上限是 `too many`；否則是 `ok`。最後一行是 `choose: 名稱`；沒有 `ok` 的做法時，印 `choose: none, ask for more people`。',
      constraints: ['每個主題的人數都無條件捨去成整數，再加起來', '等的人 =（每小時轉給真人的人數 − 真人處理的人數）× 小時，最少是 0', '剛好等於上限是 `ok`；一樣少時，選先列出來的'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "150 2 500 3\ntracking 1100 3 0\nrefund 500 10 60\nother 400 15 0\nnothing\neverything_off tracking=100 refund=100 other=100\nrefund_off refund=100\nrefund_text refund=30\n", output: "nothing: 600 wrong, 0 waiting, still wrong\neverything_off: 0 wrong, 3700 waiting, too many\nrefund_off: 0 wrong, 886 waiting, too many\nrefund_text: 0 wrong, 186 waiting, ok\nchoose: refund_text", note: '最多讓 500 人等：整個關掉與只關退費都會超過，什麼都不做則會繼續答錯' },
        { kind: 'normal', input: "150 2 100 3\ntracking 1100 3 0\nrefund 500 10 60\nother 400 15 0\nnothing\nrefund_off refund=100\nrefund_text refund=30\n", output: "nothing: 600 wrong, 0 waiting, still wrong\nrefund_off: 0 wrong, 886 waiting, too many\nrefund_text: 0 wrong, 186 waiting, too many\nchoose: none, ask for more people", note: '上限只有 100 人時都不行。不能因此選什麼都不做，要找更多人來幫忙' },
      ],
      tests: [
        { kind: 'normal', input: "200 1 1000 2\nrefund 400 10 50\naddress 300 10 20\nrefund_only refund=40\nboth refund=40 address=40\naddress_only address=40\n", output: "refund_only: 60 wrong, 0 waiting, still wrong\nboth: 0 wrong, 80 waiting, ok\naddress_only: 200 wrong, 0 waiting, still wrong\nchoose: both", note: '兩個主題都有錯的回答：只關一個還會繼續錯' },
        { kind: 'edge', input: "100 3 60 1\nrefund 200 10 50\nall_off refund=60\n", output: "all_off: 0 wrong, 60 waiting, ok\nchoose: all_off", note: '剛好等於上限，可以選' },
        { kind: 'edge', input: "100 3 59 1\nrefund 200 10 50\nall_off refund=60\n", output: "all_off: 0 wrong, 60 waiting, too many\nchoose: none, ask for more people", note: '超過上限，沒有可以選的' },
        { kind: 'edge', input: "100 2 500 1\nrefund 300 10 40\nperson refund=90\ntext refund=50\n", output: "person: 0 wrong, 340 waiting, ok\ntext: 0 wrong, 100 waiting, ok\nchoose: text", note: '都止得住時，選等的人比較少的' },
        { kind: 'edge', input: "100 2 900 1\nrefund 300 10 40\nfirst refund=50\nsecond refund=50\n", output: "first: 0 wrong, 100 waiting, ok\nsecond: 0 wrong, 100 waiting, ok\nchoose: first", note: '完全一樣時，選先列出來的' },
      ],
      hints: [
        '`"refund=30".split("=")` 可以拆出主題與百分比，再放進字典。',
        '沒有寫在做法裡的主題，用 `字典.get(主題, 平常的百分比)`。',
        '常見錯誤（測資會抓到）：忘了沒有動到的主題也會轉給真人；只要動過一個主題，就當成全部止住了。',
      ],
      solution: { Python: code`import sys

lines = [line.split() for line in sys.stdin.read().split("\n") if line.strip()]
staff, hours, limit, count = map(int, lines[0])
topics = {name: tuple(map(int, numbers)) for name, *numbers in lines[1:count + 1]}

best = None
for name, *changes in lines[count + 1:]:
    change = {topic: int(percent) for topic, percent in (c.split("=") for c in changes)}
    people = wrong = 0
    for topic, (chats, usual, bad) in topics.items():
        people += chats * change.get(topic, usual) // 100
        if topic not in change:                      # 沒有動到的主題，照樣會答錯
            wrong += chats * bad // 100 * hours
    waiting = max(0, people - staff) * hours
    verdict = "still wrong" if wrong else "too many" if waiting > limit else "ok"
    print(f"{name}: {wrong} wrong, {waiting} waiting, {verdict}")
    if verdict == "ok" and (best is None or waiting < best[0]):
        best = waiting, name
print(f"choose: {best[1]}" if best else "choose: none, ask for more people")` },
      judge: 'none',
    },
    {
      id: 'ops18-x-tell', title: '要主動更正的客人',
      statement: '從紀錄裡找出要通知的客人：問的是出問題的主題、由出問題的版本回答、而且真的得到承諾。客服已經更正過的不用再通知，同一位只列一次。再算出其中幾位是在接到回報之前就拿到錯的答案。',
      inputFormat: '第一行是出問題的版本、主題與接到回報的時間。第二行是 `told`，後面是已經更正過的客人，可能一位都沒有。其餘每行一筆紀錄，由早到晚：`時間 客人 主題 誰回答的 有沒有承諾`，最後一欄是 `yes` 或 `no`。時間都是同一天的 `HH:MM`。',
      outputFormat: '照第一次得到錯誤承諾的順序，每位客人一行：`客人 since 時間`。最後一行是 `N to tell, M of them before the report at 時間`。',
      constraints: ['剛好在接到回報的那一分鐘，不算在之前', '客人的編號都是虛構的'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "v6 refund 13:52\ntold c06\n12:58 c01 refund v5 no\n13:02 c02 refund v6 yes\n13:05 c03 tracking v6 no\n13:20 c04 refund v6 yes\n13:31 c02 refund v6 yes\n13:44 c05 refund v6 no\n13:56 c06 refund v6 yes\n14:01 c07 refund fixed no\n14:04 c08 refund v6 yes\n", output: "c02 since 13:02\nc04 since 13:20\nc08 since 14:04\n3 to tell, 2 of them before the report at 13:52", note: 'c02 問了兩次只通知一次；c06 客服已經更正過；c08 在按下開關之後才拿到錯的回答' },
        { kind: 'edge', input: "v3 price 09:30\ntold\n09:40 a1 price v2 yes\n09:41 a2 price v3 no\n", output: "0 to tell, 0 of them before the report at 09:30", note: '舊版本的承諾不是這次事故造成的，另外處理' },
      ],
      tests: [
        { kind: 'normal', input: "v6 refund 10:00\ntold\n09:10 k1 refund v6 yes\n09:50 k2 refund v6 yes\n10:05 k3 refund v6 yes\n", output: "k1 since 09:10\nk2 since 09:50\nk3 since 10:05\n3 to tell, 2 of them before the report at 10:00", note: '三位裡有兩位在接到回報之前' },
        { kind: 'edge', input: "v6 refund 10:00\ntold\n09:59 k1 refund v6 yes\n10:00 k2 refund v6 yes\n", output: "k1 since 09:59\nk2 since 10:00\n2 to tell, 1 of them before the report at 10:00", note: '剛好在回報那一分鐘的，不算之前' },
        { kind: 'edge', input: "v6 refund 10:00\ntold k1 k2\n09:10 k1 refund v6 yes\n09:20 k2 refund v6 yes\n", output: "0 to tell, 0 of them before the report at 10:00", note: '都已經更正過' },
        { kind: 'normal', input: "v6 refund 10:00\ntold\n09:10 k1 address v6 yes\n09:20 k1 refund v6 no\n09:30 k1 refund v6 yes\n", output: "k1 since 09:30\n1 to tell, 1 of them before the report at 10:00", note: '同一位客人：別的主題與沒有承諾的都不算，時間從第一次錯的承諾算' },
        { kind: 'edge', input: "v6 refund 10:00\ntold\n09:20 k2 refund v6 yes\n09:30 k1 refund v6 yes\n09:40 k2 refund v6 yes\n", output: "k2 since 09:20\nk1 since 09:30\n2 to tell, 2 of them before the report at 10:00", note: '照第一次出現的順序，不是照編號' },
      ],
      hints: [
        '`HH:MM` 可以直接當成字串比較大小。',
        '字典的 `setdefault` 只會留下第一次的時間，而且會記住放進去的順序。',
        '常見錯誤（測資會抓到）：只找接到回報之後的，漏掉前面的人；同一位客人列了兩次；忘了看主題或版本。',
      ],
      solution: { Python: code`import sys

lines = [line.split() for line in sys.stdin.read().split("\n") if line.strip()]
version, topic, found = lines[0]
told = set(lines[1][1:])                             # 客服已經更正過的客人

first = {}
for time, customer, about, answered_by, promise in lines[2:]:
    if answered_by == version and about == topic and promise == "yes" and customer not in told:
        first.setdefault(customer, time)             # 同一位只留第一次
for customer, time in first.items():
    print(f"{customer} since {time}")
early = sum(time < found for time in first.values())
print(f"{len(first)} to tell, {early} of them before the report at {found}")` },
      judge: 'none',
    },
    {
      id: 'ops18-x-runbook', title: '照手冊，第一步做什麼',
      statement: '手冊的每一條寫著幾個徵兆與第一步。一條的徵兆全部出現，才算符合。有好幾條符合時，用徵兆寫得最多的那一條；一樣多時，用先寫的。都不符合就找事故指揮，不要猜。',
      inputFormat: '先是手冊，每行一條：`徵兆 徵兆 … -> 第一步`。接著一行 `---`。其餘每行一件事故：`名稱 徵兆 徵兆 …`。',
      outputFormat: '每件事故一行：`名稱: 第一步`；沒有符合的印 `名稱: not in the book, call the incident lead`。',
      constraints: ['徵兆的順序不重要', '事故可以有手冊沒寫的徵兆，不影響是否符合'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "errors -> switch to the backup model\nwrong_promise -> fixed text for that topic\nwrong_promise new_prompt -> fixed text, then roll the prompt back\nworse_score -> sample 50 answers\n---\nmon errors slow\ntue wrong_promise new_prompt\nwed wrong_promise\nthu strange_language\n", output: "mon: switch to the backup model\ntue: fixed text, then roll the prompt back\nwed: fixed text for that topic\nthu: not in the book, call the incident lead", note: '星期二兩條都符合，用寫得比較仔細的；星期四手冊沒有寫，不要猜' },
        { kind: 'edge', input: "errors slow -> switch to the backup model\n---\na errors\nb slow errors\n", output: "a: not in the book, call the incident lead\nb: switch to the backup model", note: '只有一個徵兆符合還不夠；順序不重要' },
      ],
      tests: [
        { kind: 'normal', input: "worse_score -> sample 50 answers\nworse_score new_documents -> put the old documents back\nworse_score new_model -> go back to the old model\n---\np worse_score new_model\nq worse_score new_documents\nr worse_score\n", output: "p: go back to the old model\nq: put the old documents back\nr: sample 50 answers", note: '同樣是分數變低，原因不同，要退回的東西也不同' },
        { kind: 'edge', input: "harm -> turn the assistant off and call the lead\nharm new_prompt -> turn the assistant off, call the lead, then roll back\nerrors -> switch to the backup model\n---\nx new_prompt\ny errors harm new_prompt\n", output: "x: not in the book, call the incident lead\ny: turn the assistant off, call the lead, then roll back", note: 'x 只知道換過提示，沒有任何問題的徵兆' },
        { kind: 'edge', input: "errors -> switch to the backup model\nslow -> shorten the answers\n---\nz slow errors\n", output: "z: switch to the backup model", note: '一樣仔細時，用先寫的那一條' },
      ],
      hints: [
        '把徵兆放進 `set`，`a <= b` 可以檢查 a 的每一個是不是都在 b 裡面。',
        '`max(清單, key=…)` 在一樣大時，會傳回先出現的。',
        '常見錯誤（測資會抓到）：只要有一個徵兆一樣就算符合；找到第一條符合的就停下來。',
      ],
      solution: { Python: code`import sys

book, cases = sys.stdin.read().split("---\n")
entries = []
for line in book.strip().split("\n"):
    signs, action = line.split(" -> ")
    entries.append((set(signs.split()), action))

for line in cases.strip().split("\n"):
    name, *seen = line.split()
    fitting = [(signs, action) for signs, action in entries if signs <= set(seen)]
    if fitting:
        signs, action = max(fitting, key=lambda entry: len(entry[0]))
        print(f"{name}: {action}")
    else:
        print(f"{name}: not in the book, call the incident lead")` },
      judge: 'none',
    },
  ],
  devops: {
    dashboards: [{
      id: 'ops18-board', title: 'INC-7：指標全部正常的下午',
      description: '包裹客服的問答助理在 12:30–16:30 的監控（示意資料）：失敗的回答、回答時間 p95 與每分鐘的客人，底色是有客人得到錯誤承諾、或只看得到固定文字的期間。課程的規則是平常用的告警，這一次沒有響。事故時間線列出團隊記下的事件。',
      dashboard: board,
    }],
    exercises: [{
      id: 'ops18-x-times', kind: 'table', title: 'INC-7 的四個時間',
      statement: '打開第一節的儀表板，從事故時間線算出四個時間（分鐘）。算完之後，把恢復時間拆成一段一段，想一想：哪一段最長，要改善什麼？',
      blanks: [
        { id: 'ttd', label: '偵測時間（分鐘）', query: { task: 'incident', dashboard: 'ops18-board', incident: 'inc-7', metric: 'time-to-detect' } },
        { id: 'tta', label: '確認時間（分鐘）', query: { task: 'incident', dashboard: 'ops18-board', incident: 'inc-7', metric: 'time-to-acknowledge' } },
        { id: 'ttm', label: '止血時間（分鐘）', query: { task: 'incident', dashboard: 'ops18-board', incident: 'inc-7', metric: 'time-to-mitigate' } },
        { id: 'ttr', label: '恢復時間（分鐘）', query: { task: 'incident', dashboard: 'ops18-board', incident: 'inc-7', metric: 'time-to-recover' } },
      ],
      hints: [
        '事故從 13:00 開始，那是換提示的時間，不是 13:52 有人發現的時間。',
        '只有確認時間從「偵測到」開始算，另外三個都從事故開始算。',
        '按下開關是 14:00，最後一台機器換過來是 14:05，止血要看後面那一個；恢復也一樣，要看最後一台機器什麼時候換過來。',
      ],
      explanation: '偵測 82 − 30 = 52 分鐘，確認 85 − 82 = 3 分鐘，止血 95 − 30 = 65 分鐘，恢復 105 − 30 = 75 分鐘。75 分鐘可以拆成四段：沒有人發現 52、等人接手 3、止血 10、恢復 10。接到回報之後只花了 13 分鐘就止血，前面 52 分鐘卻沒有人知道。所以最該改善的是更早發現，例如抽樣看回答，或先把新的提示給少數客人。',
      mistakes: [
        { answer: { ttd: '0', tta: '3', ttm: '13', ttr: '23' }, why: '從 13:52 發現的時候開始算了。13:00 到 13:52 的客人也受到影響，事故要從 13:00 算起。' },
        { answer: { ttd: '52', tta: '3', ttm: '60', ttr: '75' }, why: '止血用了按下開關的 14:00。最後一台機器 14:05 才讀到新設定，這五分鐘還有錯的承諾。' },
        { answer: { ttd: '52', tta: '55', ttm: '65', ttr: '75' }, why: '確認時間從偵測到開始算，不是從事故開始：85 − 82 = 3 分鐘。' },
        { answer: { ttd: '52', tta: '3', ttm: '65', ttr: '180' }, why: '恢復時間用了結案的 16:00。客人在 14:15 就能正常使用，更正與結案是之後的事。' },
        { answer: { ttd: '52', tta: '3', ttm: '65', ttr: '70' }, why: '恢復用了把退費交回助理的 14:10。最後一台機器 14:15 才換過來，在那之前還有客人只看得到固定文字。' },
      ],
    }],
  },
  quiz: [
    {
      id: 'ops18-q-green', prompt: '客人說助理答應了公司沒有的賠償，可是失敗率、回答時間與流量都正常。最合理的判斷是什麼？',
      options: ['指標正常，應該是客人弄錯了，先請他再問一次', '監控可能壞了，先修好監控，再來處理客人的問題', '回答送出去了，內容卻可能是錯的', '流量太少，等多一點客人回報再決定要不要處理'],
      answer: 2, explanation: '這三個指標只知道回答有沒有送出去、快不快，不知道說了什麼。監控沒有壞，只是看不到內容。一位客人回報，就值得去看對話與同一版的其他回答，因為其他人多半不會說。',
    },
    {
      id: 'ops18-q-rollback', prompt: '助理開始說過期的退貨規定。紀錄顯示提示三週沒有改過，昨天更新了文件。值班的人把提示退回上一版，結果會怎樣？',
      options: ['還是會說過期的規定，要退回的是文件', '會好，因為提示決定助理說什麼', '會好，不過要等所有機器都讀到新設定', '會變得更糟，因為提示與文件的版本一定要相同'],
      answer: 0, explanation: '變的是文件，不是提示。把沒有變過的東西退回去，錯的文件還在，助理照樣會讀到。先查哪一個變了，再退回那一個；查到之前，可以先用開關把退貨改成固定文字。',
    },
    {
      id: 'ops18-q-default', prompt: '事故中，退費已經改成固定文字。有人又存了一份壞掉的設定檔，程式看不懂。哪一種處理最好？',
      options: ['全部改回平常的做法，讓服務先恢復', '沿用上一份有效的設定，並通知存檔的人', '把所有主題都轉給真人，這樣一定不會說錯話', '停止服務，等設定檔修好再重新啟動'],
      answer: 1, explanation: '上一份有效的設定裡，退費還是固定文字，止血不會中斷。改回平常會讓錯的承諾重新出現；全部轉給真人或停止服務，會讓不相關的客人也等不到回答。通知不能省，存檔的人才知道這次沒有生效。',
    },
    {
      id: 'ops18-q-off', prompt: '為什麼「把助理整個關掉」通常不是第一選擇？',
      options: ['關掉之後，就不能再回滾提示了', '關掉之後，錯的承諾還是會繼續發生', '關掉一定要重新部署，會比只關一個主題慢很多', '客人會全部湧向真人，多數人等不到'],
      answer: 3, explanation: '整個關掉止得住血，卻讓每小時兩千位客人都去找只能處理 150 位的真人。只有一個主題出問題時，換掉那個主題的做法就夠了。例外是會讓人受傷的內容，那時候要立刻全部停掉。',
    },
    {
      id: 'ops18-q-mitigate', prompt: '14:00 按下開關，14:05 最後一台機器讀到新設定。14:10 把退費交回助理，14:15 最後一台機器換過來。下面哪一個說法正確？',
      options: ['14:05 止血，14:15 恢復', '14:00 止血，14:10 恢復', '14:05 止血，同時也恢復了', '14:15 止血，更正完才算恢復'],
      answer: 0, explanation: '止血是不再有新的傷害：要等最後一台機器換過來，所以是 14:05。恢復是每一位客人又能正常使用，同樣要等最後一台，所以是 14:15。更正是另外要記的時刻，不影響這兩個。',
    },
    {
      id: 'ops18-q-who', prompt: '要找出哪些客人得到錯的承諾，最可靠的是哪一種？',
      options: ['從接到回報的時間開始，列出之後的每一位客人', '請客人自己來說，沒有來的就是沒有受到影響', '用那一版提示回答過、而且真的有承諾的紀錄', '當天每一位來過的客人都通知，這樣最保險'],
      answer: 2, explanation: '出問題的是那一版提示，所以照版本找。從接到回報才開始，會漏掉最早的那些人；等客人來說，多數人不會來。通知所有人會讓沒有關係的客人擔心，也用到更多不需要的資料。',
    },
    {
      id: 'ops18-q-list', prompt: '要寄更正通知，需要一份客人的名單。哪一種做法最合適？',
      options: ['把完整的對話全部匯出，以後也許還有別的用途', '只取需要的欄位，寫明誰能讀、何時刪', '貼在全公司的頻道，讓大家一起幫忙確認', '不留名單，通知完就不知道通知過誰'],
      answer: 1, explanation: '名單是個人資料，只取通知需要的欄位，並先決定誰能讀、留多久。完整的對話裡有很多用不到的資料，貼在大頻道，會讓不需要的人也看到。完全不留，換班之後就不知道誰還沒有通知。',
    },
    {
      id: 'ops18-q-regress', prompt: '事故之後，新版提示叫助理「完全不要談退費」。發布前的檢查應該怎麼看待這一版？',
      options: ['通過，因為不會再有錯的承諾', '通過，但要請客服多準備一些人', '不用檢查，因為這是修正事故的版本，越快越好', '不通過，因為它連申請表在哪裡都不肯說'],
      answer: 3, explanation: '題目要檢查兩個方向：不該說的沒有說，該說的還是有說。完全不談退費，客人就得不到正確的答案。趕著修正的版本更需要檢查，因為它是在壓力下寫的。',
    },
  ],
};
