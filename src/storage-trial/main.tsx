import { render } from 'preact';
import '../style.css';
import { Trial } from './trial';

const root = document.getElementById('app');
if (!root) throw new Error('missing #app element');
render(<Trial />, root);
