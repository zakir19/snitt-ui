'use client';

import { FileUpload, FileUploadList, FileUploadRejections, FileUploadTrigger } from '@snitt-ui/react/file-upload';
import { PaperclipIcon } from 'lucide-react';

export default function FileUploadButton() {
  return (
    <FileUpload aria-label="Attachments" multiple maxSize={10_000_000} className="max-w-sm">
      <FileUploadTrigger className="justify-self-start">
        <PaperclipIcon aria-hidden="true" />
        Attach files
      </FileUploadTrigger>
      <FileUploadRejections />
      <FileUploadList />
    </FileUpload>
  );
}
