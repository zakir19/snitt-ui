import { QuestionFlow, type Question } from '@snitt-ui/react/question-flow';

const questions: Question[] = [
  {
    id: 'audience',
    question: 'Who should get the winter campaign?',
    options: [
      { value: 'all', label: 'All customers', description: '4 812 people' },
      { value: 'recent', label: 'Bought in the last year', description: '1 930 people' },
      { value: 'lapsed', label: 'Not seen since last winter', description: '604 people' },
    ],
  },
  {
    id: 'products',
    question: 'Which products should it show?',
    type: 'multiple',
    options: ['Fjäll shell jacket', 'Merino base layer', 'Wool hat', 'Hiking socks'],
    allowOther: true,
  },
  {
    id: 'note',
    question: 'Anything the email has to mention?',
    type: 'text',
    optional: true,
    placeholder: 'For example, free returns until January',
  },
];

export default function QuestionFlowBasic() {
  return <QuestionFlow className="max-w-md" questions={questions} editable />;
}
