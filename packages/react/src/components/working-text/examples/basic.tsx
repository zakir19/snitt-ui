import { WorkingText } from '@snitt-ui/react/working-text';

export default function WorkingTextBasic() {
  return (
    <p role="status" className="text-sm font-medium">
      <WorkingText>Thinking about the return policy</WorkingText>
    </p>
  );
}
