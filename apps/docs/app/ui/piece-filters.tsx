import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';

export const MOODS = { all: 'All', quiet: 'Quiet', loud: 'Loud' } as const;
export type Mood = keyof typeof MOODS;

/** Quiet pieces suit a product. Loud ones are for a page that has to be remembered. */
export function PieceFilters({ mood, onMoodChange }: { mood: Mood; onMoodChange: (mood: Mood) => void }) {
  return (
    <SegmentedControl
      aria-label="How much it asks for attention"
      value={mood}
      onValueChange={(value) => {
        onMoodChange(value as Mood);
      }}
    >
      {Object.entries(MOODS).map(([key, title]) => (
        <SegmentedControlItem key={key} value={key}>
          {title}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
