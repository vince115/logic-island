// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useLayoutEffect, useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Stepper } from '@/components/curriculum/visualizations';

/*
 * 2026-11-22: a step change can disable the focused button (下一步 on the last step, 上一步 and 重來 on the first). A
 * browser then drops focus to the page and the arrow keys and Home stop working, which the network preview's keyboard
 * E2E caught under load. The stepper keeps focus in its group, on the button that still works.
 *
 * 2026-12-14: a key pressed right after hydration lost focus the same way (7 of 80 fresh WebKit pages): the buttons
 * answer from the commit on, the first effect runs a moment later, and it used up the note 「focus was in the group」
 * before the step had changed.
 *
 * 2026-12-23: Safari gives a button no focus when it is pressed with the mouse or a finger, so after 下一步 the arrow keys
 * did nothing, though the group's name says they step too. jsdom's click() gives none either, which is why these tests see it.
 */
afterEach(cleanup);
function Harness() {
  const [at, set] = useState(0);
  return <Stepper at={at} count={4} set={set}/>;
}
const button = (name: RegExp) => screen.getByRole('button', { name });

describe('Stepper keeps keyboard focus in its group', () => {
  it('moves focus to 上一步 when End disables 下一步, and back to 下一步 when Home disables 上一步', () => {
    render(<Harness/>);
    button(/下一步/).focus();
    fireEvent.keyDown(button(/下一步/), { key: 'End' });
    expect(screen.getByText('步驟 4／4')).toBeTruthy();
    expect(button(/下一步/).getAttribute('disabled')).not.toBeNull();
    expect(document.activeElement).toBe(button(/上一步/));
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(screen.getByText('步驟 1／4')).toBeTruthy();
    expect(document.activeElement).toBe(button(/下一步/));
  });
  it('keeps focus after a click that reaches the last step, and leaves focus alone when it was elsewhere', () => {
    render(<><input aria-label="other"/><Harness/></>);
    button(/下一步/).focus();
    fireEvent.click(button(/下一步/));
    fireEvent.click(button(/下一步/));
    fireEvent.click(button(/下一步/));
    expect(screen.getByText('步驟 4／4')).toBeTruthy();
    expect(document.activeElement).toBe(button(/上一步/));
    const other = screen.getByRole('textbox', { name: 'other' });
    other.focus();
    fireEvent.click(button(/重來/));
    expect(document.activeElement).toBe(other);
  });
  it('a key that comes between the commit and the first effect moves focus too', () => {
    // A parent's layout effect runs exactly there: the buttons are in the page and answer, no effect has run yet.
    function Early() {
      useLayoutEffect(() => { button(/下一步/).focus(); button(/下一步/).dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true })); }, []);
      return <Harness/>;
    }
    render(<Early/>);
    expect(screen.getByText('步驟 4／4')).toBeTruthy();
    expect(button(/下一步/).getAttribute('disabled')).not.toBeNull();
    expect(document.activeElement).toBe(button(/上一步/));
  });
});

describe('the arrow keys work after a press, in a browser that gives the pressed button no focus (Safari)', () => {
  /** A press with a pointer: `detail` counts the clicks. A click from a script or the keyboard has 0. */
  const press = (name: RegExp) => fireEvent.click(button(name), { detail: 1 });
  it('下一步, then the arrow keys, End and Home', () => {
    render(<><input aria-label="other"/><Harness/></>);
    screen.getByRole('textbox', { name: 'other' }).focus();
    press(/下一步/);
    expect(document.activeElement).toBe(button(/下一步/));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(screen.getByText('步驟 3／4')).toBeTruthy();
    // The press that reaches the last step disables its own button.
    press(/下一步/);
    expect(document.activeElement).toBe(button(/上一步/));
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(screen.getByText('步驟 1／4')).toBeTruthy();
  });
});
