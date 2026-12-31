import { CompareSlider, CompareSliderAfter, CompareSliderBefore } from '@snitt-ui/react/compare-slider';

function Shelf({ full }: { full: boolean }) {
  return (
    <div className="grid h-64 grid-cols-4 content-center gap-2 bg-muted px-4 py-11">
      {Array.from({ length: 8 }, (_, index) => (
        <span key={index} className={full || index % 3 === 0 ? 'h-16 rounded-md bg-primary' : 'h-16 rounded-md bg-card'} />
      ))}
    </div>
  );
}

export default function CompareSliderVertical() {
  return (
    <CompareSlider orientation="vertical" className="w-full max-w-xs" labels={{ name: 'Stock before and after delivery' }}>
      <CompareSliderBefore label="Monday">
        <Shelf full={false} />
      </CompareSliderBefore>
      <CompareSliderAfter label="Friday">
        <Shelf full />
      </CompareSliderAfter>
    </CompareSlider>
  );
}
