import './style.css';
import raw from './data/controls.nist-sp800-82r3.v1.json';
import { validateControlSet } from './controlSet';
import { getBrowserStorage } from './storage';
import { mountApp } from './ui';
import { isFramed, renderFramedNotice } from './frame';

// To move to SP 800-82 Rev. 4 later: add its data file and change this import.
const root = document.getElementById('app');
if (root && isFramed(window)) {
  // Clickjacking defence: never render the app inside someone else's page.
  renderFramedNotice(root, window.location.href);
} else if (root) {
  mountApp(root, { controlSet: validateControlSet(raw), storage: getBrowserStorage() });
}
