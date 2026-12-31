import { Avatar } from '@snitt-ui/react/avatar';
import { Message, MessageAvatar, MessageContent, MessageGroup } from '@snitt-ui/react/message';

export default function MessageGroupExample() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <MessageGroup from="assistant">
        <Message from="assistant" name="Noor Haddad">
          <MessageContent variant="bubble">The new rain jackets are in.</MessageContent>
        </Message>
        <Message from="assistant" name="Noor Haddad">
          <MessageContent variant="bubble">Forty in green, sixty in black. Can you check them against the invoice?</MessageContent>
        </Message>
        <Message from="assistant" name="Noor Haddad">
          <MessageAvatar>
            <Avatar name="Noor Haddad" size="sm" />
          </MessageAvatar>
          <MessageContent variant="bubble">The pallet is by door two.</MessageContent>
        </Message>
      </MessageGroup>
      <MessageGroup from="user">
        <Message from="user">
          <MessageContent>On my way.</MessageContent>
        </Message>
        <Message from="user">
          <MessageContent>Give me ten minutes.</MessageContent>
        </Message>
      </MessageGroup>
    </div>
  );
}
