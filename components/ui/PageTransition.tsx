// Animates a screen when the user moves to another one. It must be the outermost element of the page.

import { ViewTransition } from 'react';

/** Put these on links that open something, or go back from it. Other links fade. */
export const FORWARD = ['nav-forward'];
export const BACK = ['nav-back'];

const animation = { 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'page-fade' };

export function PageTransition({ children }: { children: React.ReactNode }) {
    return (
        <ViewTransition enter={animation} exit={animation} default="none">
            <div className="min-h-dvh print:min-h-0">{children}</div>
        </ViewTransition>
    );
}
