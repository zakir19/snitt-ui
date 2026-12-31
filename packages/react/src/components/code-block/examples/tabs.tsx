import { CodeBlockTabs } from '@snitt-ui/react/code-block';

export default function CodeBlockPackageManagers() {
  return (
    <CodeBlockTabs
      label="Package manager"
      items={['pnpm add', 'npm install', 'yarn add', 'bun add'].map((command) => ({
        value: command,
        label: command.split(' ')[0] ?? command,
        code: `${command} @snitt-ui/react`,
      }))}
    />
  );
}
