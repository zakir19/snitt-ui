/**
 * Dialling codes and how numbers are usually grouped. Each entry is
 * `ISO:code:trunk:groups`. The trunk prefix is dialled at home and dropped
 * abroad. The groups are how many digits sit together, without that prefix.
 * This lays numbers out. It does not know which numbers exist.
 */
const DATA = `
AD:376::3 3 AE:971:0:2 3 4 AF:93:0:2 3 4 AG:1:1: AI:1:1: AL:355:0:2 3 4 AM:374:0:2 6 AO:244::3 3 3 AR:54:0:2 4 4
AS:1:1: AT:43:0:3 3 4 AU:61:0:3 3 3 AW:297::3 4 AX:358:0:2 3 4 AZ:994:0:2 3 2 2 BA:387:0:2 3 3 BB:1:1: BD:880:0:4 6
BE:32:0:3 2 2 2 BF:226::2 2 2 2 BG:359:0:2 3 4 BH:973::4 4 BI:257::2 2 2 2 BJ:229::2 2 2 2 2 BL:590:0:3 2 2 2 BM:1:1:
BN:673::3 4 BO:591:0:1 3 4 BQ:599::3 4 BR:55:0:2 5 4 BS:1:1: BT:975::2 2 2 2 BW:267::2 3 3 BY:375:8:2 3 2 2 BZ:501::3 4
CA:1:1: CC:61:0:3 3 3 CD:243:0:3 3 3 CF:236::2 2 2 2 CG:242::2 3 4 CH:41:0:2 3 2 2 CI:225::2 2 2 2 2 CK:682::2 3
CL:56::1 4 4 CM:237::1 2 2 2 2 CN:86:0:3 4 4 CO:57::3 3 4 CR:506::4 4 CU:53:0:1 3 4 CV:238::3 2 2 CW:599::1 3 4
CX:61:0:3 3 3 CY:357::2 6 CZ:420::3 3 3 DE:49:0:3 3 5 DJ:253::2 2 2 2 DK:45::2 2 2 2 DM:1:1: DO:1:1: DZ:213:0:3 2 2 2
EC:593:0:2 3 4 EE:372::4 4 EG:20:0:3 3 4 EH:212:0:3 6 ER:291:0:1 3 3 ES:34::3 3 3 ET:251:0:2 3 4 FI:358:0:2 3 4
FJ:679::3 4 FK:500::5 FM:691::3 4 FO:298::3 3 FR:33:0:1 2 2 2 2 GA:241::2 2 2 2 GB:44:0:4 6 GD:1:1: GE:995:0:3 2 2 2
GF:594:0:3 2 2 2 GG:44:0:4 6 GH:233:0:2 3 4 GI:350::3 5 GL:299::2 2 2 GM:220::3 4 GN:224::3 2 2 2 GP:590:0:3 2 2 2
GQ:240::3 3 3 GR:30::3 3 4 GT:502::4 4 GU:1:1: GW:245::3 3 3 GY:592::3 4 HK:852::4 4 HN:504::4 4 HR:385:0:2 3 4
HT:509::2 2 4 HU:36:06:2 3 4 ID:62:0:3 4 4 IE:353:0:2 3 4 IL:972:0:2 3 4 IM:44:0:4 6 IN:91:0:5 5 IO:246::3 4
IQ:964:0:3 3 4 IR:98:0:3 3 4 IS:354::3 4 IT:39::3 3 4 JE:44:0:4 6 JM:1:1: JO:962:0:1 4 4 JP:81:0:2 4 4 KE:254:0:3 6
KG:996:0:3 3 3 KH:855:0:2 3 3 KI:686::4 4 KM:269::3 2 2 KN:1:1: KP:850:0:3 3 4 KR:82:0:2 4 4 KW:965::4 4 KY:1:1:
KZ:7:8:3 3 2 2 LA:856:0:2 2 3 3 LB:961:0:2 3 3 LC:1:1: LI:423::3 2 2 LK:94:0:2 3 4 LR:231:0:2 3 4 LS:266::4 4
LT:370:0:3 5 LU:352::3 3 3 LV:371::2 3 3 LY:218:0:2 7 MA:212:0:3 6 MC:377:0:2 2 2 2 MD:373:0:2 3 3 ME:382:0:2 3 3
MF:590:0:3 2 2 2 MG:261:0:2 2 3 2 MH:692::3 4 MK:389:0:2 3 3 ML:223::2 2 2 2 MM:95:0:1 3 4 MN:976::4 4 MO:853::4 4
MP:1:1: MQ:596:0:3 2 2 2 MR:222::2 2 2 2 MS:1:1: MT:356::4 4 MU:230::4 4 MV:960::3 4 MW:265:0:3 2 2 2 MX:52::2 4 4
MY:60:0:2 4 4 MZ:258::2 3 4 NA:264:0:2 3 4 NC:687::2 2 2 NE:227::2 2 2 2 NF:672::1 5 NG:234:0:3 3 4 NI:505::4 4
NL:31:0:1 4 4 NO:47::3 2 3 NP:977:0:3 7 NR:674::3 4 NU:683::4 NZ:64:0:2 3 4 OM:968::4 4 PA:507::4 4 PE:51:0:3 3 3
PF:689::2 2 2 2 PG:675::4 4 PH:63:0:3 3 4 PK:92:0:3 7 PL:48::3 3 3 PM:508:0:2 2 2 PR:1:1: PS:970:0:3 3 3 PT:351::3 3 3
PW:680::3 4 PY:595:0:3 6 QA:974::4 4 RE:262:0:3 2 2 2 RO:40:0:3 3 3 RS:381:0:2 3 4 RU:7:8:3 3 2 2 RW:250:0:3 3 3
SA:966:0:2 3 4 SB:677::3 4 SC:248::1 3 3 SD:249:0:2 3 4 SE:46:0:2 3 2 2 SG:65::4 4 SH:290::5 SI:386:0:2 3 3 SJ:47::3 2 3
SK:421:0:3 3 3 SL:232:0:2 6 SM:378::4 6 SN:221::2 3 2 2 SO:252:0:2 3 4 SR:597::3 4 SS:211:0:3 3 3 ST:239::3 4 SV:503::4 4
SX:1:1: SY:963:0:3 3 3 SZ:268::4 4 TC:1:1: TD:235::2 2 2 2 TG:228::2 2 2 2 TH:66:0:2 3 4 TJ:992::2 3 4 TK:690::4
TL:670::4 4 TM:993:8:2 6 TN:216::2 3 3 TO:676::3 4 TR:90:0:3 3 2 2 TT:1:1: TV:688::5 TW:886:0:3 3 3 TZ:255:0:3 3 3
UA:380:0:2 3 4 UG:256:0:3 6 US:1:1: UY:598:0:2 3 3 UZ:998::2 3 2 2 VA:39::3 3 4 VC:1:1: VE:58:0:3 7 VG:1:1: VI:1:1:
VN:84:0:3 3 3 VU:678::3 4 WF:681::2 2 2 WS:685::3 4 XK:383:0:2 3 3 YE:967:0:3 3 3 YT:262:0:3 2 2 2 ZA:27:0:2 3 4
ZM:260:0:2 3 4 ZW:263:0:2 3 4
`;

