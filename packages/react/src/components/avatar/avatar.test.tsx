import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
  avatarTone,
  getInitials,
} from './avatar.tsx';
import AvatarJoining from './examples/joining.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const picture = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>')}`;
const faces = (root: Element) => root.querySelectorAll('[data-slot=avatar]:not([data-ghost])');

describe('Avatar', () => {
  it('writes initials from whole letters of the first and last word', () => {
    expect(getInitials('Maja Lindqvist')).toBe('ML');
    expect(getInitials('  maja  van der  berg ')).toBe('MB');
    expect(getInitials('Åsa')).toBe('Å');
    expect(getInitials('E\u0301lise Ek')).toBe('E\u0301E');
    expect(getInitials('Noor (admin)')).toBe('N');
    expect(getInitials('')).toBe('');
  });

  it('gives a name the same tone every time', () => {
    expect(avatarTone('Maja Lindqvist')).toBe(avatarTone(' maja lindqvist '));
    const tones = new Set(['Maja', 'Aksel', 'Noor', 'Jonas', 'Elin', 'Omar', 'Sara', 'Leif'].map(avatarTone));
    expect(tones.size).toBeGreaterThan(2);
  });

  it('names itself with the initials showing', async () => {
    await render(<Avatar name="Maja Lindqvist" />);
    await expect.element(page.getByRole('img', { name: 'Maja Lindqvist' })).toHaveTextContent('ML');
  });

  it('shows the picture once it loads, with the name as its text', async () => {
    const { container } = await render(
      <Avatar name="Maja Lindqvist">
        <AvatarImage src={picture} />
      </Avatar>,
    );
    await expect.poll(() => container.querySelector('img')?.alt).toBe('Maja Lindqvist');
    expect(container.querySelector('[data-slot=avatar-fallback]')).toBeNull();
  });

  it('keeps your own fallback', async () => {
    const { container } = await render(
      <Avatar>
        <AvatarFallback>NC</AvatarFallback>
      </Avatar>,
    );
    expect(container.querySelectorAll('[data-slot=avatar-fallback]')).toHaveLength(1);
    expect(container.textContent).toBe('NC');
  });

  it('speaks a status and cuts a gap for it', async () => {
    const { container } = await render(
      <Avatar name="Aksel Berg">
        <AvatarBadge status="busy" />
      </Avatar>,
    );
    await expect.element(page.getByRole('img', { name: 'Busy' })).toBeInTheDocument();
    const face = container.querySelector('[data-slot=avatar-fallback]') as HTMLElement;
    expect(getComputedStyle(face).maskImage).toContain('radial-gradient');
  });

  it('takes the plural form for one hidden person and for several', async () => {
    await render(
      <LocaleProvider locale="sv-SE" labels={{ avatar: { more: { one: '{count} person till', other: '{count} personer till' } } }}>
        <AvatarGroupCount count={1} />
        <AvatarGroupCount count={3} />
      </LocaleProvider>,
    );
    await expect.element(page.getByRole('img', { name: '1 person till' })).toBeInTheDocument();
    await expect.element(page.getByRole('img', { name: '3 personer till' })).toBeInTheDocument();
  });

  it('translates the built-in words', async () => {
    await render(
      <LocaleProvider locale="sv-SE" labels={{ avatar: { online: 'Inloggad' } }}>
        <Avatar name="Jonas Ek">
          <AvatarBadge status="online" />
        </Avatar>
      </LocaleProvider>,
    );
    await expect.element(page.getByRole('img', { name: 'Inloggad' })).toBeInTheDocument();
  });

  it('cuts each face in a group for the one before it', async () => {
    const { container } = await render(
      <AvatarGroup aria-label="Team">
        <Avatar name="Maja Lindqvist" />
        <Avatar name="Aksel Berg" />
        <AvatarGroupCount count={3} />
      </AvatarGroup>,
    );
    await expect.element(page.getByRole('group', { name: 'Team' })).toBeInTheDocument();
    await expect.element(page.getByRole('img', { name: '3 more' })).toHaveTextContent('+3');
    const masks = [...container.querySelectorAll('[data-slot=avatar-fallback]')].map(
      (face) => getComputedStyle(face).maskImage,
    );
    expect(masks[0]).not.toContain('radial-gradient');
    expect(masks[1]).toContain('radial-gradient');
    const [first, second] = [...faces(container)].map((face) => face.getBoundingClientRect());
    expect(second!.left).toBeLessThan(first!.right);
  });

  it('parts the group around the one you point at', async () => {
    const { container } = await render(
      <AvatarGroup aria-label="Team">
        <Avatar name="Maja Lindqvist" />
        <Avatar name="Aksel Berg" />
        <Avatar name="Noor Haddad" />
      </AvatarGroup>,
    );
    await page.getByRole('img', { name: 'Aksel Berg' }).hover();
    await settled();
    const [before, over, after] = [...faces(container)].map((face) => getComputedStyle(face).translate);
    expect(before).toMatch(/^-/);
    expect(over).toBe('0px -3px');
    expect(after).not.toBe('none');
    expect(after).not.toMatch(/^-/);
  });

  it('takes people in and lets them go', async () => {
    const team = (names: string[]) => (
      <AvatarGroup aria-label="Team">
        {names.map((name) => (
          <Avatar key={name} name={name} />
        ))}
      </AvatarGroup>
    );
    const { container, rerender } = await render(team(['Maja', 'Aksel']));
    await rerender(team(['Maja', 'Aksel', 'Noor']));
    await settled();
    expect(faces(container)).toHaveLength(3);
    await rerender(team(['Noor']));
    await expect.poll(() => container.querySelectorAll('[data-ghost]').length).toBe(0);
    expect(faces(container)).toHaveLength(1);
  });
});

describe('Avatar in use', () => {
  it('takes its size from the group', async () => {
    const { container } = await render(
      <AvatarGroup aria-label="Team" size="sm">
        <Avatar name="Maja Lindqvist" size="xl" />
      </AvatarGroup>,
    );
    expect((faces(container)[0] as HTMLElement).offsetWidth).toBe(32);
  });

  it('still pops a new status when you hold a ref to the badge', async () => {
    let held: HTMLSpanElement | null = null;
    const view = (status: 'online' | 'busy') => (
      <Avatar name="Jonas Ek">
        <AvatarBadge
          status={status}
          ref={(node) => {
            held = node;
          }}
        />
      </Avatar>
    );
    const { rerender } = await render(view('online'));
    await rerender(view('busy'));
    expect(held).not.toBeNull();
    expect(held!.getAnimations().some((animation) => (animation.effect as KeyframeEffect).getKeyframes().some((frame) => 'scale' in frame))).toBe(true);
  });

  it('keeps focus on the button when the example is full or down to one', async () => {
    await render(<AvatarJoining />);
    const add = page.getByRole('button', { name: 'Add person' });
    for (let step = 0; step < 3; step++) await add.click();
    await expect.element(add).toHaveFocus();
    const remove = page.getByRole('button', { name: 'Remove person' });
    for (let step = 0; step < 5; step++) await remove.click();
    await expect.element(remove).toHaveFocus();
  });
});
