import type { PieceMeta } from '../kit/meta.ts';
import { FlapRing } from './flap-ring.tsx';

export const meta: PieceMeta = {
  title: 'Flap ring',
  summary: 'Faces overlap in a closed circle like carton flaps, and a new member makes the ring prise open, drop in and lock again.',
  play: 'click',
  mood: 'quiet',
  tags: ['avatars', 'team', 'group', 'members', 'data'],
  height: 380,
};

const people = ['Maja Lindqvist', 'Aksel Berg', 'Noor Haddad', 'Jonas Ek', 'Elin Sand', 'Oskar Vik', 'Sara Nyström', 'Emil Falk'];

export default function Demo() {
  return <FlapRing people={people} start={5} group="on repairs" />;
}
