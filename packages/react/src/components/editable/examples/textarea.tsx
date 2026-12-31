'use client';

import { Editable, EditableActions, EditableArea, EditableError, EditablePreview, EditableTextarea, EditableTrigger } from '@snitt-ui/react/editable';

export default function TextareaEditable() {
  return (
    <Editable
      label="customer note"
      placeholder="Add a note"
      defaultValue={'Deliver to the side door.\nMaja prefers a text message before noon.'}
      className="w-full max-w-sm"
    >
      <EditableArea>
        <EditablePreview />
        <EditableTextarea />
      </EditableArea>
      <EditableTrigger />
      <EditableActions />
      <EditableError />
    </Editable>
  );
}
