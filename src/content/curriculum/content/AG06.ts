import type { LessonContent } from '../schema';
import type { LoopCase, LoopExplorer, LoopRule } from '@/lib/agent/loop';
import type { Goal, Tool, World } from '@/lib/agent/run';

const code = String.raw;

/**
 * AG06 Agent 迴圈 (python-code, standard library only, and agent-explorer: agent-workflow, AE1 `loop`, docs/curriculum/AG0_AGENT_CAPABILITY.md §5).
 * AG03 has a loop that ends one way; here every end has a name, "done" is looked up in the data, the history stays whole and each step is written
 * down. Retries and doing things twice are AG22's, shortening the history AG08's, traces AG24's.
 *
 * The blog, its tools and the "model" are the course's own (示意資料): no model was asked. The programs have a scripted model and a scripted clock, so
 * they need no key and no network and always print the same. tests/ag06-facts.test.ts holds the prose to the engine.
 *
 * Sources, read on 2026-12-16: Claude, "Handling stop reasons" (tool_use, end_turn, max_tokens, pause_turn, refusal, model_context_window_exceeded;
 * a request cut off is asked for again with more room; an empty answer after tool results); Claude Agent SDK, "Agent loop" (max_turns and
 * max_budget_usd have no limit unless they are set, error_max_turns, the last answer may go over the budget); OpenAI Agents SDK, "Running agents" (MaxTurnsExceeded);
 * Anthropic, "Building effective agents" (stopping conditions, the truth from the environment at each step).
 */
const WORLD: World = {
  文章: { a1: { 標題: '秋天的市集', 狀態: '草稿', 封面: '有' }, a2: { 標題: '碼頭的貓', 狀態: '草稿', 封面: '沒有' } },
  首頁: {},
};
const TOOLS: Tool[] = [
  { name: 'find_post', does: '用標題查文章的編號和狀態。', params: { title: '文章的完整標題' }, seconds: 1, tokens: 30, act: { kind: 'find', table: '文章', by: { 標題: 'title' } } },
  { name: 'publish', does: '把草稿公開。沒有封面的文章不能公開。', params: { post_id: '文章編號' }, seconds: 1, tokens: 20, act: { kind: 'set', table: '文章', row: 'post_id', put: { 狀態: '公開' }, needs: [{ table: '文章', row: 'post_id', field: '封面', is: '有', error: '這篇文章沒有封面，不能公開' }] } },
  { name: 'pin', does: '把公開的文章放上首頁。', params: { post_id: '文章編號' }, seconds: 1, tokens: 20, act: { kind: 'add', table: '首頁', put: { 文章: { param: 'post_id' } }, needs: [{ table: '文章', row: 'post_id', field: '狀態', is: '公開', error: '草稿不能放上首頁' }] } },
];
const find = (title: string): LoopRule => ({ when: [{ ask: 'post', is: 'new' }], move: { thought: '先查文章的編號。', call: { key: 'post', tool: 'find_post', args: { title } } } });
const onPost = (tool: string, thought: string) => ({ thought, call: { key: tool, tool, args: { post_id: { from: 'post', field: 'id' } } } });
const BOTH: Goal[] = [{ table: '文章', where: { 標題: '秋天的市集', 狀態: '公開' } }, { table: '首頁', where: { 文章: 'a1' } }];
const FALL = { text: '把〈秋天的市集〉公開，再放上首頁。', wants: '文章是公開的，首頁也有它', goals: BOTH, once: { thought: '沒有工具可以用。', say: '我沒辦法改文章。' } };
const DONE = '已經公開，也放上首頁了。';
const CASES: LoopCase[] = [
  { ...FALL, id: 'both', label: '公開並放上首頁', missing: '還沒有全部做完。', rules: [find('秋天的市集'), { when: [{ ask: 'publish', is: 'new' }], move: onPost('publish', '編號是 a1，先公開。') }, { when: [{ ask: 'pin', is: 'new' }], move: onPost('pin', '公開了，再放上首頁。') }, { when: [], move: { thought: '兩件事都做完了。', say: DONE } }] },
  { ...FALL, id: 'half', label: '漏了一件事', missing: '文章公開了，但是首頁還沒有它。', rules: [find('秋天的市集'), { when: [{ ask: 'publish', is: 'new' }], move: onPost('publish', '編號是 a1，先公開。') }, { when: [{ told: true }, { ask: 'pin', is: 'new' }], move: onPost('pin', '還沒放上首頁，現在補做。') }, { when: [], move: { thought: '應該都做完了。', say: DONE } }] },
  { id: 'cover', label: '缺少封面', never: true, text: '把〈碼頭的貓〉公開。', wants: '文章是公開的', goals: [{ table: '文章', where: { 標題: '碼頭的貓', 狀態: '公開' } }], missing: '文章還是草稿。', once: FALL.once, rules: [find('碼頭的貓'), { when: [], move: onPost('publish', '編號是 a2，公開它。') }] },
  { ...FALL, id: 'claim', label: '一直說做完了', never: true, missing: '文章還是草稿，首頁也沒有它。', rules: [find('秋天的市集'), { when: [], move: { thought: '查到文章了，應該就算做完了。', say: DONE } }] },
];
const DATA = { world: WORLD, tools: TOOLS, cases: CASES, model: { plain: 60, base: 380, output: 40, note: 20, seconds: 2 } }, START = { way: 'loop' as const, same: 'no' as const, check: false, fix: 0 };
const LOOP: LoopExplorer = {
  ...DATA, view: 'loop', id: 'ag06-loop', title: '迴圈裡發生的每一件事', case: 'both', settings: { ...START, most: 6 }, limits: [3, 6, 12], switches: ['most', 'same', 'check'], messages: true,
  description: '先一輪一輪看「公開並放上首頁」，注意訊息歷史怎麼變長。再看「漏了一件事」，把「說做完的時候」改成先查資料表。',
};
const ENDS = ['模型給了答案', '做了重複的事，程式停下來', '到達次數上限'], DID = ['有做到', '沒有做到'], NEXT = ['執行工具，再來一輪', '檢查有沒有做到，再結束', '不能執行，先補救', '停下來，告訴使用者'];

