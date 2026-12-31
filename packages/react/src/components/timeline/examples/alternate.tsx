import {
  Timeline,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from '@snitt-ui/react/timeline';

const years = [
  { year: '1998', title: 'A shop in Lund', text: 'Two rooms, one sewing machine and a queue for repairs.' },
  { year: '2009', title: 'Our own parka', text: 'The Fjäll is still sold, with the same zip.' },
  { year: '2024', title: 'Repairs by post', text: 'Send it in from anywhere in the Nordics.' },
];

export default function TimelineAlternate() {
  return (
    <Timeline align="alternate" aria-label="Nordlund & Co through the years" className="max-w-2xl">
      {years.map(({ year, title, text }) => (
        <TimelineItem key={year}>
          <TimelineMarker />
          <TimelineTitle>{title}</TimelineTitle>
          <TimelineTime dateTime={`${year}-01-01`}>{year}</TimelineTime>
          <TimelineContent>{text}</TimelineContent>
        </TimelineItem>
      ))}
    </Timeline>
  );
}
