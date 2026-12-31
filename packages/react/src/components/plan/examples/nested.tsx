import { Plan } from '@snitt-ui/react/plan';

export default function PlanNested() {
  return (
    <Plan
      className="w-full max-w-md"
      title="Winter catalogue"
      steps={[
        {
          id: 'text',
          title: 'Write product texts',
          status: 'running',
          steps: [
            { id: 'jackets', title: 'Jackets', status: 'done' },
            { id: 'sweaters', title: 'Sweaters', status: 'running' },
          ],
        },
        { id: 'photos', title: 'Fetch photos', status: 'failed', description: 'The photo archive did not answer.' },
        { id: 'print', title: 'Order printed copies', status: 'skipped' },
      ]}
    />
  );
}
