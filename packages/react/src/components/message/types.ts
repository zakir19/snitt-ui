/**
 * The shapes a chat is made of. They match the message parts of the AI SDK 7
 * (`UIMessage`), so those pass straight in, but nothing is imported from it:
 * any backend can build these by hand.
 */
export interface TextPart {
  readonly type: 'text';
  readonly text: string;
  readonly state?: 'streaming' | 'done';
}

export interface ReasoningPart {
  readonly type: 'reasoning';
  readonly text: string;
  readonly state?: 'streaming' | 'done';
}

export type ToolState =
  | 'input-streaming'
  | 'input-available'
  | 'approval-requested'
  | 'approval-responded'
  | 'output-available'
  | 'output-error'
  | 'output-denied';

export interface ToolApproval {
  readonly id: string;
  readonly approved?: boolean;
  readonly reason?: string;
  readonly isAutomatic?: boolean;
}

export interface ToolPart {
  /** `tool-searchOrders`, or `dynamic-tool` with the name in `toolName`. */
  readonly type: `tool-${string}` | 'dynamic-tool';
  readonly toolCallId: string;
  readonly toolName?: string;
  readonly title?: string;
  readonly state: ToolState;
  /** Partial or missing while the input is still arriving. */
  readonly input?: unknown;
  readonly output?: unknown;
  readonly errorText?: string;
  readonly approval?: ToolApproval;
  readonly preliminary?: boolean;
}

export interface SourceUrlPart {
  readonly type: 'source-url';
  readonly sourceId: string;
  readonly url: string;
  readonly title?: string;
}

export interface SourceDocumentPart {
  readonly type: 'source-document';
  readonly sourceId: string;
  readonly mediaType: string;
  readonly title: string;
  readonly filename?: string;
}

export interface FilePart {
  readonly type: 'file' | 'reasoning-file';
  readonly mediaType: string;
  readonly url: string;
  readonly filename?: string;
}

export interface DataPart {
  readonly type: `data-${string}`;
  readonly id?: string;
  readonly data?: unknown;
}

export interface MarkerPart {
  readonly type: 'step-start' | 'custom';
}

export type MessagePart =
  | TextPart
  | ReasoningPart
  | ToolPart
  | SourceUrlPart
  | SourceDocumentPart
  | FilePart
  | DataPart
  | MarkerPart;

export type MessageRole = 'system' | 'user' | 'assistant';

export interface ChatMessage {
  readonly id: string;
  readonly role: MessageRole;
  readonly parts: readonly MessagePart[];
  readonly metadata?: unknown;
}

/** Where the current reply is. The same words as the AI SDK's `useChat`. */
export type ChatStatus = 'ready' | 'submitted' | 'streaming' | 'error';

export function isToolPart(part: MessagePart): part is ToolPart {
  return part.type === 'dynamic-tool' || part.type.startsWith('tool-');
}

/** The tool's name, whether it was declared up front or found at run time. */
export function toolName(part: ToolPart): string {
  return part.toolName ?? part.type.slice('tool-'.length);
}

/** Everything a message says in words, for copying and previews. */
export function messageText(message: Pick<ChatMessage, 'parts'>): string {
  return message.parts
    .filter((part): part is TextPart => part.type === 'text')
    .map((part) => part.text)
    .join('\n\n');
}
