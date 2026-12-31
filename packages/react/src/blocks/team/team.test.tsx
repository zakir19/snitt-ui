import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import Team from './team.tsx';

describeBlock('team', Team);

const button = (name: string) => page.getByRole('button', { name, exact: true });
const tab = (name: string) => page.getByRole('tab', { name: new RegExp(`^${name}`) });
const rows = (list: string): number => document.querySelectorAll(`ul[aria-label="${list}"] > li:not([data-ghost])`).length;

async function clean() {
  await settled();
  for (const mode of ['light', 'dark']) {
    document.documentElement.className = mode;
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
  }
  document.documentElement.className = 'light';
}

describe('the team page', () => {
  it('finds a member, and says when nobody matches', async () => {
    await render(<Team />);
    await userEvent.fill(page.getByRole('searchbox', { name: 'Search members' }), 'jonas');
    await expect.poll(() => rows('Members')).toBe(1);
    await userEvent.fill(page.getByRole('searchbox', { name: 'Search members' }), 'zz');
    await expect.element(page.getByRole('heading', { name: 'Nobody matches' })).toBeVisible();
    await userEvent.click(button('Show everyone'));
    await expect.poll(() => rows('Members')).toBe(7);
  });

  it('changes a role and can undo it', async () => {
    await render(<Team />);
    const role = page.getByRole('combobox', { name: 'Role of Jonas Ek' });
    await userEvent.click(role);
    await userEvent.click(page.getByRole('option', { name: 'Admin' }));
    await expect.element(role).toHaveTextContent('Admin');
    await userEvent.click(button('Undo'));
    await expect.element(role).toHaveTextContent('Staff');
  });

  it('asks before removing someone, and moves focus to the next person', async () => {
    await render(<Team />);
    await userEvent.click(button('Actions for Jonas Ek'));
    await userEvent.click(page.getByRole('menuitem', { name: 'Remove from team' }));
    await expect.element(page.getByRole('alertdialog', { name: 'Remove Jonas Ek?' })).toBeVisible();
    await clean();
    await userEvent.click(button('Remove from team'));
    await expect.poll(() => rows('Members')).toBe(6);
    await expect.element(button('Actions for Elin Sjöberg')).toHaveFocus();
  });

  it('sends invites and shows them arriving', async () => {
    await render(<Team />);
    await userEvent.click(button('Invite people'));
    await userEvent.click(button('Send invite'));
    await expect.element(page.getByText('Add at least one email address.')).toBeVisible();
    const field = page.getByRole('textbox', { name: 'Email addresses' });
    await userEvent.fill(field, 'aksel.berg@nordlund.example');
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByText('already has access', { exact: false }).first()).toBeVisible();
    await userEvent.fill(field, 'ida@nordlund.example');
    await userEvent.keyboard('{Enter}');
    await userEvent.fill(field, 'per@nordlund.example');
    await userEvent.keyboard('{Enter}');
    await clean();
    await userEvent.click(button('Send invites'));
    await expect.element(tab('Invites'), { timeout: 4000 }).toHaveAttribute('aria-selected', 'true');
    await expect.poll(() => rows('Invites')).toBe(4);
    await expect.element(button('Invite people')).toHaveFocus();
  });

  it('sends an invite again, withdraws it and brings it back', async () => {
    await render(<Team />);
    await userEvent.click(tab('Invites'));
    await clean();
    await userEvent.click(button('Send again to books@ekman-revision.example'));
    await expect.element(page.getByText('Expired'), { timeout: 4000 }).not.toBeInTheDocument();
    await userEvent.click(button('Withdraw the invite to liv.aronsson@nordlund.example'));
    await expect.poll(() => rows('Invites')).toBe(1);
    await expect.element(button('Withdraw the invite to books@ekman-revision.example')).toHaveFocus();
    await userEvent.click(button('Undo'));
    await expect.poll(() => rows('Invites')).toBe(2);
  });

  it('makes a group and puts people in it', async () => {
    await render(<Team />);
    await userEvent.click(tab('Groups'));
    await userEvent.click(button('New group'));
    await userEvent.click(button('Create group'));
    await expect.element(page.getByText('Give the group a name.')).toBeVisible();
    await userEvent.fill(page.getByRole('textbox', { name: 'Group name' }), 'Repairs');
    await userEvent.keyboard('{Enter}');
    await userEvent.click(page.getByRole('checkbox', { name: 'Jonas Ek' }));
    await expect.element(page.getByRole('button', { name: /^Repairs.*1.*person/ })).toBeVisible();
    await clean();
  });

  it('keeps a change to a role until it is saved or discarded', async () => {
    await render(<Team />);
    await userEvent.click(tab('Roles'));
    const refund = page.getByRole('checkbox', { name: 'Staff: Refund a payment' });
    await userEvent.click(refund);
    await expect.element(button('Save roles')).toBeVisible();
    await clean();
    await userEvent.click(tab('Members'));
    await userEvent.click(tab('Roles'));
    await expect.element(refund).toBeChecked();
    await userEvent.click(button('Discard'));
    await expect.element(refund).not.toBeChecked();
    await expect.element(button('Save roles')).not.toBeInTheDocument();
  });
});
