import { CompareSlider, CompareSliderAfter, CompareSliderBefore } from '@snitt-ui/react/compare-slider';

// A drawing stands in for a photo here. Use two <img> elements of the same size.
function Jacket({ label, className }: { label: string; className: string }) {
  return (
    <svg viewBox="0 0 320 200" role="img" aria-label={label} className={`block w-full ${className}`}>
      <rect width="320" height="200" className="fill-info-soft" />
      <path d="M0 160 Q80 130 160 155 T320 150 V200 H0 Z" className="fill-success-soft" />
      <path d="M122 48 L150 40 Q160 52 170 40 L198 48 L228 108 L206 118 L196 94 V170 H124 V94 L114 118 L92 108 Z" className="fill-primary" />
      <path d="M160 52 V170" strokeWidth="3" strokeDasharray="6 4" className="stroke-primary-foreground" />
      <path d="M136 128 H150 M170 128 H184" strokeWidth="3" className="stroke-primary-foreground" />
    </svg>
  );
}

export default function CompareSliderBasic() {
  return (
    <CompareSlider className="w-full max-w-md" defaultValue={42}>
      <CompareSliderBefore label="Washed out">
        <Jacket label="The parka with faded colour" className="grayscale" />
      </CompareSliderBefore>
      <CompareSliderAfter label="Re-proofed">
        <Jacket label="The same parka with its colour back" className="" />
      </CompareSliderAfter>
    </CompareSlider>
  );
}
