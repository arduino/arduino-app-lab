import { RouterProvider } from '@tanstack/react-router';
import { ReactElement } from 'react';

import router from '../../../src/app-lab/router';

export { openAppFileInEditor } from '../../../src/app-lab/openAppFileInEditor';

const App = (): ReactElement => <RouterProvider router={router} />;

export default App;
