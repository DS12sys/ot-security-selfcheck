// Starting point. Loads the styles, picks which screen to show and shows it.

// Order matters: later stylesheets build on earlier ones.
import './styles/base.css';
import './styles/header.css';
import './styles/toolbar.css';
import './styles/controls.css';
import './styles/footer.css';
import './styles/dialogs.css';
import './styles/wide-screens.css';
import './styles/reduced-motion.css';

import raw from './data/controls.nist-sp800-82r3.v1.json';
import { validateControlSet } from './data/controlSet';
import { getBrowserStorage } from './data/storage';
import { mountApp } from './pages/ChecklistPage';
import { isFramed, renderFramedNotice } from './pages/FramedPage';

// To move to SP 800-82 Rev. 4 later: add its data file and change this import.
const root = document.getElementById('app');
if (root && isFramed(window)) {
  // Clickjacking defence: never render the app inside someone else's page.
  renderFramedNotice(root, window.location.href);
} else if (root) {
  mountApp(root, { controlSet: validateControlSet(raw), storage: getBrowserStorage() });
}
