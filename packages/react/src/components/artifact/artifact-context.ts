'use client';

import { createContext } from 'react';

export interface ArtifactShell {
  /** Closes the panel the artifact sits in. */
  close: () => void;
  /** True when it fills the screen as a dialog, where its title has to name the dialog. */
  modal: boolean;
}

export const ArtifactContext = createContext<ArtifactShell | null>(null);
