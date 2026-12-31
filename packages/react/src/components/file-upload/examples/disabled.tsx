'use client';

import { FileUploader } from '@snitt-ui/react/file-upload';

export default function DisabledFileUpload() {
  return (
    <div className="w-full max-w-sm">
      <FileUploader aria-label="Contract" disabled hint="Uploads open when the order is approved" />
    </div>
  );
}
