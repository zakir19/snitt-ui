import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { TextMorph } from '@snitt-ui/react/text-morph';

export default function TextMorphBasic() {
  const [following, setFollowing] = useState(false);
  return (
    <Button
      size="lg"
      variant={following ? 'secondary' : 'default'}
      aria-pressed={following}
      onClick={() => setFollowing(!following)}
    >
      <TextMorph>{following ? 'Following' : 'Follow'}</TextMorph>
    </Button>
  );
}
