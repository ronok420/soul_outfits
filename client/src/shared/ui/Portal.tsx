import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
export const Portal = ({ children }: { children: ReactNode }) => createPortal(children, document.body);
