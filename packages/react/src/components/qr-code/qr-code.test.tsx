import { encode } from 'uqr';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { readableByScanner } from './colors.ts';
import { drawQR } from './qr.ts';
import { QRCode, QRCodeDownload } from './qr-code.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const image = () => document.querySelector<HTMLElement>('[data-slot="qr-code-image"]')!;
const picture = () => image().querySelector<SVGSVGElement>('[data-slot="qr-code-picture"]')!;
const modules = () => picture().querySelector('path')!.getAttribute('d')!;

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.className = '';
});

describe('the drawing', () => {
  it('has one square for every dark module outside the corners', () => {
    const { data, size } = encode('nordlund', { ecc: 'M', border: 0 });
    const corner = (x: number, y: number) => (x < 7 && (y < 7 || y >= size - 7)) || (y < 7 && x >= size - 7);
    const dark = data.flatMap((row, y) => row.filter((on, x) => on && !corner(x, y))).length;
    expect(drawQR('nordlund', 'M', 'square', false).modules.match(/M/g)).toHaveLength(dark);
  });

  it('leaves a hole for a logo and raises the correction', () => {
    const plain = drawQR('https://nordlund.example', 'L', 'square', false);
    const logo = drawQR('https://nordlund.example', 'L', 'square', true);
    expect(logo.count).toBeGreaterThan(plain.count);
    expect(logo.hole % 2).toBe(1);
    const middle = Math.floor(logo.count / 2);
    expect(logo.modules).not.toContain(`M${middle} ${middle}h`);
    // The hole stays well inside what level H can lose.
    expect(logo.hole ** 2 / logo.count ** 2).toBeLessThan(0.1);
  });

  it('refuses more text than a code can hold', () => {
    expect(() => drawQR('x'.repeat(5000), 'M', 'square', false)).toThrow('Data too long');
  });
});

describe('colours', () => {
  it('wants dark on light with room between', () => {
    expect(readableByScanner('black', 'white')).toBe(true);
    expect(readableByScanner('oklch(0.38 0.09 155)', 'white')).toBe(true);
    expect(readableByScanner('white', 'black')).toBe(false);
    expect(readableByScanner('rgb(170 170 170)', 'white')).toBe(false);
    expect(readableByScanner('black', 'transparent')).toBe(false);
  });
});

describe('QRCode', () => {
  it('is one picture named after its value or its label', async () => {
    const screen = await render(<QRCode value="https://nordlund.example/t/1042" />);
    await expect.element(page.getByRole('img', { name: 'QR code for https://nordlund.example/t/1042' })).toBeVisible();
    await screen.rerender(<QRCode value="https://nordlund.example/t/1042" label="Track order 1042" />);
    await expect.element(page.getByRole('img', { name: 'Track order 1042' })).toBeVisible();
  });

  it('draws black on white when the colours cannot be scanned, and warns', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await render(<QRCode value="a" color="rgb(200 200 200)" />);
    await expect.poll(() => getComputedStyle(picture()).fill).toBe('rgb(0, 0, 0)');
    expect(image()).toHaveAttribute('data-unreadable');
    expect(warn).toHaveBeenCalled();
  });

  it('keeps a readable colour, and measures variables again when the theme changes', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await render(<QRCode value="a" color="var(--foreground)" background="var(--background)" />);
    expect(image()).not.toHaveAttribute('data-unreadable');
    document.documentElement.className = 'dark';
    await expect.poll(() => image().hasAttribute('data-unreadable')).toBe(true);
    document.documentElement.className = '';
    await expect.poll(() => image().hasAttribute('data-unreadable')).toBe(false);
  });

  it('cuts in a new value and cleans up after itself, also when interrupted', async () => {
    const screen = await render(<QRCode value="first" />);
    const first = modules();
    await screen.rerender(<QRCode value="second" />);
    expect(modules()).not.toBe(first);
    expect(image().querySelectorAll('[data-ghost]')).toHaveLength(1);
    await screen.rerender(<QRCode value="third" />);
    expect(image().querySelectorAll('[data-ghost]')).toHaveLength(1);
    await expect.poll(() => image().querySelectorAll('[data-ghost]').length).toBe(0);
    expect(picture().getAnimations()).toHaveLength(0);
  });

  it('does not animate while someone types', async () => {
    const tree = (value: string) => (
      <>
        <input aria-label="Link" />
        <QRCode value={value} />
      </>
    );
    const screen = await render(tree('a'));
    await page.getByRole('textbox').click();
    await screen.rerender(tree('ab'));
    expect(image().querySelectorAll('[data-ghost]')).toHaveLength(0);
    expect(picture().getAnimations()).toHaveLength(0);
  });

  it('says when there is nothing to show or too much', async () => {
    const screen = await render(
      <QRCode value="">
        <QRCodeDownload />
      </QRCode>,
    );
    await expect.element(page.getByText('Nothing to encode yet')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Download' })).toBeDisabled();
    await screen.rerender(<QRCode value={'x'.repeat(5000)} />);
    await expect.element(page.getByText('Too much text for one QR code. Shorten it.')).toBeVisible();
    expect(document.querySelector('[role="img"]')).toBeNull();
  });

  it('never grows past its space', async () => {
    await render(
      <div style={{ width: 120 }}>
        <QRCode value="a" size={400} />
      </div>,
    );
    expect(image().offsetWidth).toBeLessThanOrEqual(120);
    expect(image().offsetHeight).toBe(image().offsetWidth);
  });
});

describe('QRCodeDownload', () => {
  const catchFiles = () => {
    const files: { name: string; blob: Blob }[] = [];
    let blob: Blob;
    const create = URL.createObjectURL.bind(URL);
    vi.spyOn(URL, 'createObjectURL').mockImplementation((next) => {
      blob = next as Blob;
      return create(next);
    });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      files.push({ name: this.download, blob });
    });
    return files;
  };

  it('saves an SVG with the logo, by keyboard', async () => {
    const files = catchFiles();
    await render(
      <QRCode
        value="a"
        logo={
          <svg viewBox="0 0 24 24" data-mark="">
            <circle cx="12" cy="12" r="9" fill="currentColor" />
          </svg>
        }
      >
        <QRCodeDownload format="svg" filename="club" />
      </QRCode>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => files.length).toBe(1);
    expect(files[0]!.name).toBe('club.svg');
    const text = await files[0]!.blob.text();
    const file = new DOMParser().parseFromString(text, 'image/svg+xml');
    expect(file.querySelector('parsererror')).toBeNull();
    expect(file.querySelector('circle')).not.toBeNull();
    expect(text).toContain('rgb(255, 255, 255)');
    await expect.element(page.getByRole('button')).toHaveAttribute('data-status', 'done');
  });

  it('saves a PNG of the asked size', async () => {
    const files = catchFiles();
    await render(
      <QRCode value="a">
        <QRCodeDownload pixels={300} />
      </QRCode>,
    );
    await page.getByRole('button', { name: 'Download' }).click();
    await expect.poll(() => files.length).toBe(1);
    expect(files[0]!.name).toBe('qr-code.png');
    const bitmap = await createImageBitmap(files[0]!.blob);
    expect([bitmap.width, bitmap.height]).toEqual([300, 300]);
  });
});
