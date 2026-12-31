import { describe, expect, it } from 'vitest';
import { nearest, project, rubberBand, VelocityTracker } from './gesture.ts';

describe('gesture physics', () => {
  it('measures the speed of the last moments only', () => {
    const tracker = new VelocityTracker();
    for (let time = 0; time <= 300; time += 10) tracker.add(time < 200 ? 0 : (time - 200) * 2, time);
    expect(tracker.read(305)).toBeCloseTo(2000, -2);
  });

  it('forgets the speed when the finger rests before letting go', () => {
    const tracker = new VelocityTracker();
    tracker.add(0, 0);
    tracker.add(80, 20);
    expect(tracker.read(200)).toBe(0);
  });

  it('throws further the faster it goes, and picks the closest stop', () => {
    expect(project(100, 0)).toBe(100);
    expect(project(100, 1000)).toBeCloseTo(599, 0);
    expect(nearest(599, [0, 400, 800])).toBe(400);
    expect(nearest(601, [0, 400, 800])).toBe(800);
  });

  it('follows inside the limits and resists outside them', () => {
    expect(rubberBand(50, 0, 100, 300)).toBe(50);
    const little = rubberBand(120, 0, 100, 300) - 100;
    const lot = rubberBand(400, 0, 100, 300) - 100;
    expect(little).toBeGreaterThan(5);
    expect(little).toBeLessThan(20);
    expect(lot).toBeLessThan(150);
    expect(rubberBand(-20, 0, 100, 300)).toBeCloseTo(-little, 5);
  });
});
