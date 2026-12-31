import { Terminal } from '@snitt-ui/react/terminal';

const output = [
  '\u001b[1mImporting products\u001b[0m from supplier.csv',
  '\u001b[32m✓\u001b[0m 212 products updated',
  '\u001b[32m✓\u001b[0m 9 products added',
  '\u001b[33m!\u001b[0m 3 rows have no price',
  '\u001b[31m✗\u001b[0m Row 57: the SKU is already used',
].join('\n');

export default function TerminalBasic() {
  return <Terminal className="w-full max-w-md" title="nordlund import supplier.csv" output={output} exitCode={1} />;
}
