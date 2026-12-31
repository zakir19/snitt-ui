import { QuestionFlow } from '@snitt-ui/react/question-flow';

export default function QuestionFlowReceipt() {
  return (
    <QuestionFlow
      className="max-w-md"
      defaultDone
      questions={[
        { id: 'who', question: 'Who is this invoice for?' },
        { id: 'lines', question: 'What goes on it?', type: 'multiple', options: ['Jacket', 'Base layer', 'Shipping'] },
        { id: 'note', question: 'A note to the customer?', optional: true },
      ]}
      defaultAnswers={{ who: 'Noor Haddad', lines: ['Jacket', 'Shipping'], note: null }}
    />
  );
}
