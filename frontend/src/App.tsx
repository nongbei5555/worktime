import { useEffect } from 'react';
import legacyMarkup from './legacy/legacy.html?raw';
import './legacy/legacy.css';

function getBodyMarkup() {
  // The source file is a body fragment extracted from the original frontend.
  return legacyMarkup;
}

export default function App() {
  useEffect(() => {
    // Load the existing imperative app only after React inserted its markup.
    // This compatibility bridge keeps the original UI and localStorage behavior
    // intact while the code is migrated to React components in later steps.
    void import('./legacy/legacy.js');
    void import('./legacy/auth.js');
  }, []);

  return <main dangerouslySetInnerHTML={{ __html: getBodyMarkup() }} />;
}

export {};