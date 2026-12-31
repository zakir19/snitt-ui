import { Prose } from '@snitt-ui/react/prose';

export default function ProseTable() {
  return (
    <Prose className="max-w-prose">
      <h3>Jumper sizes</h3>
      <table>
        <thead>
          <tr>
            <th>Size</th>
            <th>Chest</th>
            <th>Sleeve</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>S</td>
            <td>96 cm</td>
            <td>63 cm</td>
          </tr>
          <tr>
            <td>M</td>
            <td>104 cm</td>
            <td>65 cm</td>
          </tr>
          <tr>
            <td>L</td>
            <td>112 cm</td>
            <td>67 cm</td>
          </tr>
        </tbody>
      </table>
      <p>To fetch the same table from the shop’s feed:</p>
      <pre>
        <code>{`const sizes = await fetch('/api/sizes?type=jumper');`}</code>
      </pre>
    </Prose>
  );
}
