import { Form } from '@base-ui/react/form';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '../dialog/dialog.tsx';
import { Field, FieldError, FieldLabel } from '../field/field.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from './select.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const items = [
  { value: null, label: 'No carrier' },
  { value: 'postnord', label: 'PostNord' },
  { value: 'dhl', label: 'DHL' },
  { value: 'bring', label: 'Bring' },
];

const trigger = page.getByRole('combobox', { name: 'Carrier' });
// DHL carries a second line, which is read after its name.
const option = (name: string) => page.getByRole('option', { name: name === 'DHL' ? 'DHL Next day' : name, exact: true });
const listbox = page.getByRole('listbox');
const value = () => document.querySelector('[data-slot=select-value]')!.textContent;

interface Props {
  multiple?: boolean;
  limit?: number;
  defaultValue?: string | string[];
  onValueChange?: (value: unknown) => void;
  readOnly?: boolean;
  disabled?: boolean;
}

function Example({ limit, ...props }: Props) {
  return (
    <Select items={items} {...(props as object)}>
      <SelectTrigger aria-label="Carrier">
        <SelectValue placeholder="Pick a carrier" limit={limit} />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Home delivery</SelectLabel>
          {items.slice(1).map((item) => (
            <SelectItem key={item.label} value={item.value} description={item.value === 'dhl' ? 'Next day' : undefined}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
        <SelectItem value={null}>No carrier</SelectItem>
      </SelectContent>
    </Select>
  );
}

describe('Select', () => {
  it('passes axe while open, in both modes', async () => {
    await render(<Example defaultValue="dhl" />);
    await trigger.click();
    await expect.element(listbox).toBeVisible();
    expect(await findViolations()).toEqual([]);
    document.documentElement.className = 'dark';
    expect(await findViolations()).toEqual([]);
  });

  it('reads the second line after the name of a row, and types to the name', async () => {
    await render(<Example />);
    await trigger.click();
    await expect.element(page.getByRole('option', { name: 'DHL Next day' })).toBeVisible();
    await userEvent.keyboard('d');
    await expect.element(option('DHL')).toHaveFocus();
  });

  it('keeps the highlight as tall as its row in a list that scrolls', async () => {
    await render(
      <Select defaultValue="row 1">
        <SelectTrigger aria-label="Carrier">
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {Array.from({ length: 50 }, (_, index) => (
            <SelectItem key={index} value={`row ${index}`}>
              {`row ${index}`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Enter}{ArrowDown}');
    await expect.element(page.getByRole('option', { name: 'row 2', exact: true })).toHaveFocus();
    await expect
      .poll(() => {
        const glider = document.querySelector<HTMLElement>('[data-slot=glider]')!;
        const row = document.querySelector<HTMLElement>('[data-slot=select-item][data-highlighted]')!;
        return Math.abs(glider.offsetHeight - row.offsetHeight);
      })
      .toBeLessThanOrEqual(1);
  });

  it('opens from the keyboard on the chosen row, picks and returns focus', async () => {
    const onValueChange = vi.fn();
    await render(<Example defaultValue="dhl" onValueChange={onValueChange} />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect.element(option('DHL')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(option('Bring')).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect.element(option('PostNord')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.element(option('No carrier')).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    await userEvent.keyboard('{Enter}');
    await expect.element(listbox).not.toBeInTheDocument();
    await expect.element(trigger).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith('bring', expect.anything());
    await expect.poll(value).toContain('Bring');
  });

  it('keeps the value on Escape, and picks by typing while closed', async () => {
    await render(<Example defaultValue="dhl" />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(option('DHL')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{Escape}');
    await expect.element(listbox).not.toBeInTheDocument();
    await expect.element(trigger).toHaveFocus();
    await expect.element(trigger).toMatchTextContent('DHL');
    await userEvent.keyboard('p');
    await expect.element(trigger).toMatchTextContent('PostNord');
  });

  it('shows the placeholder again after the empty row is picked', async () => {
    await render(<Example defaultValue="dhl" />);
    await trigger.click();
    await option('No carrier').click();
    await expect.element(listbox).not.toBeInTheDocument();
    await expect.element(trigger).toMatchTextContent('No carrier');
  });

  it('stays open with several values and turns a long choice into a count', async () => {
    await render(<Example multiple limit={2} defaultValue={['dhl']} />);
    await trigger.click();
    await expect.element(listbox).toHaveAttribute('aria-multiselectable', 'true');
    await option('Bring').click();
    await expect.element(listbox).toBeVisible();
    await expect.poll(value).toContain('DHL, Bring');
    await option('PostNord').click();
    await expect.poll(value).toContain('3 selected');
    await expect.element(option('PostNord')).toHaveAttribute('aria-selected', 'true');
  });

  it('counts the chosen values in the plural form that fits', async () => {
    const labels = { select: { selected: { one: '{count} fraktbolag', other: '{count} bolag' } } };
    const view = (value: string[]) => (
      <LocaleProvider locale="sv-SE" labels={labels}>
        <Example key={value.length} multiple limit={0} defaultValue={value} />
      </LocaleProvider>
    );
    const screen = await render(view(['dhl']));
    await expect.poll(value).toContain('1 fraktbolag');
    await screen.rerender(view(['dhl', 'bring']));
    await expect.poll(value).toContain('2 bolag');
  });

  it('can be opened and read when read-only, but not changed', async () => {
    const onValueChange = vi.fn();
    await render(<Example readOnly defaultValue="dhl" onValueChange={onValueChange} />);
    await expect.element(trigger).toHaveAttribute('aria-readonly', 'true');
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect.element(option('DHL')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onValueChange).not.toHaveBeenCalled();
    await expect.element(trigger).toMatchTextContent('DHL');
  });

  it('does not open when disabled', async () => {
    await render(<Example disabled />);
    await expect.element(trigger).toBeDisabled();
    await trigger.click({ force: true });
    await expect.element(listbox).not.toBeInTheDocument();
  });

  it('sends its value with a form and reports a missing one', async () => {
    let sent: FormDataEntryValue | null = null;
    await render(
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          sent = new FormData(event.currentTarget).get('carrier');
        }}
      >
        <Field name="carrier">
          <FieldLabel nativeLabel={false}>
            Carrier
          </FieldLabel>
          <Select items={items} required>
            <SelectTrigger>
              <SelectValue placeholder="Pick a carrier" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="dhl">DHL</SelectItem>
            </SelectContent>
          </Select>
          <FieldError match="valueMissing">Pick a carrier first.</FieldError>
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    await page.getByRole('button', { name: 'Save' }).click();
    await expect.element(page.getByText('Pick a carrier first.')).toBeVisible();
    await expect.element(trigger).toHaveAttribute('aria-invalid', 'true');
    await trigger.click();
    await page.getByRole('option', { name: 'DHL' }).click();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect.poll(() => sent).toBe('dhl');
  });

  it('works inside a dialog: Escape closes the list first', async () => {
    await render(
      <Dialog>
        <DialogTrigger>Edit order</DialogTrigger>
        <DialogContent>
          <DialogTitle>Edit order</DialogTitle>
          <Example />
        </DialogContent>
      </Dialog>,
    );
    await page.getByRole('button', { name: 'Edit order' }).click();
    await trigger.click();
    await option('DHL').click();
    await expect.element(trigger).toMatchTextContent('DHL');
    await trigger.click();
    await expect.element(listbox).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(listbox).not.toBeInTheDocument();
    await expect.element(page.getByRole('dialog')).toBeVisible();
  });

  it('covers the whole field with a list that lies over it, at every size and in both directions', async () => {
    for (const dir of ['ltr', 'rtl']) {
      document.documentElement.dir = dir;
      for (const size of ['sm', 'default', 'lg'] as const) {
        const screen = await render(
          <Select items={items} defaultValue="dhl">
            <SelectTrigger size={size} aria-label="Carrier" className="mt-40 ms-20 w-60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="dhl">DHL</SelectItem>
            </SelectContent>
          </Select>,
        );
        await trigger.click();
        await expect.element(listbox).toBeVisible();
        await expect
          .poll(() => {
            const field = trigger.element().getBoundingClientRect();
            const popup = document.querySelector('[data-slot=select-content]')!.getBoundingClientRect();
            return [popup.left <= field.left + 0.5, popup.right >= field.right - 0.5];
          })
          .toEqual([true, true]);
        await screen.unmount();
      }
    }
    document.documentElement.dir = 'ltr';
  });

  it('takes a picked row back into the field on the way out', async () => {
    await render(
      <Select items={items} defaultValue="postnord">
        <SelectTrigger aria-label="Carrier" className="mt-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.slice(1).map((item) => (
            <SelectItem key={item.label} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>,
    );
    await trigger.click();
    await expect.element(option('Bring')).toBeVisible();
    const popup = document.querySelector<HTMLElement>('[data-slot=select-content]')!;
    await expect.poll(() => popup.getAnimations().length).toBe(0);
    const field = trigger.element().getBoundingClientRect();
    const row = option('Bring').element().getBoundingClientRect();
    const expected = field.top + field.height / 2 - (row.top + row.height / 2);
    let shift = '';
    const observer = new MutationObserver(() => {
      if (popup.hasAttribute('data-ending-style')) shift = popup.style.getPropertyValue('--pick-shift');
    });
    observer.observe(popup, { attributes: true });
    await option('Bring').click();
    await expect.element(listbox).not.toBeInTheDocument();
    observer.disconnect();
    expect(expected).toBeLessThan(-20);
    expect(Number.parseFloat(shift)).toBeCloseTo(expected, 0);
  });

});
