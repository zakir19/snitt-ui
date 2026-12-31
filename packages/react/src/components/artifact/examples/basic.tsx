import { Artifact } from '@snitt-ui/react/artifact';

const page = `<style>
  body { margin: 0; padding: 24px; font: 15px/1.5 system-ui, sans-serif; }
  h1 { margin: 0 0 4px; font-size: 22px; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  td { padding: 8px 0; border-bottom: 1px solid silver; }
  td + td { text-align: right; }
</style>
<h1>Packing slip 1048</h1>
<p>Aksel Berg, Storgatan 4, 831 30 Östersund</p>
<table>
  <tr><td>Fjäll shell jacket, M, moss</td><td>1</td></tr>
  <tr><td>Hiking socks, 42</td><td>2</td></tr>
  <tr><td>Wool hat, slate</td><td>1</td></tr>
</table>`;

export default function ArtifactBasic() {
  return (
    <div className="h-96 w-full max-w-xl">
      <Artifact title="Packing slip 1048" language="html" content={page} />
    </div>
  );
}
