import './App.css';
import '@cloud-editor-mono/ui-components/public/index.scss';
import '@cloud-editor-mono/ui-components/public/al-tokens.scss';

import AppLab from '@cloud-editor-mono/core-ui/app-lab';
import { ReactElement } from 'react';

import { injectDependencies } from './dependencies';

//Sets dependencies for the app before the app is rendered
injectDependencies();

function App(): ReactElement {
  return <AppLab />;
}

export default App;
