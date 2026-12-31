import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import {
  SignaturePad,
  SignaturePadArea,
  SignaturePadClear,
  SignaturePadModes,
  SignaturePadToolbar,
  SignaturePadUndo,
  signatureToPng,
  signatureToSvg,
  type SignaturePadProps,
} from './signature-pad.tsx';

import InAForm from './examples/form.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const area = () => document.querySelector<HTMLElement>('[data-slot=signature-pad-area]')!;
const paths = () => document.querySelectorAll('[data-slot=signature-pad-drawing] > path[d^=M]').length;
const button = (name: string) => page.getByRole('button', { name, exact: true });

function Pad(props: SignaturePadProps) {
  return (
    <SignaturePad {...props}>
      <SignaturePadArea />
      <SignaturePadToolbar>
        <SignaturePadModes />
        <SignaturePadUndo />
        <SignaturePadClear />
      </SignaturePadToolbar>
    </SignaturePad>
  );
}

function stroke(type = 'mouse', id = 1, pressure = 0.5) {
  const box = area().getBoundingClientRect();
  const send = (name: string, x: number, y: number) =>
    area().dispatchEvent(
      new PointerEvent(name, { bubbles: true, pointerId: id, pointerType: type, pressure, button: 0, clientX: box.left + x, clientY: box.top + y }),
    );
  // A made-up pointer cannot be captured.
  area().setPointerCapture = () => undefined;
  send('pointerdown', 20, 60);
  for (let step = 1; step <= 8; step += 1) send('pointermove', 20 + step * 12, 60 + (step % 2) * 14);
  send('pointerup', 116, 60);
}

describe('SignaturePad', () => {
  it('keeps each stroke, undoes by button and key, and clears', async () => {
    const onValueChange = vi.fn();
    await render(<Pad onValueChange={onValueChange} />);
    await expect.element(button('Clear')).toHaveAttribute('aria-disabled', 'true');
    stroke();
    await expect.poll(paths).toBe(1);
    stroke('mouse', 2);
    await expect.poll(paths).toBe(2);
    expect(onValueChange.mock.lastCall?.[0]).toMatchObject({ kind: 'drawn' });
    expect(onValueChange.mock.lastCall?.[0].strokes).toHaveLength(2);
    await button('Undo stroke').click();
    await expect.poll(paths).toBe(1);
    await userEvent.keyboard('{Control>}z{/Control}');
    await expect.poll(paths).toBe(0);
    expect(onValueChange.mock.lastCall?.[0]).toBeNull();
    expect(document.activeElement).toBe(button('Undo stroke').element());
    stroke();
    await button('Clear').click();
    expect(onValueChange.mock.lastCall?.[0]).toBeNull();
    await expect.poll(() => document.querySelectorAll('[data-ghost] path[d^=M]').length).toBe(0);
  });

  it('writes a wider line for a harder pen, and ignores a palm after a pen', async () => {
    const onValueChange = vi.fn();
    await render(<Pad onValueChange={onValueChange} />);
    stroke('pen', 1, 1);
    const points = onValueChange.mock.lastCall?.[0].strokes[0];
    expect(points[0][2]).toBeGreaterThan(4);
    stroke('touch', 2);
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('takes a typed name, and keeps the drawing while you switch', async () => {
    const onValueChange = vi.fn();
    await render(<Pad onValueChange={onValueChange} />);
    stroke();
    await page.getByRole('radio', { name: 'Type' }).click();
    expect(onValueChange.mock.lastCall?.[0]).toBeNull();
    await page.getByRole('textbox', { name: 'Full name' }).fill('Noor Haddad');
    expect(onValueChange.mock.lastCall?.[0]).toMatchObject({ kind: 'typed', text: 'Noor Haddad' });
    await page.getByRole('radio', { name: 'Draw' }).click();
    await expect.poll(paths).toBe(1);
    await page.getByRole('radio', { name: 'Type' }).click();
    await expect.element(page.getByRole('textbox')).toHaveValue('Noor Haddad');
  });

  it('sends SVG with a form, insists when required and resets', async () => {
    await render(
      <form>
        <Pad name="signature" required />
        <button type="reset">Reset</button>
      </form>,
    );
    const form = document.querySelector('form')!;
    expect(form.checkValidity()).toBe(false);
    stroke();
    await expect.poll(() => String(new FormData(form).get('signature'))).toMatch(/^<svg .*<path fill="black"/);
    expect(form.checkValidity()).toBe(true);
    await button('Reset').click();
    await expect.poll(paths).toBe(0);
  });

  it('shows the Field error on an empty submit and sends the signature after', async () => {
    const screen = await render(<InAForm />);
    await screen.getByRole('button', { name: 'Approve return' }).click();
    await expect.element(page.getByText('Sign, or choose Type and write your name.')).toBeVisible();
    stroke();
    await button('Approve return').click();
    await expect.element(page.getByRole('status')).toMatchTextContent('Return approved');
  });

  it('cannot be changed when read only or disabled', async () => {
    const onValueChange = vi.fn();
    const screen = await render(<Pad readOnly onValueChange={onValueChange} />);
    stroke();
    await screen.rerender(<Pad disabled onValueChange={onValueChange} />);
    stroke();
    expect(onValueChange).not.toHaveBeenCalled();
    await expect.element(page.getByRole('radio', { name: 'Type' })).toBeDisabled();
  });

  it('makes pictures, with a typed name escaped', async () => {
    const typed = { kind: 'typed', text: 'A <b> & "c"', width: 200, height: 100 } as const;
    expect(signatureToSvg(typed)).toContain('A &lt;b&gt; &amp; &quot;c&quot;</text>');
    const png = await signatureToPng({ kind: 'drawn', width: 100, height: 50, strokes: [[[10, 10, 3]]] });
    expect(png.type).toBe('image/png');
    expect((await createImageBitmap(png)).width).toBe(200);
  });
});