export interface Country {
  /** Two letter code, such as `SE`. */
  iso: string;
  /** Dialling code without the plus. */
  dial: string;
  trunk: string;
  groups: number[];
}

export const COUNTRIES: ReadonlyMap<string, Country> = new Map(
  [...DATA.matchAll(/([A-Z]{2}):(\d+):(\d*):([\d ]*?)(?=\s*(?:[A-Z]{2}:|$))/g)].map(([, iso = '', dial = '', trunk = '', groups = '']) => [
    iso,
    { iso, dial, trunk, groups: groups.split(' ').filter(Boolean).map(Number) },
  ]),
);

/** Who a shared code belongs to when nothing else says. */
const MAIN: Record<string, string> = { '1': 'US', '7': 'RU', '39': 'IT', '44': 'GB', '47': 'NO', '61': 'AU', '212': 'MA', '262': 'RE', '358': 'FI', '590': 'GP', '599': 'CW' };

/** Area codes inside +1 that are not the United States. */
const AREAS: Record<string, string> = {};
for (const [iso, areas] of Object.entries({
  CA: '204 226 236 249 250 263 289 306 343 354 365 367 368 382 403 416 418 428 431 437 438 450 468 474 506 514 519 548 579 581 584 587 604 613 639 647 672 683 705 709 742 753 778 780 782 807 819 825 867 873 879 902 905',
  AG: '268', AI: '264', AS: '684', BB: '246', BM: '441', BS: '242', DM: '767', DO: '809 829 849', GD: '473', GU: '671', JM: '658 876',
  KN: '869', KY: '345', LC: '758', MP: '670', MS: '664', PR: '787 939', SX: '721', TC: '649', TT: '868', VC: '784', VG: '284', VI: '340',
})) {
  for (const area of areas.split(' ')) AREAS[area] = iso;
}

