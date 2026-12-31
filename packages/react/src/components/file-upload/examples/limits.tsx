'use client';

import { FileUploader } from '@snitt-ui/react/file-upload';

const catalogue = new File(['Nordlund & Co, autumn catalogue'], 'autumn-catalogue-2026-final-print-version.pdf', { type: 'application/pdf' });
const prices = new File(['sku,price'], 'prices.csv', { type: 'text/csv' });

export default function FileUploadLimits() {
  return (
    <div className="w-full max-w-sm">
      <FileUploader
        aria-label="Price lists"
        multiple
        maxFiles={3}
        maxSize={1_000_000}
        accept=".pdf,.csv"
        defaultValue={[catalogue, prices]}
        hint="Up to 3 PDF or CSV files, 1 MB each"
      />
    </div>
  );
}
