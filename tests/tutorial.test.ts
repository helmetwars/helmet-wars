import { describe, expect, it } from 'vitest';
import { LESSON, Tutorial } from '../client/src/game/core/tutorial';

describe('the tutorial', () => {
  it('moves on only when you do what the step asks', () => {
    const lesson = new Tutorial();
    expect(lesson.note('jump')).toBe(false);
    expect(lesson.note('look', 2)).toBe(false);
    expect(lesson.state()).toMatchObject({ step: 1, title: 'Look around' });
    expect(lesson.note('look', 1)).toBe(true);
    expect(lesson.state()).toMatchObject({ step: 2, share: 0 });
  });

  it('adds up small amounts and finishes after the last step', () => {
    const lesson = new Tutorial();
    for (const step of LESSON) {
      let done = false;
      for (let i = 0; i < 100 && !done; i++) done = lesson.note(step.deed, step.need / 60);
      expect(done, step.title).toBe(true);
    }
    expect(lesson.finished).toBe(true);
    expect(lesson.note('pad')).toBe(false);
    expect(lesson.state()).toMatchObject({ step: LESSON.length + 1, title: 'Lesson complete', share: 1 });
  });

  it('can skip a step', () => {
    const lesson = new Tutorial();
    lesson.skip();
    expect(lesson.state().step).toBe(2);
  });
});
