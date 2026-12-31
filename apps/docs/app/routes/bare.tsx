import '@fontsource-variable/jetbrains-mono';
import '../app.css';
import { ThemeProvider } from '@snitt-ui/react/theme-provider';
import { Toaster } from '@snitt-ui/react/toast';
import { TooltipProvider } from '@snitt-ui/react/tooltip';
import { Outlet } from 'react-router';
import { useDials } from '../lib/theme-dials.ts';

/** For a block, which fills the window by itself. */
export default function Bare() {
  useDials();
  return (
    <ThemeProvider>
      <TooltipProvider>
        <Outlet />
        <Toaster />
      </TooltipProvider>
    </ThemeProvider>
  );
}
