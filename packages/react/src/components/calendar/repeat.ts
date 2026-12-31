'use client';

import { createContext } from 'react';

/**
 * Called when the day or range that is already chosen is chosen again. The value
 * does not change then, but a picker around the calendar still has to close.
 */
export const CalendarRepeatContext = createContext<(() => void) | null>(null);
