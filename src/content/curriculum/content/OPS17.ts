import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * OPS17 AI 系統安全與法規遵循 (python-code; docs/curriculum/OPS5_ENGINES.md §2). A customer's questionnaire runs through it: every
 * answer needs something that can be shown. Where secrets live and how they are replaced is CICD08's, what not to log OPS13's, the
 * principles of two privacy laws MIS16's and the risk levels AIF19's; here they become steps that can be checked.
 * The legal part still waits for a qualified professional, like MIS16's (MIS0 §9.1a): principles only, no article numbers, amounts
 * or dates, and nothing here says what is lawful. Official pages read on 2026-12-17: 全國法規資料庫 (個人資料保護法, 人工智慧基本法) and the
 * European Commission's AI Act service desk and FAQ; GDPR as MIS16 read it on 2026-12-12.
 * The keys are invented and follow no supplier's format. The sample files are fixed bytes: they are only listed, never loaded.
 * tests/curriculum-code.test.ts runs the programs; tests/ops17-numbers.test.ts holds the text against them.
 */
export const OPS17: LessonContent = {
  lessonId: 'OPS17',
  motivation: '一家歐洲的貨運公司想用我們的包裹客服助理。簽約之前，對方寄來一份問卷：客人的電話會不會送給模型供應商？對話留多久？模型檔是從哪裡下載的？誰看過客人的對話？每一題都要附上證據。團隊開始找答案，第一天就在日誌裡看到一把還能用的金鑰。本課把這些問題，變成每天可以檢查、事後拿得出紀錄的步驟。提到法規的地方只談原則，還沒有經過合格的專業人士審閱，不是法律意見。',
  sections: [
    {
      id: 'ops17-map', title: '先畫出資料從哪裡進、從哪裡出',
      blocks: [
        { type: 'p', text: '「我們很重視安全」回答不了問卷。先把一次問答經過的地方列出來，每一個地方都問：這裡有什麼不該被別人看到的東西？' },
        { type: 'table', head: ['經過哪裡', '可能有什麼', '要先做好的事'], rows: [
          ['程式與設定', '呼叫供應商的金鑰', '金鑰不寫在程式裡'],
          ['送給模型的提示', '客人的電話、包裹編號，有時還有金鑰', '送出之前，先換成代號'],
          ['日誌與追蹤', '出錯時印出的整個請求', '預設不記內容（OPS13）'],
          ['資料庫、快取、評估題目', '客人的對話', '訂期限，每一份都要刪'],
          ['模型檔與套件', '別人寫的程式', '先檢查，再載入'],
        ] },
        { type: 'p', text: 'AI 系統比一般的服務多了兩條路。一條是提示：平常只在公司裡的資料，會跟著提示送到供應商。另一條是模型檔：它看起來像資料，有些格式載入時卻會執行程式。' },
        { type: 'callout', tone: 'note', title: '還有一種風險，本課不教', text: '客人或文件裡的文字，可能叫助理做不該做的事，這叫提示注入。要擋住它，不能只在提示裡叮嚀模型。本課的做法也有幫助：助理拿不到的金鑰與資料，就不會被騙出來。' },
      ],
    },
    {
      id: 'ops17-keys', title: '金鑰：三個會漏出去的地方',
      blocks: [
        { type: 'p', text: '金鑰該放在機密儲存服務，執行時才讀出來（CICD08）；多個團隊共用時，只放在閘道（OPS03）。問題是，它還是會跑到別的地方。下面檢查六個檔案，找出公司自己的金鑰格式：' },
        { type: 'example', id: 'ops17-e-scan' },
        { type: 'p', text: '同一把金鑰出現在三個地方。程式碼最容易想到。日誌是出錯時把整個請求印出來，金鑰也一起印了。第三個是 AI 系統才有的：有人把金鑰寫進提示，想讓模型自己呼叫 API。這樣金鑰會送到供應商，也會進入提示的紀錄，客人還可能從助理的回答裡問出來。正確的做法是，模型只說要查哪一個包裹，呼叫 API 的是我們的程式，金鑰留在伺服器上。程式還要先確認這位客人可以看這個包裹，不能模型說查就查。' },
        { type: 'p', text: '找到之後，先讓這把金鑰失效，服務因此暫停也要做。再換上新的，查這段期間有沒有人用過舊的，最後才清理那三個地方（CICD08）。只把那一行刪掉沒有用：金鑰還能用，以前的版本裡也還看得到。程式只印出金鑰的前四個字，因為檢查的結果也會被存起來。' },
        { type: 'callout', tone: 'warning', title: '「沒有找到」不等於沒有', text: '程式只認得自己寫好的格式，所以 `notes.md` 裡的密碼沒有被找到。金鑰有固定的開頭，才容易檢查。提交與推送之前就檢查，合併時再檢查一次，才不會等到外洩了才發現。' },
      ],
    },
    {
      id: 'ops17-mask', title: '送給模型之前，把個資換成代號',
      blocks: [
        { type: 'p', text: '客人問「TW12345678 到哪裡了」。模型要寫出通順的回答，不需要知道真正的編號。所以送出之前先換成代號，回答出來，再由我們的程式換回去：' },
        { type: 'example', id: 'ops17-e-mask' },
        { type: 'p', text: '注意後面三行。兩位客人都有 `[PARCEL1]`，指的是不同的包裹，所以每一段對話要有自己的對照表。最後一行，模型寫了 Ben 的對話裡沒有的 `[PHONE2]`。如果大家共用一張表，它就會換成 Ana 的電話，送給 Ben。程式不要猜，也不要原樣送出，請真人處理。' },
        { type: 'p', text: '有幾件事，這個程式解決不了：' },
        { type: 'list', items: [
          '規則抓不完。同一支電話寫成 `+886 912 345 678`，就沒有被換掉。姓名和地址更沒有固定的樣子，所以 `Ana Lin` 還是送出去了。要找姓名，得用專門的工具，而且一樣會漏。',
          '模型可能把代號寫錯樣子，例如少了括號的 `PARCEL1`。程式認不出來，會原樣送出，所以要另外檢查。',
          '換成代號，不是匿名。我們有對照表，隨時換得回來，所以對照表也要當成個資保護，並和對話一起刪掉。',
          '供應商收到的內容，還是要看合約：會不會拿去訓練、留多久、存在哪個國家、誰看得到。答案要寫下來，問卷才有得附。',
        ] },
        { type: 'p', text: '從 API 查到的結果，常常又有姓名與電話，送回模型之前也要換一次代號。更好的做法，是一開始就不要送：回答包裹到哪裡，不需要客人的全名，就不要把它放進提示。' },
      ],
    },
    {
      id: 'ops17-keep', title: '保存期限：要刪的不只一份',
      blocks: [
        { type: 'p', text: '「對話留 30 天」寫起來很簡單。到了第 30 天，要刪的是哪些？下面有四段對話，今天是 12 月 17 日：' },
        { type: 'example', id: 'ops17-e-keep' },
        { type: 'p', text: 'c01 有三份：資料庫、搜尋的快取，還有當初抽去當評估題目的那一份。只清資料庫，c01 會留下 2 份，c03 在供應商那裡還有 1 份，一共 3 份沒有人記得的副本。c02 已經過了 30 天，但是客人的案件還在處理，所以先留著，結案之後再刪。先留著的，也要寫下原因、負責人和下次檢查的日期，才不會永遠留下來。' },
        { type: 'p', text: '期限要先寫好，每一種資料一行：留多久、從哪一天開始算、誰負責。沒有寫的種類，不能由程式自己決定，要先問人。有三個地方最容易忘記：' },
        { type: 'table', head: ['容易忘記的地方', '為什麼難', '可以怎麼做'], rows: [
          ['評估題目', '抽出來之後，就看不出是誰的對話', '記下來源的編號；或是改寫成虛構的題目'],
          ['備份', '通常不能只刪裡面的一筆', '備份也訂期限；還原之後，把這段期間刪過的再刪一次'],
          ['拿去訓練過的模型', '資料已經變成權重，要單獨刪掉其中一筆，還沒有普遍接受、可靠的辦法', '訓練之前就決定哪些可以用'],
        ] },
        { type: 'p', text: '刪除也要留下紀錄：哪一天、刪了哪些編號、從哪些地方刪。只記編號，不記內容，不然又多了一份副本。' },
      ],
    },
    {
      id: 'ops17-weights', title: '模型檔與套件，也是別人寫的程式',
      blocks: [
        { type: 'p', text: '有人在群組裡貼了一個「比較快的版本」，檔名和我們的模型只差一點。OPS05 看過，pickle 這種格式在載入時可以呼叫函式，所以要先檢查，不能先載入再說。下面用 `pickletools` 列出檔案裡的指令，整個過程都沒有載入它：' },
        { type: 'example', id: 'ops17-e-weights' },
        { type: 'p', text: '第三個檔案一載入就會呼叫函式。這個例子只會呼叫 `print`，沒有傷害，換成別的函式就不一定了。第二個檔案只有資料，看起來很安全，但內容和我們核准的不同：裡面有一個數字的正負號變了。所以兩件事都要檢查：載入時會不會執行程式，以及是不是核准過的那一個檔案。SHA-256 把檔案的內容算成 64 個字，內容差一點，結果就不同（OPS05）。範例只比前 16 個字，實際要比全部。' },
        { type: 'p', text: '真正的 pickle 模型檔通常也會呼叫幾個函式，用來建立數字的陣列，所以要有一張「允許呼叫」的名單，名單以外的都拒絕。能選的話，用只存資料的 safetensors（OPS05），就不必維護這張名單。範例的程式也不能當成正式的檢查工具：它只讀檔案裡的第一段 pickle，遇到新版的格式，也印不出函式的名稱。官方文件的建議仍然是：來源不能信任，就不要載入 pickle。' },
        { type: 'p', text: '套件也一樣，安裝時就可能執行別人的程式。新增一個模型或套件之前，先回答這四個問題，並把答案記在核准清單裡：' },
        { type: 'table', head: ['要問的', '怎麼檢查', '記下什麼'], rows: [
          ['從哪裡來', '原作者公布的頁面，不是轉貼的連結', '網址、版本、下載的日期'],
          ['是不是同一個檔案', '和核准時的 SHA-256 比較；套件用寫明版本與雜湊值的清單安裝', 'SHA-256、核准的人'],
          ['名字對不對', '先從原作者的文件找到正確的名稱，再逐字比對。AI 助手可能編出不存在的名稱，而別人已經用它發布了惡意的套件', '正確的名稱'],
          ['可以怎麼用', '看授權條款，商業用途可能要另外同意', '授權的名稱與限制'],
        ] },
      ],
    },
    {
      id: 'ops17-audit', title: '稽核紀錄：誰做了什麼，有沒有被改過',
      blocks: [
        { type: 'p', text: '問卷最後一題：「誰看過客人的對話？」平常的日誌用來找出系統哪裡壞了，稽核紀錄回答的是另一種問題：誰、什麼時候、對哪些資料、做了什麼、誰同意的。發布提示、換模型、讀客人的對話、匯出資料、刪除資料，都要各記一筆。一樣只記編號，不記對話的內容。' },
        { type: 'p', text: '紀錄要能相信才有用。下面每一筆都加上一個指紋，算的時候把前一筆的指紋也放進去，所以中間改了一筆，就接不起來：' },
        { type: 'example', id: 'ops17-e-audit' },
        { type: 'p', text: '有人把「讀了 40 段對話」改成 4 段，檢查時第 2 筆就接不起來。指紋只告訴你從哪裡開始不對，被改的也可能是前一筆。可是如果他把後面的指紋全部重算一次，每一筆又都接得起來。這時只能靠另外保存的那一份：每天抄下有幾筆，和最後一筆的指紋，放到寫紀錄的人改不到的地方。少了最後一筆，也是這樣才看得出來。抄完之後才寫的紀錄，要等下一次抄，才有保護。' },
        { type: 'callout', tone: 'warning', title: '指紋不能阻止別人修改', text: '它只能讓你發現改過。而且一開始就寫錯、或根本沒有寫進來的事，指紋也看不出來。所以還要限制誰能寫、誰能刪，並定期抽幾筆，和實際的情況對照。' },
      ],
    },
    {
      id: 'ops17-evidence', title: '常見的期待，和可以拿出來的證據',
      blocks: [
        { type: 'callout', tone: 'warning', title: '法規內容尚待合格的專業人士審閱', text: '本節與本課其他提到法規的地方，是依官方公布的內容整理的教學摘要，只談原則。這些內容還沒有經過具備資格的法律專業人士審閱，不是法律意見。法規會修訂，實際的義務以官方公布的條文為準，具體的情況請洽詢專業人士。內容檢視日期：2026-12-17；GDPR 為 2026-12-12（見 MIS16）。' },
        { type: 'p', text: '前面五件事，在法規與客戶的問卷裡都常常出現。下面是四部法規大致上管到誰，以及和本課有關的原則。這些原則都有法定的條件與例外：例如業務上仍然必須的個資，可能可以繼續保存；對方明顯知道是 AI 時，可能不必另外告知。範圍、例外與適用的日期，請查官方文件；適不適用，要由專業人士確認。' },
        { type: 'table', head: ['法規', '大致上管到誰', '和本課有關的原則'], rows: [
          ['台灣《個人資料保護法》', '公務機關與非公務機關；在境外處理中華民國人民的個資也適用', '原則包括：不再需要的個資，刪除或停止使用；本人可以請求查詢、更正、刪除。有例外'],
          ['台灣《人工智慧基本法》', '主要是規範政府該推動什麼', '原則包括：隱私與資料治理、資安、透明與可解釋、問責'],
          ['歐盟《一般資料保護規則》（GDPR）', '在歐盟有據點的組織；對歐盟境內的人提供商品服務或監測其行為的組織', '原則包括：只蒐集必要的資料；本人的存取、刪除等權利；能證明自己有遵守。有條件與例外'],
          ['歐盟 AI 法', '把 AI 系統放到歐盟市場，或在歐盟提供、使用的組織，總部不在歐盟也一樣', '原則包括：讓人知道對方是 AI；高風險的系統保存紀錄。有條件與例外'],
        ] },
        { type: 'p', text: '條文以官方網站為準：台灣的兩部法規看法務部的「全國法規資料庫」；歐盟的法規看 EUR-Lex，AI 法另外有歐盟執委會的說明網站。個資法有部分修正的條文還沒有生效。歐盟 AI 法分階段適用，時程也修正過，每次使用前都要重新查。兩部個資法規的比較見 MIS16，AI 法的風險分級見 AIF19。' },
        { type: 'p', text: '下一步不是背條文，是準備證據。每一項期待，都要說得出：我們做了什麼、證據在哪裡、誰負責、上次是什麼時候檢查的。' },
        { type: 'table', head: ['客戶或法規常見的期待', '可以拿出來的證據'], rows: [
          ['只有需要的人與程式拿得到金鑰和資料', '權限清單、每天掃描金鑰的結果、上次更換金鑰的日期'],
          ['客人的資料只用在說好的目的', '送給供應商的欄位清單、合約裡的約定、遮蔽的測試結果'],
          ['不再需要的個資，通常需要刪除', '保存期限表、每天的刪除紀錄，包含每一份副本'],
          ['本人可以查詢、更正、刪除', '每一件申請的日期、處理的人、完成的日期'],
          ['通常需要讓客人知道，自己在和 AI 對話', '對話開頭的畫面，以及每次改版前的檢查'],
          ['知道用了哪些模型與套件', '核准清單：來源、版本、SHA-256、授權、核准的人'],
          ['事後查得出誰做了什麼', '稽核紀錄，以及上次抽查的結果'],
        ] },
        { type: 'p', text: '證據會過期。去年的掃描結果，不能說明今天沒有金鑰外洩，所以每一種證據都要寫明多久更新一次。沒有負責人的證據，通常也不會有人更新。' },
        { type: 'callout', tone: 'note', title: '證據齊全，不等於符合規定', text: '這張表只回答「拿不拿得出東西」。哪一部法規適用、做到什麼程度才夠，要由專業人士判斷。先把證據準備好，他們才有東西可以看。' },
        { type: 'p', text: '最後回覆問卷。已經做到的，附上證據；還沒做到的，寫明缺什麼、誰負責、哪一天補上。不要寫「完全符合所有規定」。這句話沒有人查得出來，也沒有人能替它負責。' },
      ],
    },
  ],
  examples: [
    { id: 'ops17-e-scan', title: '同一把金鑰，漏在哪幾個地方', description: '六個檔案與金鑰都是虛構的，金鑰的格式也不是任何一家供應商的。', code: { Python: code`import re

# 三個地方加上三個容易誤判的檔案；金鑰是假的，開頭 pcl-demo- 是這家公司自己的格式
PLACES = {
    "app.py": 'KEY = "pcl-demo-9f3k2m8q4x7w1z5c"',
    "app.log": "401 from supplier, header was: Bearer pcl-demo-9f3k2m8q4x7w1z5c",
    "prompt v6": "To look up a parcel, call the API with pcl-demo-9f3k2m8q4x7w1z5c.",
    "settings.example": 'KEY = "pcl-demo-your-key-goes-here"',
    "start.sh": 'export KEY="$(read-secret model-key)"',
    "notes.md": "The shared password is rainy-tuesday.",
}
# 固定的開頭，再接剛好 16 個小寫字母或數字；前後不能再黏著字母或數字
FORMAT = re.compile(r"(?<![0-9a-z])pcl-demo-([0-9a-z]{16})(?![0-9a-z])")

places_of = {}
for place, text in PLACES.items():
    found = FORMAT.findall(text)
    for secret in found:
        places_of.setdefault(secret, []).append(place)
    print(f"{place}: {len(found) or 'no'} key{'s' if len(found) != 1 else ''}")
for secret, places in places_of.items():
    print(f"replace pcl-demo-{secret[:4]}..., found in {', '.join(places)}")` }, output: "app.py: 1 key\napp.log: 1 key\nprompt v6: 1 key\nsettings.example: no keys\nstart.sh: no keys\nnotes.md: no keys\nreplace pcl-demo-9f3k..., found in app.py, app.log, prompt v6" },
    { id: 'ops17-e-mask', title: '換成代號，再換回來', description: '客人、編號、電話與模型的回答都是虛構的。', code: { Python: code`import re

RULES = (("PARCEL", r"TW\d{8}"), ("PHONE", r"09\d{2}[- ]?\d{3}[- ]?\d{3}"),
         ("EMAIL", r"[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+[A-Za-z0-9]"))
CODE = re.compile(r"\[[A-Z]+\d+\]")


def hide(text, codes):
    for kind, pattern in RULES:
        for value in re.findall(pattern, text):
            if value not in codes.values():
                codes[f"[{kind}{len(codes) + 1}]"] = value
    for code, value in codes.items():
        text = text.replace(value, code)
    return text


def show(answer, codes):
    unknown = [code for code in CODE.findall(answer) if code not in codes]
    if unknown:
        return f"stop, ask a person: {unknown[0]} is not in this chat"
    return CODE.sub(lambda match: codes[match.group()], answer)


ana, ben = {}, {}                  # 每一段對話有自己的對照表，留在我們的伺服器上
print("to the model:", hide("I am Ana Lin. Where is TW12345678? Call 0912-345-678.", ana))
print("to the model:", hide("TW87654321 is late, write to ben@mail.example", ben))
print("to Ana:", show("[PARCEL1] arrives tomorrow. We will call [PHONE2].", ana))
print("to Ben:", show("[PARCEL1] arrives on Friday.", ben))
print("to Ben:", show("We will call [PHONE2].", ben))` }, output: "to the model: I am Ana Lin. Where is [PARCEL1]? Call [PHONE2].\nto the model: [PARCEL1] is late, write to [EMAIL2]\nto Ana: TW12345678 arrives tomorrow. We will call 0912-345-678.\nto Ben: TW87654321 arrives on Friday.\nto Ben: stop, ask a person: [PHONE2] is not in this chat" },
    { id: 'ops17-e-keep', title: '今天要刪哪些對話，各在哪裡', description: '四段虛構的對話；30 天是本課設定的期限，不是法規的數字。', code: { Python: code`from datetime import date, timedelta

TODAY, KEEP_DAYS = date(2026, 12, 17), 30
CHATS = [                          # 虛構：對話、日期、案件還在處理嗎、存在哪些地方
    ("c01", date(2026, 11, 2), False, ["database", "search cache", "test questions"]),
    ("c02", date(2026, 11, 10), True, ["database", "search cache"]),
    ("c03", date(2026, 11, 17), False, ["database", "supplier"]),
    ("c04", date(2026, 12, 1), False, ["database", "search cache"]),
]

forgotten = 0
for chat, day, still_open, places in CHATS:
    last = day + timedelta(days=KEEP_DAYS)
    if still_open:
        print(f"{chat}: keep, the case is still open")
    elif TODAY < last:
        print(f"{chat}: keep until {last}")
    else:
        print(f"{chat}: delete from {', '.join(places)}")
        forgotten += len(places) - 1
print(f"if only the database is cleaned, {forgotten} copies stay behind")` }, output: "c01: delete from database, search cache, test questions\nc02: keep, the case is still open\nc03: delete from database, supplier\nc04: keep until 2026-12-31\nif only the database is cleaned, 3 copies stay behind" },
    { id: 'ops17-e-weights', title: '不載入，先看檔案會呼叫什麼', description: '三個虛構的檔案，內容以固定的位元組寫在程式裡，程式從頭到尾沒有載入它們。', code: { Python: code`import hashlib
import pickletools

# 三個很小的「模型檔」，寫成固定的位元組。第三個如果載入，只會執行 print，沒有傷害
FILES = {
    "ours/intent-v3.pkl":
        "80027d71002858040000006c6174657101473fe999999999999a58040000006c6f73747102473fd0000000000000752e",
    "mirror/intent-v3.pkl":
        "80027d71002858040000006c6174657101473fe999999999999a58040000006c6f7374710247bfd0000000000000752e",
    "chat/intent-v3-fast.pkl":
        "80027d71002858040000006c6174657101473fe999999999999a58040000006c6f73747102635f5f6275696c74696e5f"
        "5f0a7072696e740a71035808000000746869732072616e7104857105527106752e",
}
APPROVED = {"intent-v3.pkl": "c2d2b7ac77a3a2d2"}      # 核准時記下的 SHA-256（這裡只留前 16 碼）
FUNCTION = {"GLOBAL", "STACK_GLOBAL", "INST", "EXT1", "EXT2", "EXT4"}      # 會去找一個函式或類別的指令

for name, text in FILES.items():
    data = bytes.fromhex(text)
    digest = hashlib.sha256(data).hexdigest()[:16]
    wants = [str(arg or "a function").replace(" ", ".") for op, arg, _ in pickletools.genops(data) if op.name in FUNCTION]
    if wants:
        print(f"{name}: refuse, loading it would call {wants[0]}")
    elif digest != APPROVED.get(name.split("/")[1]):
        print(f"{name}: refuse, only data, but not the file we approved")
    else:
        print(f"{name}: load it")` }, output: "ours/intent-v3.pkl: load it\nmirror/intent-v3.pkl: refuse, only data, but not the file we approved\nchat/intent-v3-fast.pkl: refuse, loading it would call __builtin__.print" },
    { id: 'ops17-e-audit', title: '改了一筆紀錄，找得出來嗎', description: '三筆虛構的稽核紀錄；最後一個指紋另外存了一份。', code: { Python: code`import hashlib
import json

ROWS = [("09:10", "kim", "release prompt v6"), ("10:25", "lee", "read 40 chats"), ("11:40", "kim", "roll back to v5")]


def fingerprint(previous, row):
    return hashlib.sha256((previous + json.dumps(row)).encode()).hexdigest()


def write(rows):
    log, previous = [], ""
    for row in rows:
        previous = fingerprint(previous, row)      # 這一筆的指紋，包含前一筆的指紋
        log.append((row, previous))
    return log


def check(log, kept):
    count, last = kept                             # 抄下來的那一天有幾筆，和最後一筆的指紋
    previous = ""
    for number, (row, mark) in enumerate(log, 1):
        if fingerprint(previous, row) != mark:
            return f"row {number} does not fit"
        previous = mark
    if len(log) < count:
        return "rows are missing"
    return "ok" if log[count - 1][1] == last else "every row fits, but this is not the log we kept"


log = write(ROWS)
kept = len(log), log[-1][1]                        # 每天抄一份，放到寫紀錄的人改不到的地方
print("as written:", check(log, kept))
print("one new row:", check(write(ROWS + [("12:00", "lee", "delete chat c01")]), kept))

edited = list(log)
edited[1] = (("10:25", "lee", "read 4 chats"), log[1][1])
print("40 became 4:", check(edited, kept))
print("all written again:", check(write([row for row, _ in edited]), kept))
print("last row removed:", check(log[:2], kept))` }, output: "as written: ok\none new row: ok\n40 became 4: row 2 does not fit\nall written again: every row fits, but this is not the log we kept\nlast row removed: rows are missing" },
  ],
  exercises: [
    {
      id: 'ops17-x-scan', title: '找出要更換的金鑰',
      statement: '公司的金鑰都是固定的開頭，再接剛好 16 個小寫英文字母或數字。檢查每一個地方的文字，列出要更換的金鑰，以及它出現在哪些地方。印出來時，開頭之後只留前 4 個字。範例裡的假金鑰和從機密儲存服務讀出來的，都不符合這個格式，所以不會列出。',
      inputFormat: '第一行是金鑰的開頭。其餘每行一個地方：`名稱: 文字`，同一個名稱可能有很多行。',
      outputFormat: '每把金鑰一行：`replace `、開頭、金鑰的前 4 個字，緊接著 `... in 地方, 地方`，依第一次出現的順序。一把都沒有時，印 `nothing to replace`。',
      constraints: ['金鑰的前後不能再緊接小寫字母或數字；接其他符號沒關係', '同一個地方出現很多次，只列一次', '開頭裡的符號就是那個符號'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "pcl-demo-\napp.py: KEY = 'pcl-demo-9f3k2m8q4x7w1z5c'\napp.log: 401 Bearer pcl-demo-9f3k2m8q4x7w1z5c\nprompt-v6: call the API with pcl-demo-9f3k2m8q4x7w1z5c.\nREADME: KEY = 'pcl-demo-your-key-goes-here'\nworker.py: pcl-demo-7h2v9b4n6d1s8r3t\n", output: "replace pcl-demo-9f3k... in app.py, app.log, prompt-v6\nreplace pcl-demo-7h2v... in worker.py", note: '同一把金鑰在三個地方，只要換一次，但三個地方都要清。README 裡的是範例，不是金鑰' },
        { kind: 'edge', input: "pcl-demo-\nstart.sh: KEY=$(read-secret model-key)\nREADME: KEY='pcl-demo-your-key-goes-here'\n", output: "nothing to replace", note: '讀機密服務是對的做法，範例也不用換' },
      ],
      tests: [
        { kind: 'edge', input: "pcl-demo-\napp.log: first pcl-demo-9f3k2m8q4x7w1z5c then pcl-demo-9f3k2m8q4x7w1z5c\napp.py: pcl-demo-9f3k2m8q4x7w1z5c\n", output: "replace pcl-demo-9f3k... in app.log, app.py", note: '同一個地方出現兩次，只寫一次' },
        { kind: 'normal', input: "pcl-demo-\na.py: pcl-demo-7h2v9b4n6d1s8r3t and pcl-demo-9f3k2m8q4x7w1z5c\nb.py: pcl-demo-9f3k2m8q4x7w1z5c\n", output: "replace pcl-demo-7h2v... in a.py\nreplace pcl-demo-9f3k... in a.py, b.py", note: '一行有兩把金鑰，依第一次出現的順序印' },
        { kind: 'edge', input: "pcl-demo-\nnote: pcl-demo-9f3k2m8q4x7w1z5c77\ntrace: id-pcl-demo-9f3k2m8q4x7w1z5c\nchat: 金鑰pcl-demo-9f3k2m8q4x7w1z5c是舊的\nbuild: xpcl-demo-9f3k2m8q4x7w1z5c\n", output: "replace pcl-demo-9f3k... in trace, chat", note: '多兩個字就不是金鑰；前面是減號或中文仍然是金鑰；前面黏著字母就不是' },
        { kind: 'edge', input: "lg.demo.\napp.py: lg.demo.0000aaaa1111bbbb\napp.log: lgxdemox0000aaaa1111bbbb\n", output: "replace lg.demo.0000... in app.py", note: '開頭裡的點就是點，不是「任何一個字」' },
      ],
      hints: [
        '`re.escape(開頭)` 會把點、加號這類符號變成普通的字。',
        '`(?<![0-9a-z])` 是前面不能有小寫字母或數字，`(?![0-9a-z])` 是後面不能有。',
        '常見錯誤（測資會抓到）：把範例裡的假金鑰也算進來；同一個地方列了兩次；把整把金鑰印出來。',
      ],
      solution: { Python: code`import re
import sys

prefix, *lines = sys.stdin.read().splitlines()
format_ = re.compile(r"(?<![0-9a-z])" + re.escape(prefix) + r"([0-9a-z]{16})(?![0-9a-z])")

places_of = {}
for line in lines:
    place, text = line.split(": ", 1)
    for secret in format_.findall(text):
        places = places_of.setdefault(secret, [])
        if place not in places:
            places.append(place)
for secret, places in places_of.items():
    print(f"replace {prefix}{secret[:4]}... in {', '.join(places)}")
if not places_of:
    print("nothing to replace")` },
      judge: 'none',
    },
    {
      id: 'ops17-x-mask', title: '換成代號，再換回來',
      statement: '很多段對話同時進行。客人說的話送給模型之前，把包裹編號換成代號 `[P1]`、`[P2]`，每一段對話自己從 1 開始編。模型的回答送給客人之前，再把代號換回編號。回答裡如果有這段對話沒有的代號，就不要送出。',
      inputFormat: '每行是 `對話 in 文字`（客人說的）或 `對話 out 文字`（模型的回答），依時間排列。包裹編號是 `TW` 加 8 個數字。',
      outputFormat: '`in` 印 `對話 換成代號的文字`。`out` 印 `對話 換回編號的文字`；有不存在的代號時，印 `對話 stop 代號`，只印第一個不存在的。',
      constraints: ['同一段對話裡，同一個編號一直是同一個代號', '代號依編號第一次出現的順序'],
      errorPolicy: '模型的回答可能有不存在的代號，要照題目處理；其他輸入保證正確。',
      samples: [
        { kind: 'normal', input: "ana in Where is TW12345678? I also wait for TW55556666.\nben in TW87654321 is late\nana out [P2] arrives today, [P1] tomorrow.\nben out [P1] arrives on Friday.\n", output: "ana Where is [P1]? I also wait for [P2].\nben [P1] is late\nana TW55556666 arrives today, TW12345678 tomorrow.\nben TW87654321 arrives on Friday.", note: '兩位客人都有 [P1]，指的是不同的包裹' },
        { kind: 'error', input: "ben in TW87654321 is late\nben out [P1] is fine, but [P2] is lost.\n", output: "ben [P1] is late\nben stop [P2]", note: 'ben 沒有第二個包裹，這個代號是模型編出來的' },
      ],
      tests: [
        { kind: 'edge', input: "ana in TW12345678\nana in Is TW12345678 here? And TW12345678?\nana in And TW33334444?\nana out [P2] and [P1]\n", output: "ana [P1]\nana Is [P1] here? And [P1]?\nana And [P2]?\nana TW33334444 and TW12345678", note: '同一個號碼一直是同一個代號，第二個號碼才是 [P2]' },
        { kind: 'edge', input: "ana in TW11112222 and TW33334444\nben in hello\nben out [P2] arrives today.\n", output: "ana [P1] and [P2]\nben hello\nben stop [P2]", note: '[P2] 是 ana 的，不能拿來回答 ben' },
        { kind: 'normal', input: "kim out Hello, how can I help?\nkim in My parcel is TW00001111.\nkim out Thanks, [P1] is on its way.\n", output: "kim Hello, how can I help?\nkim My parcel is [P1].\nkim Thanks, TW00001111 is on its way.", note: '助理先說話，這時還沒有任何代號' },
        { kind: 'edge', input: "ana in TW12345678\nana in TW99990000\nana out [P2] then [P1] then [P2]\n", output: "ana [P1]\nana [P2]\nana TW99990000 then TW12345678 then TW99990000", note: '代號可以重複，也不必照順序' },
      ],
      hints: [
        '用一個字典，讓每一段對話對到自己的對照表：`tables.setdefault(chat, {})`。',
        '`re.sub` 的第二個參數可以是函式，收到找到的代號，回傳編號。',
        '常見錯誤（測資會抓到）：所有的對話共用一張對照表；同一個編號給了兩個代號；遇到不存在的代號時原樣送出。',
      ],
      solution: { Python: code`import re
import sys

codes_of = {}                      # 每一段對話一份對照表
for line in sys.stdin.read().splitlines():
    chat, way, text = line.split(" ", 2)
    codes = codes_of.setdefault(chat, {})
    if way == "in":
        for number in re.findall(r"TW\d{8}", text):
            if number not in codes.values():
                codes[f"[P{len(codes) + 1}]"] = number
        for code, number in codes.items():
            text = text.replace(number, code)
        print(chat, text)
    else:
        unknown = [code for code in re.findall(r"\[P\d+\]", text) if code not in codes]
        if unknown:
            print(chat, "stop", unknown[0])
        else:
            print(chat, re.sub(r"\[P\d+\]", lambda match: codes[match.group()], text))` },
      judge: 'none',
    },
    {
      id: 'ops17-x-keep', title: '今天要刪哪幾份',
      statement: '每一種資料有自己的保存天數。依今天的日期，決定每一筆要留還是要刪，刪的時候列出每一份副本。還在處理的先留著。沒有寫保存天數的種類，不要自己決定，印出來請人處理。',
      inputFormat: '第一行：今天的日期、有幾種資料訂了天數。接著每行一種：`種類 天數`。其餘每行一筆：`名稱 種類 日期 狀態 存在哪些地方`，狀態是 `hold`（還在處理）或 `-`，地方用逗號隔開，中間沒有空格。',
      outputFormat: '每筆一行：`名稱: keep, on hold`、`名稱: no rule for 種類`、`名稱: keep until 到期日` 或 `名稱: delete from 地方, 地方`。最後一行是 `N copies to delete`，把每一份副本都算進去。',
      constraints: ['到期日 = 日期 + 天數；今天已經是到期日，就要刪', '還在處理的，不管種類與日期都先留著'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "2026-12-17 2\nchat 30\nscore 180\nc01 chat 2026-11-02 - database,cache,test-questions\nc02 chat 2026-11-10 hold database,cache\nc03 chat 2026-12-01 - database\ns01 score 2026-11-02 - scores\n", output: "c01: delete from database, cache, test-questions\nc02: keep, on hold\nc03: keep until 2026-12-31\ns01: keep until 2027-05-01\n3 copies to delete", note: 'c02 的案件還在處理；評分紀錄可以留比較久' },
        { kind: 'edge', input: "2026-12-17 1\nchat 30\nc04 chat 2026-11-17 - database,supplier\nr01 recording 2025-01-01 - files\n", output: "c04: delete from database, supplier\nr01: no rule for recording\n2 copies to delete", note: '剛好到期就要刪；沒有規則的種類不能自己決定' },
      ],
      tests: [
        { kind: 'edge', input: "2026-12-17 1\nchat 30\nc05 chat 2026-11-18 - database\n", output: "c05: keep until 2026-12-18\n0 copies to delete", note: '還差一天' },
        { kind: 'edge', input: "2026-03-01 1\nchat 30\nc06 chat 2026-01-30 - database,backup-list\nc07 chat 2026-01-31 - database\n", output: "c06: delete from database, backup-list\nc07: keep until 2026-03-02\n2 copies to delete", note: '跨過二月，不能當成「一個月」' },
        { kind: 'edge', input: "2026-12-17 1\nchat 30\nx01 photo 2020-01-01 hold files,cache\n", output: "x01: keep, on hold\n0 copies to delete", note: '還在處理的先留著，即使沒有規則' },
        { kind: 'normal', input: "2026-12-17 3\nchat 30\nscore 180\nlog 14\na1 log 2026-12-03 - logs,search\na2 log 2026-12-04 - logs\na3 score 2026-06-20 - scores\na4 score 2026-06-21 - scores\n", output: "a1: delete from logs, search\na2: keep until 2026-12-18\na3: delete from scores\na4: keep until 2026-12-18\n3 copies to delete", note: '三種資料，期限都不同' },
      ],
      hints: [
        '`date.fromisoformat("2026-12-17")` 可以讀日期，加上 `timedelta(days=30)` 就是 30 天之後。',
        '判斷的順序很重要：先看是不是還在處理，再看有沒有規則，最後才看日期。',
        '常見錯誤（測資會抓到）：到期當天還留著；一筆只算一份；沒有規則的種類直接刪掉。',
      ],
      solution: { Python: code`import sys
from datetime import date, timedelta

first, *lines = sys.stdin.read().splitlines()
today, kinds = first.split()
today, kinds = date.fromisoformat(today), int(kinds)
days_of = {name: int(days) for name, days in (line.split() for line in lines[:kinds])}

copies = 0
for line in lines[kinds:]:
    name, kind, day, hold, places = line.split()
    places = places.split(",")
    if hold == "hold":
        print(f"{name}: keep, on hold")
    elif kind not in days_of:
        print(f"{name}: no rule for {kind}")
    else:
        last = date.fromisoformat(day) + timedelta(days=days_of[kind])
        if today < last:
            print(f"{name}: keep until {last}")
        else:
            print(f"{name}: delete from {', '.join(places)}")
            copies += len(places)
print(f"{copies} copies to delete")` },
      judge: 'none',
    },
    {
      id: 'ops17-x-weights', title: '這個模型檔可以載入嗎',
      statement: '檔案已經有人檢查過，列出載入時會呼叫哪些函式，也算好了校驗碼。有三個條件：呼叫的函式都在允許的名單上、有人核准過這個模型、校驗碼和核准時的相同。依這個順序檢查，印出第一個不符合的理由。',
      inputFormat: '第一行：核准過的模型有幾個，接著是允許呼叫的函式，可能一個都沒有。接著每行一個核准過的模型：`名稱 校驗碼`。其餘每行一個檔案：`名稱 校驗碼 會呼叫的函式`，函式用逗號隔開，沒有的寫 `-`。',
      outputFormat: '每個檔案一行：`名稱: load`、`名稱: refuse, calls 函式`（第一個不在名單上的）、`名稱: refuse, nobody approved it` 或 `名稱: refuse, not the approved file`。',
      constraints: ['校驗碼的大小寫視為相同', '校驗碼要和同一個名稱的比較，不是和任何一個核准過的比較'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "2 torch._utils._rebuild_tensor_v2 collections.OrderedDict\nintent-v3 c2d2b7ac\nintent-v4 91aa07de\nintent-v3 c2d2b7ac collections.OrderedDict,torch._utils._rebuild_tensor_v2\nintent-v4 4eaaad9c collections.OrderedDict\nintent-v4-fast 0af03905 builtins.print\n", output: "intent-v3: load\nintent-v4: refuse, not the approved file\nintent-v4-fast: refuse, calls builtins.print", note: 'v3 可以載入；v4 的內容和核准的不同；fast 會呼叫名單以外的函式' },
        { kind: 'edge', input: "1\nsmall 11112222\nsmall 11112222 -\nhelper 33334444 -\n", output: "small: load\nhelper: refuse, nobody approved it", note: '沒有呼叫任何函式，也要有人核准過' },
      ],
      tests: [
        { kind: 'edge', input: "1 collections.OrderedDict\nmodel aaaa0001\nmodel aaaa0001 collections.OrderedDict,collections.Counter,os.getcwd\n", output: "model: refuse, calls collections.Counter", note: '第一個名稱在名單上，後面的不在；印第一個不在名單上的' },
        { kind: 'edge', input: "1\nmodel AAAA0001\nmodel aaaa0001 -\n", output: "model: load", note: '校驗碼的大小寫沒有差別' },
        { kind: 'normal', input: "2 numpy.dtype\na 0001\nb 0002\nb 0001 numpy.dtype\na 0001 numpy.dtype\n", output: "b: refuse, not the approved file\na: load", note: 'b 拿到的是 a 的檔案' },
        { kind: 'edge', input: "0\nfree-model 77778888 -\n", output: "free-model: refuse, nobody approved it", note: '還沒有核准任何檔案' },
      ],
      hints: [
        '名單是「允許哪些」，不是「禁止哪些」。危險的函式列不完。',
        '核准過的模型放進字典，用名稱找出校驗碼。',
        '常見錯誤（測資會抓到）：只擋幾個有名的危險函式；只看第一個函式；拿到別的模型的檔案也讓它通過。',
      ],
      solution: { Python: code`import sys

first, *lines = sys.stdin.read().splitlines()
count, *allowed = first.split()
approved = dict(line.split() for line in lines[:int(count)])

for line in lines[int(count):]:
    name, digest, calls = line.split()
    strange = [call for call in calls.split(",") if call != "-" and call not in allowed]
    if strange:
        print(f"{name}: refuse, calls {strange[0]}")
    elif name not in approved:
        print(f"{name}: refuse, nobody approved it")
    elif approved[name].lower() != digest.lower():
        print(f"{name}: refuse, not the approved file")
    else:
        print(f"{name}: load")` },
      judge: 'none',
    },
    {
      id: 'ops17-x-evidence', title: '證據齊不齊',
      statement: '每一個項目都列出需要哪幾種證據，以及多少天之內的才算新。找出還缺什麼。這一題只判斷證據齊不齊，不判斷合不合法。',
      inputFormat: '第一行：今天的日期、有幾個項目。接著每行一個項目：`名稱 天數 需要的證據`，證據用逗號隔開。其餘每行一份已經有的證據：`項目 種類 日期 負責人`，沒有負責人的寫 `-`，順序不一定。',
      outputFormat: '每個項目一行：`名稱: complete`，或 `名稱: 問題, 問題`。問題依需要的順序列出，每一種證據最多一個：`種類 missing`、`種類 too old` 或 `種類 has no owner`。最後一行是 `N of 總數 complete`。',
      constraints: ['同一種證據有很多份時，只看日期最新的那一份', '剛好等於天數還算新', '又舊又沒有負責人時，印 `too old`'],
      errorPolicy: '輸入保證格式正確，同一個項目的同一種證據，日期不會相同。',
      samples: [
        { kind: 'normal', input: "2026-12-17 3\nkeys 90 policy,scan\nprivacy 180 policy,delete-log\nmodel-files 365 approved-list\nkeys policy 2026-11-01 kim\nkeys scan 2026-12-16 lee\nprivacy policy 2026-03-01 kim\nmodel-files approved-list 2026-10-10 -\n", output: "keys: complete\nprivacy: policy too old, delete-log missing\nmodel-files: approved-list has no owner\n1 of 3 complete", note: 'privacy 的政策太舊，刪除紀錄也沒有；核准名單沒有人負責' },
        { kind: 'edge', input: "2026-12-17 1\nkeys 30 scan\nkeys scan 2026-06-01 lee\nkeys scan 2026-11-17 kim\n", output: "keys: complete\n1 of 1 complete", note: '看最新的一份；剛好 30 天還算' },
      ],
      tests: [
        { kind: 'edge', input: "2026-12-17 1\nkeys 30 scan\nkeys scan 2026-11-16 lee\n", output: "keys: scan too old\n0 of 1 complete", note: '第 31 天就太舊了' },
        { kind: 'edge', input: "2026-12-17 2\nkeys 90 scan\nlogs 90 scan,policy\nkeys scan 2026-12-01 lee\nlogs policy 2025-12-01 kim\n", output: "keys: complete\nlogs: scan missing, policy too old\n1 of 2 complete", note: 'keys 的掃描不能拿來當 logs 的；缺了一份，後面的還是要看' },
        { kind: 'edge', input: "2026-12-17 1\ndrill 365 report\ndrill report 2026-12-01 -\ndrill report 2026-01-05 may\n", output: "drill: report has no owner\n0 of 1 complete", note: '最新的一份沒有負責人，就要補，不能拿舊的代替' },
        { kind: 'normal', input: "2026-12-17 2\nnotice 365 screenshot\nprivacy 180 policy,delete-log,request-log\nprivacy request-log 2026-12-02 kim\nprivacy policy 2026-10-01 kim\nnotice screenshot 2026-09-09 lee\nprivacy delete-log 2026-12-10 may\n", output: "notice: complete\nprivacy: complete\n2 of 2 complete", note: '全部都有，而且都還有效' },
      ],
      hints: [
        '字典的鍵可以是 `(項目, 種類)`，值放最新一份的日期與負責人。',
        '`2026-12-17` 這種寫法的日期，直接用文字比較，大的就是比較新的。',
        '常見錯誤（測資會抓到）：把最後一行當成最新的；缺了一種就不再往下看；別的項目的證據也拿來用。',
      ],
      solution: { Python: code`import sys
from datetime import date

first, *lines = sys.stdin.read().splitlines()
today, count = first.split()
today, count = date.fromisoformat(today), int(count)

newest = {}                        # （項目, 種類）→ 最新的一份：日期與負責人
for line in lines[count:]:
    item, kind, day, owner = line.split()
    newest[item, kind] = max(newest.get((item, kind), ("", "")), (day, owner))

complete = 0
for line in lines[:count]:
    item, days, kinds = line.split()
    problems = []
    for kind in kinds.split(","):
        if (item, kind) not in newest:
            problems.append(f"{kind} missing")
            continue
        day, owner = newest[item, kind]
        if (today - date.fromisoformat(day)).days > int(days):
            problems.append(f"{kind} too old")
        elif owner == "-":
            problems.append(f"{kind} has no owner")
    print(f"{item}: {', '.join(problems) or 'complete'}")
    complete += not problems
print(f"{complete} of {count} complete")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ops17-q-log', prompt: '在日誌裡發現一把還能用的金鑰。第一步該做什麼？',
      options: ['把日誌裡的那一行刪掉', '找出是誰寫進去的，請他說明', '讓這把金鑰失效，再換上新的', '把日誌改成只有團隊能讀'],
      answer: 2, explanation: '看過日誌的人可能已經抄走了，只有讓它失效，才能阻止別人繼續用，就算服務因此暫停也要先做。刪掉那一行與限制權限之後也要做，但是擋不住已經拿到金鑰的人。',
    },
    {
      id: 'ops17-q-prompt', prompt: '助理要查包裹的位置，查詢的 API 需要金鑰。金鑰該放在哪裡？',
      options: ['只有伺服器上的程式讀得到的地方', '寫在提示裡，並提醒模型不要說出去', '寫在提示裡，但每天換一把', '請客人自己輸入，模型才不會記住'],
      answer: 0, explanation: '模型只要說出要查哪一個包裹，由我們的程式去呼叫 API。寫在提示裡的內容會送到供應商，也會留在紀錄裡，客人還可能問得出來；提醒模型不要說，並不可靠。',
    },
    {
      id: 'ops17-q-code', prompt: '模型回答 Ben：「[PARCEL3] 明天會到」，但是 Ben 的對話裡只有 `[PARCEL1]`。程式該怎麼做？',
      options: ['換成 `[PARCEL1]` 的編號，因為 Ben 只有一個包裹', '先不要送出，請真人處理', '從別的對話找出 `[PARCEL3]` 是哪一個', '把代號刪掉，其他的文字照樣送出'],
      answer: 1, explanation: '這個代號是模型自己寫出來的，不知道它說的是哪一個包裹，連「明天會到」也不能相信。從別的對話找，會把另一位客人的資料告訴 Ben。',
    },
    {
      id: 'ops17-q-copy', prompt: '規定是「對話留 30 天」。程式每天從資料庫刪掉到期的對話。還可能漏了什麼？',
      options: ['沒有漏，資料庫才是正式的資料', '要多留幾天，免得客人後來又問', '要改成每小時刪一次', '搜尋的快取與抽去評估的題目'],
      answer: 3, explanation: '同一段對話常常有好幾份：快取、評估題目、備份，以及供應商那裡。只刪資料庫，別的地方還讀得到。多久刪一次，不會改變漏掉的地方。',
    },
    {
      id: 'ops17-q-file', prompt: '下載的模型檔只有資料，沒有會執行的程式，可是 SHA-256 和核准時的不同。該怎麼辦？',
      options: ['不要載入，先查清楚為什麼不同', '可以載入，因為裡面沒有程式', '把核准清單改成新的 SHA-256', '載入之後，多測幾個問題就好'],
      answer: 0, explanation: '沒有程式，只代表載入時不會執行別的東西。內容不同，模型的回答就可能不同，而且不知道是誰改的、改了什麼。直接改清單，等於沒有核准；少量的測試也不一定碰得到被改的地方。',
    },
    {
      id: 'ops17-q-list', prompt: '要檢查 pickle 檔會呼叫哪些函式。哪一種規則比較安全？',
      options: ['擋下名單上的危險函式，其他都放行', '檔案小於 1 MB 就放行', '只放行名單上的函式，其他都擋下', '是同事傳來的就放行'],
      answer: 2, explanation: '危險的函式太多，列不完，漏掉一個就會出事。改成只允許需要的那幾個，沒有想到的就會被擋下來。檔案大小與誰傳來的，都不能說明裡面有什麼。',
    },
    {
      id: 'ops17-q-chain', prompt: '稽核紀錄的每一筆，都帶著前一筆的指紋。為什麼還要把最後一個指紋另外存一份？',
      options: ['這樣檢查起來比較快', '整份重寫之後，每一筆都接得起來', '指紋每天會自動改變，要留下舊的', '有了它，就沒有人能修改紀錄'],
      answer: 1, explanation: '能寫紀錄的人，也能把後面的指紋全部重算一次。這時只有和放在別處的那一份比較，才看得出不同。它讓你發現被改過，但是不能阻止修改。',
    },
    {
      id: 'ops17-q-evidence', prompt: '客戶問：「你們怎麼確定金鑰沒有外洩？」哪一個回答最有用？',
      options: ['我們完全符合所有的規定', '我們的工程師都很小心，從來沒有出過事', '我們用的是大公司的模型，他們會負責', '附上昨天的掃描結果與換金鑰的紀錄'],
      answer: 3, explanation: '前面三個都沒有東西可以查。掃描結果與更換紀錄，寫得出日期與負責人，對方能自己看。它們也不能保證一定沒有外洩，所以要說明掃描認得哪些格式。',
    },
  ],
};