/**
 * Which country a number with a plus belongs to, or `undefined` while the
 * dialling code is not complete. `current` wins when it shares the code.
 */
export function countryOf(digits: string, current?: string): Country | undefined {
  // Dialling codes never begin one another, so the first that fits is the one.
  for (let length = 1; length <= 3; length += 1) {
    const dial = digits.slice(0, length);
    if (dial.length < length) break;
    const sharing = [...COUNTRIES.values()].filter((country) => country.dial === dial);
    if (!sharing.length) continue;
    const own = current ? COUNTRIES.get(current) : undefined;
    const rest = digits.slice(length);
    if (dial === '1' && rest.length >= 3) return COUNTRIES.get(AREAS[rest.slice(0, 3)] ?? 'US');
    if (dial === '7' && /^[67]/.test(rest)) return COUNTRIES.get('KZ');
    if (own?.dial === dial) return own;
    return COUNTRIES.get(MAIN[dial] ?? sharing[0]!.iso);
  }
  return undefined;
}

/** Spaces the digits of a national number the way its country writes them. */
export function formatNational(digits: string, country: Country): string {
  const trunk = country.trunk && country.dial !== '1' && digits.startsWith(country.trunk) ? country.trunk : '';
  const rest = digits.slice(trunk.length);
  if (country.dial === '1') {
    if (rest.length <= 3) return rest;
    const line = rest.slice(6);
    return `(${rest.slice(0, 3)}) ${rest.slice(3, 6)}${line ? `-${line}` : ''}`;
  }
  const parts: string[] = [];
  let at = 0;
  for (const size of country.groups.length ? country.groups : [3, 3, 4]) {
    if (at >= rest.length) break;
    parts.push(rest.slice(at, at + size));
    at += size;
  }
  if (at < rest.length) parts.push(rest.slice(at));
  return trunk + parts.join(' ');
}

/** `+46701234567` for a national number, or an empty string for none. */
export function toE164(digits: string, country: Country): string {
  const national = country.trunk && digits.startsWith(country.trunk) ? digits.slice(country.trunk.length) : digits;
  return national ? `+${country.dial}${national}` : '';
}

/** Digits of any script as 0 to 9. */
const ascii = (text: string): string =>
  text.replace(/[\u0660-\u0669\u06f0-\u06f9\uff10-\uff19]/g, (digit) => String(digit.charCodeAt(0) & 0xf));

export interface Reading {
  country: Country;
  /** The national digits as typed, trunk prefix included. */
  digits: string;
  /** What the field shows. */
  text: string;
  /** E.164, or an empty string. */
  value: string;
}

/**
 * Makes sense of what was typed or pasted: a national number, or one with `+`
 * or `00` and a dialling code, which also says which country it is.
 */
export function readPhone(input: string, current: Country): Reading {
  const cleaned = ascii(input)
    .replace(/^\s*tel:/i, '')
    // An extension is not part of the number.
    .replace(/(?:;ext=|\s*(?:ext\.?|x|#)\s*)\d*\s*$/i, '')
    // The zero people write for those at home: +46 (0) 70.
    .replace(/(\+\s*\d{1,3}\s*)\(0\)/, '$1')
    .trim();
  let digits = cleaned.replace(/\D/g, '');
  const plus = /^\(?\+/.test(cleaned);
  const international = plus || /^00[1-9]/.test(digits);
  if (!international) {
    // E.164 ends at fifteen digits, and the trunk prefix is not one of them.
    const prefix = current.trunk && digits.startsWith(current.trunk) ? current.trunk.length : 0;
    digits = digits.slice(0, 15 - current.dial.length + prefix);
    return { country: current, digits, text: formatNational(digits, current), value: toE164(digits, current) };
  }
  if (!plus) digits = digits.slice(2);
  digits = digits.slice(0, 15);
  const country = countryOf(digits, current.iso);
  // Still in the dialling code: keep the plus on screen until it says where.
  if (!country) return { country: current, digits: '', text: `+${digits}`, value: '' };
  let rest = digits.slice(country.dial.length);
  if (country.trunk && country.dial !== '1' && rest.startsWith(country.trunk)) rest = rest.slice(country.trunk.length);
  return { country, digits: rest, text: formatNational(rest, country), value: rest ? `+${country.dial}${rest}` : '' };
}

/** Writes an E.164 value for people to read: `+46 70 123 45 67`. */
export function formatPhoneNumber(value: string): string {
  const digits = value.replace(/\D/g, '');
  const country = countryOf(digits);
  if (!country) return value;
  return `+${country.dial} ${formatNational(digits.slice(country.dial.length), country)}`.trim();
}
