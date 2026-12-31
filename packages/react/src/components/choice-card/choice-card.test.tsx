import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { settled } from '../../../test/a11y.ts';
import { ChoiceCard, ChoiceCardDescription, ChoiceCardGroup, ChoiceCardTitle } from './choice-card.tsx';
import Grid from './examples/grid.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const card = (role: 'radio' | 'checkbox', name: string) => page.getByRole(role, { name, exact: true });

function Cards(props: { multiple?: false; onValueChange?: (value: string) => void }) {
  return (
    <form>
      <ChoiceCardGroup aria-label="Delivery" name="delivery" defaultValue="a" {...props}>
        {['a', 'b', 'c'].map((id) => (
          <ChoiceCard key={id} value={id}>
            <ChoiceCardTitle>Option {id}</ChoiceCardTitle>
            <ChoiceCardDescription>About {id}</ChoiceCardDescription>
          </ChoiceCard>
        ))}
      </ChoiceCardGroup>
    </form>
  );
}

const data = (name: string) => new FormData(document.querySelector('form') as HTMLFormElement).getAll(name);
const shift = (role: 'radio' | 'checkbox', name: string) =>
  getComputedStyle(card(role, name).element().parentElement as HTMLElement).translate;

describe('ChoiceCard', () => {
  it('is a radio named by its title, chosen from anywhere on the card', async () => {
    const onValueChange = vi.fn();
    await render(<Cards onValueChange={onValueChange} />);
    await expect.element(card('radio', 'Option b')).toHaveAccessibleDescription('About b');
    await page.getByText('About b').click();
    await expect.element(card('radio', 'Option b')).toBeChecked();
    expect(onValueChange).toHaveBeenCalledWith('b');
    expect(data('delivery')).toEqual(['b']);
  });

  it('is one tab stop where arrows choose', async () => {
    await render(<Cards />);
    await userEvent.tab();
    await expect.element(card('radio', 'Option a')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(card('radio', 'Option b')).toBeChecked();
    await userEvent.keyboard('{ArrowUp}');
    await expect.element(card('radio', 'Option a')).toBeChecked();
    await userEvent.keyboard(' ');
    await expect.element(card('radio', 'Option a')).toBeChecked();
  });

  it('takes several as checkboxes and submits them all', async () => {
    const onValueChange = vi.fn();
    await render(
      <form>
        <ChoiceCardGroup multiple aria-label="Extras" name="extras" onValueChange={(value) => onValueChange(value)}>
          <ChoiceCard value="wrap">
            <ChoiceCardTitle>Wrap</ChoiceCardTitle>
          </ChoiceCard>
          <ChoiceCard value="card">
            <ChoiceCardTitle>Card</ChoiceCardTitle>
          </ChoiceCard>
        </ChoiceCardGroup>
      </form>,
    );
    await userEvent.tab();
    await userEvent.keyboard(' ');
    await userEvent.tab();
    await userEvent.keyboard(' ');
    expect(onValueChange).toHaveBeenLastCalledWith(['wrap', 'card']);
    expect(data('extras')).toEqual(['wrap', 'card']);
  });

  it('lets the neighbours make room, and shows the choice in shape', async () => {
    await render(<Cards />);
    await card('radio', 'Option b').click();
    await settled();
    expect(shift('radio', 'Option a')).toBe('0px -2px');
    expect(shift('radio', 'Option c')).toBe('0px 2px');
    const corner = (name: string) => getComputedStyle(card('radio', name).element()).borderStartStartRadius;
    expect(corner('Option b')).toBe('20px');
    expect(corner('Option c')).toBe('3px');
    expect(corner('Option a')).toBe('14px');
  });

  it('goes back to the default when the form is reset', async () => {
    await render(<Cards />);
    await card('radio', 'Option b').click();
    document.querySelector('form')?.reset();
    await expect.element(card('radio', 'Option a')).toBeChecked();
    await expect.element(card('radio', 'Option b')).not.toBeChecked();
  });

  it('has the same corners all round on every card of a grid', async () => {
    await render(
      <ChoiceCardGroup aria-label="Plan" layout="grid">
        {['a', 'b'].map((id) => (
          <ChoiceCard key={id} value={id}>
            <ChoiceCardTitle>{id}</ChoiceCardTitle>
          </ChoiceCard>
        ))}
      </ChoiceCardGroup>,
    );
    await settled();
    for (const name of ['a', 'b']) {
      const style = getComputedStyle(card('radio', name).element());
      expect(style.borderStartStartRadius).toBe(style.borderEndEndRadius);
    }
  });

  it('ignores a disabled group', async () => {
    await render(
      <ChoiceCardGroup aria-label="Delivery" disabled>
        <ChoiceCard value="a">
          <ChoiceCardTitle>A</ChoiceCardTitle>
        </ChoiceCard>
      </ChoiceCardGroup>,
    );
    await card('radio', 'A').click({ force: true });
    await expect.element(card('radio', 'A')).not.toBeChecked();
  });
});

it('reads the price of a plan, not only shows it', async () => {
  await render(<Grid />);
  await expect.element(page.getByRole('radio', { name: 'Shop', exact: true })).toHaveAccessibleDescription(/249 kr a month/);
});

it('moves with Left and Right too', async () => {
  await render(<Cards />);
  await userEvent.tab();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(card('radio', 'Option b')).toBeChecked();
  await userEvent.keyboard('{ArrowLeft}');
  await expect.element(card('radio', 'Option a')).toBeChecked();
});
