import { Button } from '@snitt-ui/react/button';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@snitt-ui/react/item';
import { FileTextIcon, XIcon } from 'lucide-react';
import { useState } from 'react';

const all = ['Invoice 2041.pdf', 'Packing list.pdf', 'Return form.pdf'];

export default function ItemFiles() {
  const [files, setFiles] = useState(all);
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3">
      <ItemGroup aria-label="Attached files">
        {files.map((file) => (
          <Item key={file} size="sm">
            <ItemMedia variant="icon">
              <FileTextIcon aria-hidden="true" />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{file}</ItemTitle>
              <ItemDescription>Added today</ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${file}`}
                onClick={() => setFiles(files.filter((other) => other !== file))}
              >
                <XIcon />
              </Button>
            </ItemActions>
          </Item>
        ))}
      </ItemGroup>
      <Button variant="outline" size="sm" disabled={files.length === all.length} focusableWhenDisabled onClick={() => setFiles(all)}>
        Attach them again
      </Button>
    </div>
  );
}
