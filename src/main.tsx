import { render } from 'preact';
import { App } from './app';
import './style.css';
import { keepUpToDate } from './update';

const root = document.getElementById('app');
if (!root) throw new Error('missing #app element');
keepUpToDate();
render(<App />, root);
