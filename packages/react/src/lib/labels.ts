import { numberFormat, pluralRules } from './intl.ts';

/**
 * A text with a number in it, in the plural forms of its language. English has
 * `one` and `other`, Polish needs `few` and `many` as well.
 */
export interface CountedLabel extends Partial<Record<Intl.LDMLPluralRule, string>> {
  other: string;
}

/** `'Page {page} of {count}'`, or the same in plural forms. */
export type Label = string | CountedLabel;

type LabelsOf<T> = { [Name in keyof T]: T[Name] extends string ? string : Label };

/**
 * The built-in texts of a component, in English. They are plain data and never
 * functions, so translations can live in JSON and pass from a server component
 * to the browser. Use plural forms for every text that counts something.
 */
export function defineLabels<T extends Record<string, Label>>(labels: T): LabelsOf<T> {
  return labels as unknown as LabelsOf<T>;
}

/** The plural form for this number, with its `{places}` still open. */
export function pickLabel(locale: string, label: Label, count: number): string {
  return typeof label === 'string' ? label : (label[pluralRules(locale).select(count)] ?? label.other);
}

/**
 * Fills the `{places}` of a text. Numbers are written the way the locale does.
 * The plural form follows `count`, or the first number when there is no `count`.
 */
export function fillLabel(locale: string, label: Label, values: Readonly<Record<string, string | number>>): string {
  const count = values.count ?? Object.values(values).find((value) => typeof value === 'number');
  return pickLabel(locale, label, typeof count === 'number' ? count : 0).replace(/\{(\w+)\}/g, (place, name: string) => {
    const value = values[name];
    if (value === undefined) return place;
    return typeof value === 'number' ? numberFormat(locale).format(value) : value;
  });
}
