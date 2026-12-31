import { Prose } from '@snitt-ui/react/prose';

export default function ProseArticle() {
  return (
    <Prose className="max-w-prose">
      <h2>Washing wool</h2>
      <p>
        Wool mostly needs <strong>air</strong>, not water. Hang a jumper outside for a night before you decide to wash it.
        Our <a href="#care">care guide</a> covers the rest.
      </p>
      <h3>When you do wash it</h3>
      <ol>
        <li>Turn it inside out.</li>
        <li>
          Use the wool cycle at <code>30 °C</code>.
        </li>
        <li>Dry it flat, away from the radiator.</li>
      </ol>
      <blockquote>
        <p>A felted jumper cannot be saved. It makes a very good hat, though.</p>
      </blockquote>
      <details>
        <summary>What about stains?</summary>
        <p>Dab them with cold water at once. Rubbing works the stain into the fibres.</p>
      </details>
    </Prose>
  );
}
