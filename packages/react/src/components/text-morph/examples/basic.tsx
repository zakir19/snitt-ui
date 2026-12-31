import { useState } from 'react';
import { Button } from '@snitt/react/button';
import { TextMorph } from '@snitt/react/text-morph';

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
