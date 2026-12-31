import { PencilIcon } from 'lucide-react';
import { useState } from 'react';
import { Message, MessageAction, MessageActions, MessageBranch, MessageContent, MessageEditor } from '@snitt-ui/react/message';

const first = {
  question: 'Which boots sold best in November?',
  answer: 'The Fjäll winter boot, with 212 pairs.',
};

export default function MessageEdit() {
  const [versions, setVersions] = useState([first]);
  const [index, setIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const shown = versions[index] ?? first;

  function save(question: string) {
    setVersions([...versions, { question, answer: `Looking into “${question}” now.` }]);
    setIndex(versions.length);
    setEditing(false);
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <Message from="user">
        {editing ? (
          <MessageEditor defaultValue={shown.question} onSave={save} onCancel={() => setEditing(false)} />
        ) : (
          <>
            <MessageContent>{shown.question}</MessageContent>
            <MessageActions visibility="always">
              <MessageAction label="Edit question" onClick={() => setEditing(true)}>
                <PencilIcon />
              </MessageAction>
            </MessageActions>
          </>
        )}
      </Message>
      <Message from="assistant">
        <MessageContent>{shown.answer}</MessageContent>
        <MessageBranch count={versions.length} index={index} onIndexChange={setIndex} />
      </Message>
    </div>
  );
}