export const AG06: LessonContent = {
  lessonId: 'AG06',
  motivation: '部落格團隊用 Agent 公開文章、放上首頁。有時它說做好了，首頁卻沒有更新；有時它一直重試同一個失敗的步驟，到月底看帳單才發現。問題常常不在模型，而在包住它的那個迴圈。這一課用 Python 寫出這個迴圈：知道什麼時候繼續、什麼時候算完成、什麼時候該放棄，也留下查得到的紀錄。',
  sections: [
    {
      id: 'ag06-four', title: '四個步驟，一直重複',
      blocks: [
        { type: 'p', text: 'AG03 寫過一個會執行工具的迴圈，AG05 說明了為什麼要停。這一課把它寫成可以放進產品的樣子。骨架只有四步：' },
        { type: 'list', ordered: true, items: ['呼叫模型，送出到目前為止的訊息。', '看它的回應。要用工具，就由程式執行。', '把請求和結果附加到訊息後面。', '沒有結束，也沒有到上限，就回到第一步。'] },
        { type: 'example', id: 'ag06-e-loop' },
        { type: 'p', text: '和 AG03 最大的不同，是它回傳 `status`。只回傳一段文字，呼叫它的程式分不出這是完成的回答，還是到達上限前的最後一句話。這裡的三次執行，各有各的結局：' },
        { type: 'table', head: ['`status`', '發生什麼事', '呼叫它的程式該做什麼'], rows: [
          ['`done`', '第 2 個請求寫錯編號，工具回報錯誤，模型改正以後在第 4 輪完成', '把回答交給使用者'],
          ['`max_tokens`', '第 2 輪的請求寫到一半就被截斷，參數是空的', '不能執行它，提高長度上限再試'],
          ['`max_turns`', '一直查同一篇文章，6 輪都沒有結束', '說明做到哪裡，或轉給人處理'],
        ] },
      ],
    },
    {
      id: 'ag06-history', title: '訊息歷史：請求和結果要成對',
      blocks: [
        { type: 'p', text: '模型不記得上一輪。它每一次都從頭讀完整份訊息歷史，所以歷史裡有什麼，它就知道什麼。下面的探索器把歷史一則一則列出來：' },
        { type: 'example', id: 'ag06-loop' },
        { type: 'p', text: '「公開並放上首頁」結束時有 8 則訊息：使用者的 1 則、3 個請求、3 個結果，還有最後的回答。第 1 輪讀 380 個 token，到第 4 輪變成 570 個。' },
        { type: 'p', text: '歷史要符合三條規則，否則服務會拒絕，模型也會搞錯：' },
        { type: 'list', items: ['模型的請求要留著，不能只留結果。', '每個請求剛好有一個編號相同的結果。失敗、逾時、沒有執行，也要有結果。', '結果要緊接在請求後面，中間不能插進別的話。'] },
        { type: 'p', text: '一般的情況不難做到。配對通常是在這三種時候弄壞的：' },
        { type: 'table', head: ['什麼時候', '哪裡壞了', '怎麼做'], rows: [
          ['為了省 token，刪掉舊的訊息', '請求刪了，結果還在', '請求和它的結果一起刪，或一起留'],
          ['工具執行到一半，程式當掉，之後接著跑', '最後的請求沒有結果', '補上一個結果，寫明中斷了，不確定有沒有做完'],
          ['Agent 還在做事，使用者又傳了一句話', '插在請求和結果中間', '先等結果附加完，再放使用者的話'],
        ] },
        { type: 'p', text: '送出以前先檢查一次，問題會在你的程式裡出現，而不是等服務回傳看不懂的錯誤。第二個程式練習就是寫這個檢查。' },
      ],
    },
    {
      id: 'ag06-reason', title: '看停止的原因，不要看文字',
      blocks: [
        { type: 'p', text: '模型的每次回應都帶著一個停止的原因。用它決定下一步，不要在文字裡找「完成」兩個字。下面是 Claude 的名稱（查閱日期 2026-12-16），其他服務的名稱不同，意思差不多：' },
        { type: 'table', head: ['原因', '意思', '迴圈該做什麼'], rows: [
          ['`tool_use`', '要用工具', '執行，附加結果，再來一輪'],
          ['`end_turn`', '說完了', '檢查有沒有做到，通過才結束'],
          ['`max_tokens`', '寫到長度上限，被截斷', '寫到一半的請求不能執行。提高上限，再要一次'],
          ['`pause_turn`', '服務那一邊的工具先停一下', '把回應原樣附加到歷史，再呼叫一次'],
          ['`refusal`', '拒絕回答', '停下來告訴使用者，不要用同樣的內容一直試'],
          ['`model_context_window_exceeded`', '歷史加上回答，裝不下了', '當成被截斷，先把歷史變短。AG08 會談怎麼做'],
        ] },
        { type: 'p', text: '遇到不認識的原因，就當成沒有完成。服務之後可能增加新的原因，程式不應該把它當作成功。' },
        { type: 'callout', tone: 'note', title: '有時會收到空的回答', text: '原因是 `end_turn`，內容卻是空的。Claude 的文件說，這通常發生在工具結果的後面又加了一段文字。把那段文字拿掉，不要把同樣的歷史原封不動再送一次。' },
      ],
    },
    {
      id: 'ag06-done', title: '說做完，不等於做完',
      blocks: [
        { type: 'p', text: '在探索器選「漏了一件事」。模型公開了文章，忘了放上首頁，卻說兩件事都做好了。直接相信它，3 輪就結束，結果是沒有做到。改成先查資料表，程式發現首頁沒有這篇，把缺少的事告訴模型，它補做以後在第 5 輪完成。' },
        { type: 'p', text: '多花的兩輪，讓 token 從 1,460 個變成 2,740 個。換到的是真的做完。' },
        { type: 'example', id: 'ag06-e-done' },
        { type: 'list', items: [
          '查資料表、檔案或測試的結果。問模型「你確定嗎」，得到的還是模型說的話。',
          '退回的時候，說清楚缺什麼。只說「請再檢查」，模型不知道要補哪一件。',
          '退回也算一輪。「一直說做完了」不管退回幾次都一樣，最後要靠上限停下來。',
        ] },
        { type: 'p', text: '反過來也要注意。把探索器的上限改成 3 次，「公開並放上首頁」會因為到達上限而結束，可是兩件事其實都做好了，只差模型說一聲。所以到達上限時也要查一次資料，才能告訴使用者哪些已經改了。' },
        { type: 'callout', tone: 'note', title: '有些事查不出來', text: '文章有沒有公開，程式查得到。文章寫得好不好、回答對不對，程式通常不知道。這時只能檢查一部分，例如格式、有沒有引用來源，其他的交給人，或用 AG20 的評估方法。' },
      ],
    },
    {
      id: 'ag06-limits', title: '最後一道：程式自己停',
      blocks: [
        { type: 'p', text: '完成判斷處理正常的結局。停止條件處理走不出來的情況。一個條件不夠，因為它們擋住的東西不同：' },
        { type: 'table', head: ['條件', '擋住什麼', '怎麼定'], rows: [
          ['最大回合數', '任何繞不出來的情況', '正常的工作要幾輪，再多留一點'],
          ['token 或費用', '輪數不多，但是每一輪都很長', '做這件事，你最多願意花多少'],
          ['時間', '工具很慢，或在等別人', '使用者願意等多久'],
          ['重複偵測', '同樣的行動，得到同樣的結果', '第幾次出現才算，看這個工具會不會需要重複用'],
        ] },
        { type: 'example', id: 'ag06-e-stop' },
        { type: 'p', text: '「等匯出」被擋錯了。連續兩次都是處理中，看起來像重複，其實再等一下就好。放寬到 5 次可以解決，更好的做法是由程式自己等，等到匯出完成才把結果交給模型。這樣每等一次，就不用多問模型一次。' },
        { type: 'p', text: '用現成的套件時，先查預設值。Claude Agent SDK 的 `max_turns` 和 `max_budget_usd` 沒有設定就沒有上限；到達輪數上限時，結果會標成 `error_max_turns`。費用上限可能會超過一點，因為跨過上限的那一次回應還是會寫完。OpenAI Agents SDK 超過 `max_turns` 時，會丟出 `MaxTurnsExceeded`（查閱日期 2026-12-16）。' },
      ],
    },
    {
      id: 'ag06-log', title: '每一步都留下紀錄',
      blocks: [
        { type: 'p', text: 'Agent 每次走的路可能不同，出錯以後不一定能重現。當時留下的紀錄，常常是唯一的線索。一步寫一行：' },
        { type: 'table', head: ['記什麼', '用來回答什麼問題'], rows: [
          ['哪一次執行、第幾輪', '這些步驟屬於同一件工作嗎？順序是什麼？'],
          ['模型還是工具、工具的名稱和編號', '是誰做的？'],
          ['輸入和輸出', '它看到什麼，又做了什麼？太長的可以只留開頭和長度'],
          ['成功或失敗、停止的原因', '從哪一步開始不對？為什麼結束？'],
          ['時間和 token', '慢在哪裡？貴在哪裡？'],
        ] },
        { type: 'example', id: 'ag06-e-log' },
        { type: 'p', text: '查問題的時候，先看最後停止的原因，再找第一個失敗的工具。這裡是第 2 輪的 `book_room`，`hours` 填了 30。接著用 AG05 的方法往回看：30 這個數字是從哪一個觀察來的？' },
        { type: 'callout', tone: 'warning', title: '紀錄也會洩漏資料', text: '輸入和輸出裡常有電話、地址和金鑰。寫進去以前就要遮住，事後再刪往往來不及。也要決定誰看得到、保留多久。' },
        { type: 'p', text: '這一課的模型是寫好的腳本，所以結果每次都一樣，很適合測試迴圈本身。換成真的模型以後，這些檢查和紀錄要照樣留著：模型會變，迴圈該守的規則不變。' },
      ],
    },
  ],
  examples: [
    {
      id: 'ag06-e-loop', title: '最小可用的迴圈',
      description: '四個步驟都標在程式裡。模型是寫好的腳本，所以每次執行都一樣。注意回傳的不只是文字，還有結束的原因。',
      code: { Python: code`POSTS = {'a1': {'title': '秋天的市集', 'status': '草稿'}}

def find_post(title):
    return [{'id': key, **post} for key, post in POSTS.items() if post['title'] == title]

def publish(post_id):
    if post_id not in POSTS:
        raise ValueError(f'沒有 {post_id} 這篇文章，請先用 find_post 查編號')
    POSTS[post_id]['status'] = '公開'
    return {'id': post_id, 'status': '公開'}

TOOLS = {'find_post': find_post, 'publish': publish}
LOG = []                                                     # 給工程師看的，不送給模型

def ask(id, name, **args):
    return {'stop': 'tool_use', 'calls': [{'id': id, 'name': name, 'args': args}]}

def scripted(*replies):
    """示意的模型：照順序給出寫好的回應。"""
    left = iter(replies)
    return lambda messages: next(left)

def run(model, question, max_turns=6):
    messages = [{'role': 'user', 'content': question}]
    def finish(status, text=''):
        return {'status': status, 'text': text, 'turns': turn, 'messages': messages}
    for turn in range(1, max_turns + 1):
        reply = model(messages)                              # 1. 呼叫模型
        if reply['stop'] == 'end':
            messages.append({'role': 'assistant', 'content': reply['text']})
            return finish('done', reply['text'])
        if reply['stop'] != 'tool_use':                      # 例如寫到一半被截斷
            return finish(reply['stop'])
        messages.append({'role': 'assistant', 'calls': reply['calls']})
        for call in reply['calls']:
            try:
                content = TOOLS[call['name']](**call['args'])     # 2. 執行工具
            except ValueError as e:                          # 預期中的錯誤：說清楚，讓模型能改
                content = f'錯誤：{e}'
            except Exception as e:                           # 其他的錯誤：細節只寫進自己的紀錄
                LOG.append(f"{call['name']} {type(e).__name__}: {e}")
                content = '錯誤：工具暫時不能用'
            messages.append({'role': 'tool', 'id': call['id'], 'content': content})  # 3. 附加結果
    return finish('max_turns')                               # 4. 再來一輪，直到上限

find = ask('call_1', 'find_post', title='秋天的市集')
wrong = ask('call_2', 'publish', post_id='a9')               # 沒有這個編號
right = ask('call_3', 'publish', post_id='a1')
cut = {'stop': 'max_tokens', 'calls': [{'id': 'call_2', 'name': 'publish', 'args': {}}]}
end = {'stop': 'end', 'text': '已經公開。'}

question = '把〈秋天的市集〉公開。'
good = run(scripted(find, wrong, right, end), question)
for message in good['messages']:
    content = message.get('content') or [c['id'] for c in message['calls']]
    print(message['role'], message.get('id', '-'), content)
print()
for name, result in [
    ('改正以後完成', good),
    ('請求寫到一半', run(scripted(find, cut), question)),
    ('一直查同一個', run(lambda messages: ask(f'call_{len(messages)}', 'find_post', title='秋天的市集'), question)),
]:
    print(f"{name} → {result['status']}，{result['turns']} 輪，{len(result['messages'])} 則訊息")` },
      output: "user - 把〈秋天的市集〉公開。\nassistant - ['call_1']\ntool call_1 [{'id': 'a1', 'title': '秋天的市集', 'status': '草稿'}]\nassistant - ['call_2']\ntool call_2 錯誤：沒有 a9 這篇文章，請先用 find_post 查編號\nassistant - ['call_3']\ntool call_3 {'id': 'a1', 'status': '公開'}\nassistant - 已經公開。\n\n改正以後完成 → done，4 輪，8 則訊息\n請求寫到一半 → max_tokens，2 輪，3 則訊息\n一直查同一個 → max_turns，6 輪，13 則訊息\n",
    },
    {
      id: 'ag06-e-done', title: '完成判斷：還缺什麼',
      description: '`missing` 看資料，說出還缺什麼。第一個模型被退回以後補做，第二個怎麼退回都沒有用，最後由上限停下來。',
      code: { Python: code`def run(model, act, missing, max_turns=5):
    """missing() 看資料，說出還缺什麼；都做到了就是空的。"""
    messages = [{'role': 'user', 'content': '把 a1 公開，再放上首頁。'}]
    for turn in range(1, max_turns + 1):
        kind, text = model(messages)
        messages.append({'role': 'assistant', 'content': text})
        if kind == 'tool':
            messages.append({'role': 'tool', 'content': act(text)})
            print(turn, '工具', text)
            continue
        left = missing()
        if not left:
            print(turn, '完成', text)
            return 'done'
        print(turn, '退回', text, '→', '、'.join(left))
        messages.append({'role': 'user', 'content': '還沒有完成：' + '、'.join(left)})
    return 'max_turns'

def job(model):
    post, home = {'status': '草稿'}, []
    def act(text):
        if text == 'publish a1':
            post['status'] = '公開'
        if text == 'pin a1':
            home.append('a1')
        return 'ok'
    def missing():
        checks = {'文章還是草稿': post['status'] == '公開', '首頁沒有這篇': 'a1' in home}
        return [what for what, ok in checks.items() if not ok]
    return run(model, act, missing)

def forgetful(messages):
    """示意的模型：先漏掉首頁，被退回才補做。"""
    last = messages[-1]['content']
    if len(messages) == 1:
        return 'tool', 'publish a1'
    return ('tool', 'pin a1') if last.startswith('還沒有完成') else ('say', '都做好了。')

print('結果：', job(forgetful))
print('結果：', job(lambda messages: ('say', '都做好了。')))` },
      output: "1 工具 publish a1\n2 退回 都做好了。 → 首頁沒有這篇\n3 工具 pin a1\n4 完成 都做好了。\n結果： done\n1 退回 都做好了。 → 文章還是草稿、首頁沒有這篇\n2 退回 都做好了。 → 文章還是草稿、首頁沒有這篇\n3 退回 都做好了。 → 文章還是草稿、首頁沒有這篇\n4 退回 都做好了。 → 文章還是草稿、首頁沒有這篇\n5 退回 都做好了。 → 文章還是草稿、首頁沒有這篇\n結果： max_turns\n",
    },
    {
      id: 'ag06-e-stop', title: '三種停止條件，一個地方檢查',
      description: '`Guard` 每一輪結束以後檢查一次，並說出停下來的原因。看「等匯出」為什麼被擋錯。',
      code: { Python: code`import json

class Guard:
    """每一輪結束以後問一次：還可以繼續嗎？"""
    def __init__(self, max_turns=10, max_tokens=5000, max_repeat=2):
        self.max_turns, self.max_tokens, self.max_repeat = max_turns, max_tokens, max_repeat
        self.turns = self.tokens = 0
        self.seen = {}

    def check(self, name, args, result, tokens):
        self.turns += 1
        self.tokens += tokens
        step = json.dumps([name, args, result], sort_keys=True)      # 參數的順序不同也算一樣
        self.seen[step] = self.seen.get(step, 0) + 1
        if self.seen[step] >= self.max_repeat:
            return f'同樣的事做了 {self.seen[step]} 次'
        if self.tokens >= self.max_tokens:
            return f'用了 {self.tokens} 個 token'
        if self.turns >= self.max_turns:
            return f'到了第 {self.turns} 輪'
        return None

def replay(name, steps, **limits):
    guard = Guard(**limits)
    for step in steps:
        reason = guard.check(*step)
        if reason:
            print(name, '→ 停：', reason)
            return
    print(name, '→ 沒有停，走了', guard.turns, '輪')

def step(name, value, result, tokens=500):
    return name, {'value': value}, result, tokens

event, place = step('find_event', '星光', []), step('find_place', '星光', [])
replay('輪流查', [event, place, event, place])
replay('換名稱', [event, step('find_event', '星光市集', []), step('find_event', '星光夜市', ['e7'])])
wait, ready = step('export_status', 5, '處理中'), step('export_status', 5, '完成')
replay('等匯出', [wait, wait, ready])
replay('等匯出，最多重複 5 次', [wait, wait, ready], max_repeat=5)
replay('讀很長的文件', [step('read_page', n, f'第 {n} 頁', 1500) for n in range(1, 9)])` },
      output: "輪流查 → 停： 同樣的事做了 2 次\n換名稱 → 沒有停，走了 3 輪\n等匯出 → 停： 同樣的事做了 2 次\n等匯出，最多重複 5 次 → 沒有停，走了 3 輪\n讀很長的文件 → 停： 用了 6000 個 token\n",
    },
    {
      id: 'ag06-e-log', title: '一步寫一行紀錄',
      description: '每一步寫成一行 JSON，電話在寫進去以前就遮住。最後三行用紀錄找出失敗的步驟和最慢的步驟。',
      code: { Python: code`import json

class Log:
    """一步寫一行 JSON。時間由外面給，方便測試。"""
    def __init__(self, run_id, clock):
        self.run_id, self.clock, self.lines = run_id, clock, []

    def write(self, turn, kind, start, **details):
        step = {'run': self.run_id, 'turn': turn, 'kind': kind, 'ms': self.clock() - start, **details}
        self.lines.append(json.dumps(step, ensure_ascii=False))

HIDDEN = {'phone', 'token'}

def safe(args):
    return {k: '***' if k in HIDDEN else v for k, v in args.items()}

ticks = iter([0, 900, 900, 1020, 1020, 2100, 2100, 2160, 2160, 2900])      # 示意的時鐘，毫秒
log = Log('r-17', lambda: next(ticks))

def step(turn, kind, **details):
    log.write(turn, kind, log.clock(), **details)       # 真的程式會在這兩次看時鐘之間做事

step(1, 'model', tokens_in=420, stop='tool_use')
step(1, 'tool', id='call_1', name='find_member', args=safe({'phone': '0912-000-000'}), ok=True)
step(2, 'model', tokens_in=510, stop='tool_use')
step(2, 'tool', id='call_2', name='book_room', args=safe({'room': 'B2', 'hours': 30}), ok=False)
step(3, 'model', tokens_in=600, stop='end')

for line in log.lines:
    print(line)

steps = [json.loads(line) for line in log.lines]
slow = max(steps, key=lambda s: s['ms'])
print('失敗：', [(s['turn'], s['name'], s['args']) for s in steps if s.get('ok') is False])
print('最慢：第', slow['turn'], '輪的', slow['kind'], slow['ms'], '毫秒')
print('一共讀了', sum(s.get('tokens_in', 0) for s in steps), '個 token')` },
      output: "{\"run\": \"r-17\", \"turn\": 1, \"kind\": \"model\", \"ms\": 900, \"tokens_in\": 420, \"stop\": \"tool_use\"}\n{\"run\": \"r-17\", \"turn\": 1, \"kind\": \"tool\", \"ms\": 120, \"id\": \"call_1\", \"name\": \"find_member\", \"args\": {\"phone\": \"***\"}, \"ok\": true}\n{\"run\": \"r-17\", \"turn\": 2, \"kind\": \"model\", \"ms\": 1080, \"tokens_in\": 510, \"stop\": \"tool_use\"}\n{\"run\": \"r-17\", \"turn\": 2, \"kind\": \"tool\", \"ms\": 60, \"id\": \"call_2\", \"name\": \"book_room\", \"args\": {\"room\": \"B2\", \"hours\": 30}, \"ok\": false}\n{\"run\": \"r-17\", \"turn\": 3, \"kind\": \"model\", \"ms\": 740, \"tokens_in\": 600, \"stop\": \"end\"}\n失敗： [(2, 'book_room', {'room': 'B2', 'hours': 30})]\n最慢：第 2 輪的 model 1080 毫秒\n一共讀了 1530 個 token\n",
    },
  ],
  exercises: [
    {
      id: 'ag06-x-loop', title: '寫出迴圈',
      statement: '寫一個管理庫存的迴圈。工具有兩個：`get 名稱` 讀出數量，沒有的東西是 0；`add 名稱 數量` 加上數量，再給出新的數量。模型的回應已經寫好，每一輪讀一行。模型說做完時，要先檢查目標，沒有達成就繼續。',
      inputFormat: '第一行是最大回合數。第二行是目標，例如 `apple=5 pear=2`。之後每一行是模型的一次回應：`get`、`add` 或其他工具名稱加上參數，或是 `say` 加上一段文字。回應的行數一定夠用，可能比用到的多。',
      outputFormat: '每一輪一行，格式是 `turn 輪數: 內容`。工具印出 `請求 -> 結果`；說做完而且目標都達成，印 `done` 並結束；還沒達成，印 `not yet` 和還沒達成的名稱。到達上限還沒有結束，最後印 `stopped: max turns`。',
      constraints: ['沒有這個工具，或參數的個數不對，結果是 `error`，迴圈繼續', '目標的數量要剛好相等。名稱照第二行的順序印出', '只有模型說做完的時候才檢查目標'],
      samples: [
        { kind: 'normal', input: "6\napple=5 pear=2\nget apple\nadd apple 5\nsay all done\nadd pear 2\nsay all done\n", output: "turn 1: get apple -> 0\nturn 2: add apple 5 -> 5\nturn 3: not yet pear\nturn 4: add pear 2 -> 2\nturn 5: done\n", note: '第 3 輪說做完了，但是還缺 `pear`，所以繼續' },
      ],
      tests: [
        { kind: 'normal', input: "3\napple=1\nadd apple 1\nsell apple 1\nsay done\n", output: "turn 1: add apple 1 -> 1\nturn 2: sell apple 1 -> error\nturn 3: done\n", note: '沒有 `sell` 這個工具，錯誤也是結果。第 3 輪剛好完成' },
        { kind: 'edge', input: "2\napple=1\nget apple\nadd apple 1\nsay done\n", output: "turn 1: get apple -> 0\nturn 2: add apple 1 -> 1\nstopped: max turns\n", note: '東西已經夠了，但是模型還沒說完就到上限' },
        { kind: 'edge', input: "4\na=0 b=-1 c=0\nadd a 3\nsay ok\nadd a -3\nsay ok\nsay ok\n", output: "turn 1: add a 3 -> 3\nturn 2: not yet a b\nturn 3: add a -3 -> 0\nturn 4: not yet b\nstopped: max turns\n", note: '沒有動過的 `c` 是 0，已經達成；`a` 改錯以後又改回來；`b` 一直沒有達成' },
        { kind: 'error', input: "3\nx=2\nadd x\nget\nsay ok\n", output: "turn 1: add x -> error\nturn 2: get -> error\nturn 3: not yet x\nstopped: max turns\n", note: '參數的個數不對' },
      ],
      hints: ['`for` 迴圈可以接 `else`：沒有被 `break` 中斷時才會執行，正好用在到達上限。', '`stock.get(name, 0)` 會把沒有的東西當成 0。', '檢查目標要看 `stock`，不要看模型說了什麼。'],
      solution: { Python: code`import sys

limit = int(input())
goal = [(name, int(count)) for name, count in (part.split("=") for part in input().split())]
stock = {}

def use(tool, args):
    if tool == "get" and len(args) == 1:
        return str(stock.get(args[0], 0))
    if tool == "add" and len(args) == 2:
        stock[args[0]] = stock.get(args[0], 0) + int(args[1])
        return str(stock[args[0]])
    return "error"

for turn in range(1, limit + 1):
    reply = sys.stdin.readline().strip()
    tool, *args = reply.split(" ")
    if tool != "say":
        print(f"turn {turn}: {reply} -> {use(tool, args)}")
        continue
    missing = [name for name, count in goal if stock.get(name, 0) != count]
    if not missing:
        print(f"turn {turn}: done")
        break
    print(f"turn {turn}: not yet {' '.join(missing)}")
else:
    print("stopped: max turns")` },
      judge: 'none',
    },
    {
      id: 'ag06-x-history', title: '送出以前，檢查配對',
      statement: '訊息歷史被修剪過，也可能在中途斷掉。寫一個檢查：每個工具請求，都要在下一則一般訊息出現以前，剛好有一個結果。',
      inputFormat: '每一行是一則訊息。`user` 是使用者；`assistant` 是模型，後面可以有這一輪的請求編號，用空白分隔；`tool` 後面接一個編號，是那個請求的結果。',
      outputFormat: '照順序印出每個問題，都沒有就印 `ok`。多出來的結果印 `line 行數: unexpected 編號`。缺少結果，在下一則 `user` 或 `assistant` 的那一行印 `line 行數: missing 編號…`；到最後都沒有出現，印 `end: missing 編號…`。',
      constraints: ['同一輪的結果可以用任何順序回來', '同一個請求的第二個結果，算是多出來的', '缺少好幾個時，照請求的順序印在同一行'],
      samples: [
        { kind: 'normal', input: "user\nassistant call_1 call_2\ntool call_2\ntool call_1\nassistant\n", output: "ok\n", note: '第二個請求先回來，沒有關係' },
        { kind: 'error', input: "tool call_1\nassistant call_2\ntool call_2\nassistant\n", output: "line 1: unexpected call_1\n", note: '前面的請求被刪掉了，只剩下結果' },
      ],
      tests: [
        { kind: 'normal', input: "user\nassistant\nuser\nassistant a\ntool a\nassistant\n", output: "ok\n", note: '沒有請求的那一輪不需要結果' },
        { kind: 'error', input: "user\nassistant a b c\ntool b\nuser\nassistant\n", output: "line 4: missing a c\n", note: '使用者的話插在中間，還缺兩個結果' },
        { kind: 'error', input: "user\nassistant a\ntool a\ntool a\nassistant b\n", output: "line 4: unexpected a\nend: missing b\n", note: '同一個結果出現兩次；最後一個請求沒有結果' },
        { kind: 'edge', input: "assistant a\nassistant b\ntool a\ntool b\n", output: "line 2: missing a\nline 3: unexpected a\n", note: '`a` 的結果太晚回來，已經是多出來的' },
      ],
      hints: ['用一個清單記下還在等結果的編號。', '遇到 `user` 或 `assistant`，先檢查清單是不是空的，再處理這一行。', '檔案讀完以後，還要再檢查一次。'],
      solution: { Python: code`import sys

waiting, problems = [], []

def close(where):
    """下一則一般訊息出現以前，每個請求都要有結果。"""
    if waiting:
        problems.append(f"{where}: missing {' '.join(waiting)}")
        waiting.clear()

for number, line in enumerate(sys.stdin, 1):
    role, *ids = line.split()
    if role == "tool":
        if ids[0] in waiting:
            waiting.remove(ids[0])
        else:
            problems.append(f"line {number}: unexpected {ids[0]}")
        continue
    close(f"line {number}")
    if role == "assistant":
        waiting.extend(ids)
close("end")
print("\n".join(problems) or "ok")` },
      judge: 'none',
    },
    {
      id: 'ag06-x-log', title: '從紀錄找出哪裡不對',
      statement: 'Agent 跑完以後留下一份紀錄，一步一行。寫一個程式整理出四件事，讓人不用從頭讀。',
      inputFormat: '每一行是一個 JSON 物件。`kind` 是 `model` 時有 `turn` 和 `tokens`；是 `tool` 時有 `turn`、`name`、`args` 和 `ok`。至少有一步模型的紀錄。',
      outputFormat: '四行：`turns` 和最後是第幾輪；`tokens` 和模型用掉的總數；`first error` 和第一個失敗的工具，格式是 `turn 輪數 名稱`，沒有就印 `none`；`longest repeat` 和同一個請求最多連續出現幾次。',
      constraints: ['名稱和參數都相同，才算同一個請求。參數的順序不同也算相同', '連續是指工具的紀錄一個接一個，中間的模型紀錄不算', '沒有用過工具時，`longest repeat` 是 0'],
      samples: [
        { kind: 'normal', input: "{\"turn\": 1, \"kind\": \"model\", \"tokens\": 420}\n{\"turn\": 1, \"kind\": \"tool\", \"name\": \"find_post\", \"args\": {\"title\": \"cat\"}, \"ok\": true}\n{\"turn\": 2, \"kind\": \"model\", \"tokens\": 500}\n{\"turn\": 2, \"kind\": \"tool\", \"name\": \"publish\", \"args\": {\"post_id\": \"a2\"}, \"ok\": false}\n{\"turn\": 3, \"kind\": \"model\", \"tokens\": 560}\n{\"turn\": 3, \"kind\": \"tool\", \"name\": \"publish\", \"args\": {\"post_id\": \"a2\"}, \"ok\": false}\n{\"turn\": 4, \"kind\": \"model\", \"tokens\": 620}\n", output: "turns 4\ntokens 2100\nfirst error turn 2 publish\nlongest repeat 2\n", note: '第 2 輪開始失敗，而且同樣的請求又送了一次' },
      ],
      tests: [
        { kind: 'normal', input: "{\"turn\": 1, \"kind\": \"model\", \"tokens\": 300}\n{\"turn\": 1, \"kind\": \"tool\", \"name\": \"find\", \"args\": {\"a\": 1, \"b\": 2}, \"ok\": true}\n{\"turn\": 1, \"kind\": \"tool\", \"name\": \"find\", \"args\": {\"b\": 2, \"a\": 1}, \"ok\": true}\n{\"turn\": 1, \"kind\": \"tool\", \"name\": \"find\", \"args\": {\"a\": 1}, \"ok\": true}\n", output: "turns 1\ntokens 300\nfirst error none\nlongest repeat 2\n", note: '同一輪有三個工具；前兩個只是參數的順序不同' },
        { kind: 'edge', input: "{\"turn\": 1, \"kind\": \"model\", \"tokens\": 105}\n", output: "turns 1\ntokens 105\nfirst error none\nlongest repeat 0\n", note: '直接回答，沒有用工具' },
        { kind: 'edge', input: "{\"turn\": 1, \"kind\": \"model\", \"tokens\": 10}\n{\"turn\": 1, \"kind\": \"tool\", \"name\": \"a\", \"args\": {}, \"ok\": true}\n{\"turn\": 2, \"kind\": \"model\", \"tokens\": 10}\n{\"turn\": 2, \"kind\": \"tool\", \"name\": \"b\", \"args\": {}, \"ok\": true}\n{\"turn\": 3, \"kind\": \"model\", \"tokens\": 10}\n{\"turn\": 3, \"kind\": \"tool\", \"name\": \"a\", \"args\": {}, \"ok\": true}\n{\"turn\": 4, \"kind\": \"model\", \"tokens\": 10}\n{\"turn\": 4, \"kind\": \"tool\", \"name\": \"a\", \"args\": {}, \"ok\": true}\n{\"turn\": 5, \"kind\": \"model\", \"tokens\": 10}\n{\"turn\": 5, \"kind\": \"tool\", \"name\": \"a\", \"args\": {}, \"ok\": true}\n", output: "turns 5\ntokens 50\nfirst error none\nlongest repeat 3\n", note: '`a` 一共出現 4 次，連續的只有 3 次' },
        { kind: 'error', input: "{\"turn\": 1, \"kind\": \"model\", \"tokens\": 10}\n{\"turn\": 1, \"kind\": \"tool\", \"name\": \"a\", \"args\": {\"n\": 1}, \"ok\": false}\n{\"turn\": 2, \"kind\": \"model\", \"tokens\": 10}\n{\"turn\": 2, \"kind\": \"tool\", \"name\": \"b\", \"args\": {\"n\": 1}, \"ok\": false}\n", output: "turns 2\ntokens 20\nfirst error turn 1 a\nlongest repeat 1\n", note: '兩個都失敗，只印第一個' },
      ],
      hints: ['Python 的字典比較不管順序：兩個內容相同的字典用 `==` 比較是 `True`。', '記住上一個工具請求。和它相同就加 1，不同就從 1 重新數。', '`next(清單, None)` 可以拿出第一個，沒有時得到 `None`。'],
      solution: { Python: code`import json
import sys

steps = [json.loads(line) for line in sys.stdin]
tools = [s for s in steps if s["kind"] == "tool"]
failed = next((s for s in tools if not s["ok"]), None)
longest = count = 0
before = None
for s in tools:
    now = (s["name"], s["args"])
    count = count + 1 if now == before else 1
    longest, before = max(longest, count), now

print("turns", max(s["turn"] for s in steps))
print("tokens", sum(s["tokens"] for s in steps if s["kind"] == "model"))
print("first error", f"turn {failed['turn']} {failed['name']}" if failed else "none")
print("longest repeat", longest)` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ag06-q-status', prompt: '迴圈只回傳模型最後一段文字。最大的問題是什麼？',
      options: ['文字可能太長', '沒辦法翻譯成其他語言', '分不出這是完成的回答，還是到達上限前的最後一句話', '模型會忘記這段文字'],
      answer: 2, explanation: '呼叫它的程式需要知道為什麼結束，才能決定要交給使用者、再試一次，還是轉給人。',
    },
    {
      id: 'ag06-q-cut', prompt: '回應要求使用 `publish`，停止的原因卻是長度上限，參數只寫了一部分。該怎麼做？',
      options: ['不執行，提高長度上限，再要一次', '用寫出來的部分執行', '自己猜剩下的參數', '當成已經完成'],
      answer: 0, explanation: '寫到一半的請求不是模型真正想做的事。猜參數或直接執行，都可能改到別的資料。',
    },
    {
      id: 'ag06-q-trim', prompt: '為了省 token，程式刪掉最舊的兩則訊息。之後服務開始拒絕請求，最可能的原因是什麼？',
      options: ['模型記得被刪掉的內容', '訊息變得太短', '工具的說明也一起被刪了', '刪掉了一個工具請求，卻留下它的結果'],
      answer: 3, explanation: '請求和結果要成對。刪的時候要兩個一起刪，或兩個都留。',
    },
    {
      id: 'ag06-q-sure', prompt: '模型說「文章已經放上首頁」。哪一種完成判斷最可靠？',
      options: ['再問模型一次「你確定嗎」', '查首頁的資料，看有沒有這篇文章', '看這段文字有沒有「已經」', '等 10 秒再結束'],
      answer: 1, explanation: '資料不會因為模型怎麼說而改變。再問一次，得到的還是模型的說法。',
    },
    {
      id: 'ag06-q-back', prompt: '完成判斷沒有通過，程式要把工作退回給模型。哪一句最有幫助？',
      options: ['「請再檢查一次。」', '「你做錯了。」', '「首頁還沒有 a1 這篇文章。」', '「請更仔細一點。」'],
      answer: 2, explanation: '它說出缺少的是哪一件事。其他三句沒有新的資訊，模型很可能再說一次做完了。',
    },
    {
      id: 'ag06-q-budget', prompt: '一個 Agent 只走了 4 輪，卻花掉一整天的預算，因為每一輪都讀進很長的文件。哪一種停止條件最直接擋得住？',
      options: ['token 或費用的上限', '最大回合數設成 10', '重複偵測', '完成判斷'],
      answer: 0, explanation: '輪數很少，每一輪讀的東西也不同，所以回合數和重複偵測都不會觸發。要直接限制花費。',
    },
    {
      id: 'ag06-q-limit', prompt: '迴圈到達次數上限。關於外面的資料，哪一個說法是對的？',
      options: ['所有的修改都會自動取消', '什麼都沒有改變', '最後一輪一定只改了一半', '之前的工具可能已經改了資料，要查過才知道'],
      answer: 3, explanation: '上限只是讓程式停下來，不會把做過的事復原。告訴使用者之前，要先查哪些已經完成。',
    },
    {
      id: 'ag06-q-log', prompt: 'Agent 昨天訂錯會議室，今天重跑一次卻是對的。下一步最有用的是什麼？',
      options: ['當作沒發生過', '看昨天那一次的紀錄：每一步的輸入、輸出和停止的原因', '把上限調高，再跑 10 次', '換一個更大的模型'],
      answer: 1, explanation: '每次走的路可能不同，重跑看不到昨天的錯。紀錄能指出是哪一步、參數從哪裡來。',
    },
  ],
  agents: {
    runs: [LOOP],
    exercises: [
      {
        id: 'ag06-p-loop', kind: 'table', title: '練習一：讀懂迴圈',
        statement: '用「迴圈裡發生的每一件事」。沒有特別說明時，用預設設定：最多 6 次、不檢查重複、直接相信。',
        blanks: [
          { id: 'messages', label: '「公開並放上首頁」：結束時有幾則訊息', query: { of: 'loop-messages', explorer: 'ag06-loop', case: 'both' }, answer: 8 },
          { id: 'reads', label: '同一題，第 4 輪讀了幾個 token', query: { of: 'loop-reads', explorer: 'ag06-loop', case: 'both', round: 4 }, answer: 570 },
          { id: 'did', label: '同一題，最多 3 次：結果', query: { of: 'loop-done', explorer: 'ag06-loop', case: 'both', settings: { most: 3 } }, answer: '有做到', options: DID },
          { id: 'end', label: '同一題，最多 3 次：結束的原因', query: { of: 'loop-end', explorer: 'ag06-loop', case: 'both', settings: { most: 3 } }, answer: '到達次數上限', options: ENDS },
          { id: 'half', label: '「漏了一件事」，先查資料表：問模型幾次', query: { of: 'loop-models', explorer: 'ag06-loop', case: 'half', settings: { check: true } }, answer: 5 },
          { id: 'cover', label: '「缺少封面」，和上一次比：問模型幾次', query: { of: 'loop-models', explorer: 'ag06-loop', case: 'cover', settings: { same: 'last' } }, answer: 3 },
        ],
        hints: ['一個請求和一個結果，是兩則訊息。', '結果和結束的原因是兩件事。有沒有做到，看資料表最後的改變。', '「缺少封面」的第 1 輪是查文章，從第 2 輪開始才是公開。'],
        explanation: '3 個請求、3 個結果，加上使用者的話和最後的回答，一共 8 則。上限 3 次時，第 3 輪剛好把文章放上首頁，所以事情有做到，只是模型來不及說。「缺少封面」在第 2 輪和第 3 輪都公開失敗，行動和結果相同，程式就停了。',
        mistakes: [
          { answer: { messages: '8', reads: '570', did: '沒有做到', end: '到達次數上限', half: '5', cover: '3' }, why: '到達上限不代表事情沒有做。要看資料表。' },
          { answer: { messages: '7', reads: '570', did: '有做到', end: '到達次數上限', half: '5', cover: '3' }, why: '最後的回答也是一則訊息。' },
          { answer: { messages: '8', reads: '570', did: '有做到', end: '到達次數上限', half: '4', cover: '3' }, why: '說做完被退回的那一次，也問了模型。' },
        ],
      },
      {
        id: 'ag06-p-next', kind: 'classify', title: '練習二：迴圈的下一步',
        statement: '迴圈剛收到下面的回應，或剛到下面的狀態。接著該做什麼？', categories: NEXT,
        items: [
          { id: 'tool', text: '要求使用 `find_post`，參數完整', answer: 0, why: '一般的工具請求：執行，把結果附加上去。' },
          { id: 'cut', text: '要求使用 `publish`，但是停止的原因是長度上限', answer: 2, why: '請求可能只寫了一半。提高上限，再要一次。' },
          { id: 'say', text: '沒有要求工具，文字是「已經全部處理完成」', answer: 1, why: '模型想結束。先查資料，有做到才結束。' },
          { id: 'no', text: '模型拒絕處理這個要求', answer: 3, why: '用同樣的內容再試，通常還是拒絕。' },
          { id: 'two', text: '同一個回應要求兩個查詢，參數都完整', answer: 0, why: '兩個都執行，兩個結果都要附加。' },
          { id: 'ten', text: '剛執行完第 10 輪的工具，上限是 10，工作還沒完成', answer: 3, why: '不能再問模型了。說明做到哪裡、為什麼停。' },
        ],
        hints: ['先看停止的原因，再看內容。', '「想結束」和「可以結束」是兩件事。'],
        explanation: '完整的工具請求就執行。想結束的，先檢查。被截斷的不能執行。拒絕和到達上限，都要停下來並說明原因。',
        mistakes: [
          { answer: { tool: '0', cut: '0', say: '1', no: '3', two: '0', ten: '3' }, why: '被截斷的請求看起來也像工具請求，但是參數可能不完整。' },
          { answer: { tool: '0', cut: '2', say: '3', no: '3', two: '0', ten: '3' }, why: '說完成了還要檢查。缺了什麼，可以退回去補做。' },
        ],
      },
      {
        id: 'ag06-p-design', kind: 'design', title: '練習三：替部落格選一組設定',
        statement: '同樣的四種情況，選出一組設定。可以先在探索器裡試。',
        task: { of: 'loop', data: { ...DATA, settings: { ...START, most: 3 }, limits: [3, 6, 12] }, done: ['both', 'half'], tokens: 10000 }, answer: { most: '6', same: 'last', check: 'yes' },
        hints: ['「漏了一件事」要先被退回，再補做。它一共要幾輪？', '「一直說做完了」只有上限擋得住，所以上限不能太大。'],
        explanation: '要先查資料表，「漏了一件事」才會做完，而且需要 5 輪，所以上限不能是 3 次。上限 12 次時，一直說做完的那一種會用掉 9,110 個 token，太貴。重複偵測讓「缺少封面」在第 3 輪就停。',
        mistakes: [
          { answer: { most: '6', same: 'last', check: 'no' }, why: '直接相信模型，就不會發現首頁沒有更新。' },
          { answer: { most: '3', same: 'last', check: 'yes' }, why: '發現漏了一件事，但是沒有剩下的輪數可以補做。' },
          { answer: { most: '12', same: 'last', check: 'yes' }, why: '多出來的輪數都給了一直說做完的那一種。' },
        ],
      },
    ],
  },
};
