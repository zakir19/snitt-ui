import { DownloadIcon, FileTextIcon } from 'lucide-react';
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from '@snitt-ui/react/attachment';

export default function AttachmentParts() {
  return (
    <Attachment className="w-72">
      <AttachmentMedia>
        <FileTextIcon aria-hidden="true" />
      </AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle>Supplier contract.pdf</AttachmentTitle>
        <AttachmentDescription>Signed by Maja Lindqvist</AttachmentDescription>
      </AttachmentContent>
      <AttachmentActions>
        <AttachmentAction label="Download Supplier contract.pdf">
          <DownloadIcon aria-hidden="true" />
        </AttachmentAction>
      </AttachmentActions>
    </Attachment>
  );
}
