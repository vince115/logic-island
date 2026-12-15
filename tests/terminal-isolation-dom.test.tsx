// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TerminalExerciseBox } from '@/components/curriculum/terminal-lesson';
import { backupExercise, reportExercise, webMachine } from './support/terminal-fixture';

/*
 * CLD-5: a fault in the simulated shell stays in the console it happened in. The command says so, the machine stays as it
 * was, and the other consoles and the rest of the page go on. The fault is made here: no command is known to have one.
 */
const faulty = vi.hoisted(() => ({ commands: [] as string[] }));
vi.mock('@/lib/terminal/shell', async original => {
  const real = await original<typeof import('@/lib/terminal/shell')>();
  return { ...real, run: (...args: Parameters<typeof real.run>) => { if (faulty.commands.includes(args[1])) throw new Error('made for this test'); return real.run(...args); } };
});
let logged: ReturnType<typeof vi.spyOn>;
beforeEach(() => { faulty.commands = []; logged = vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { cleanup(); logged.mockRestore(); });

const box = (id: string) => within(document.querySelector<HTMLElement>(`[data-terminal-exercise="${id}"]`)!);
const type = (id: string, command: string) => {
  fireEvent.change(box(id).getByRole('textbox'), { target: { value: command } });
  fireEvent.click(box(id).getByRole('button', { name: '執行' }));
};
const press = (id: string, name: string) => fireEvent.click(box(id).getByRole('button', { name }));
const A = backupExercise.id, B = reportExercise.id;
const show = () => render(<>{[backupExercise, reportExercise].map(e => <TerminalExerciseBox key={e.id} exercise={e} machines={[webMachine]}/>)}</>);

describe('a fault in the simulated shell', () => {
  it('is said in its own console, changes nothing there, and the next command works', () => {
    faulty.commands = ['mkdir broken']; show();
    type(A, 'cd reports'); type(A, 'mkdir broken');
    const log = box(A).getByRole('log');
    expect(log.textContent).toContain('learner@web-01:~/reports$ mkdir broken');
    expect(log.textContent).toContain('這個指令在模擬環境出錯，沒有執行。');
    type(A, 'ls'); expect(log.textContent).toContain('today.txt'); expect(log.textContent!.split('ls').pop()).not.toContain('broken');
  });
  it('is not counted by the check: the solution typed after it passes', () => {
    faulty.commands = ['mkdir broken']; show();
    type(A, 'mkdir broken'); for (const c of backupExercise.solution) type(A, c);
    press(A, '檢查'); expect(box(A).getByText('全部通過。')).toBeTruthy();
  });
  it('leaves the other consoles alone', () => {
    faulty.commands = ['mkdir broken']; show();
    type(A, 'mkdir broken'); type(B, 'pwd');
    expect(box(B).getByRole('log').textContent).toContain('/home/learner'); expect(box(B).getByRole('log').textContent).not.toContain('出錯');
  });
  it('during the check says that there is no result, and Reset starts again', () => {
    show(); type(A, 'ls'); faulty.commands = ['ls'];
    press(A, '檢查');
    expect(box(A).getByText(/檢查時模擬環境出錯，沒有結果/)).toBeTruthy(); expect(box(A).queryByText('全部通過。')).toBeNull();
    faulty.commands = []; press(A, '重設'); expect(box(A).queryByText(/沒有結果/)).toBeNull();
    for (const c of backupExercise.solution) type(A, c);
    press(A, '檢查'); expect(box(A).getByText('全部通過。')).toBeTruthy();
  });
  it('is written to the console of the browser, so that tests and reports see it', () => {
    faulty.commands = ['mkdir broken']; show(); type(A, 'mkdir broken');
    expect(logged).toHaveBeenCalledTimes(1);
  });
});
