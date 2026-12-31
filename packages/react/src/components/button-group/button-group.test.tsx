import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { settled } from '../../../test/a11y.ts';
import { Button } from '../button/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../dropdown-menu/dropdown-menu.tsx';
import { ButtonGroup, ButtonGroupText } from './button-group.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const button = (name: string) => page.getByRole('button', { name });
const style = (name: string) => getComputedStyle(button(name).element());

describe('ButtonGroup', () => {
  it('is a named group with corners cut inside and full outside', async () => {
    await render(
      <ButtonGroup aria-label="Order">
        <Button>Print</Button>
        <Button>Export</Button>
      </ButtonGroup>,
    );
    await expect.element(page.getByRole('group', { name: 'Order' })).toBeInTheDocument();
    await settled();
    expect(style('Print').borderStartStartRadius).toBe('10px');
    expect(style('Print').borderStartEndRadius).toBe('3px');
    expect(style('Export').borderStartStartRadius).toBe('3px');
  });

  it('cuts the other way when vertical', async () => {
    await render(
      <ButtonGroup orientation="vertical" aria-label="Zoom">
        <Button>In</Button>
        <Button>Out</Button>
      </ButtonGroup>,
    );
    await settled();
    expect(style('In').borderEndStartRadius).toBe('3px');
    expect(style('Out').borderStartStartRadius).toBe('3px');
  });

  it('lets the part with an open menu come loose, and gives focus back', async () => {
    await render(
      <ButtonGroup aria-label="Send">
        <Button>Send</Button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button aria-label="More" />}>v</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Later</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </ButtonGroup>,
    );
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('menuitem', { name: 'Later' })).toBeInTheDocument();
    const trigger = document.querySelector('[aria-haspopup]')!;
    await expect.poll(() => getComputedStyle(trigger).borderStartStartRadius).toBe('20px');
    // The main action turns full corners to the loose part, past the menu's focus guards.
    await expect.poll(() => style('Send').borderStartEndRadius).toBe('10px');
    await userEvent.keyboard('{Escape}');
    await expect.element(button('More')).toHaveFocus();
  });

  it('holds text that is not a button', async () => {
    await render(
      <ButtonGroup aria-label="Price">
        <ButtonGroupText>SEK</ButtonGroupText>
        <Button>Save</Button>
      </ButtonGroup>,
    );
    await expect.element(page.getByText('SEK')).toBeInTheDocument();
  });
});
