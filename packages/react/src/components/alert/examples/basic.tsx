import { Alert, AlertDescription, AlertTitle } from '@snitt-ui/react/alert';

export default function AlertBasic() {
  return (
    <Alert tone="info" className="max-w-md">
      <AlertTitle>Winter prices start on Monday</AlertTitle>
      <AlertDescription>Open orders keep the price they were placed at.</AlertDescription>
    </Alert>
  );
}
