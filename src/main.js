import './style.css';
import { createStore } from './store.js';
import { mountApp } from './app.js';

const app = document.querySelector('#app');
mountApp(app, createStore());
app.querySelector('.version').textContent = `v${__APP_VERSION__}`;
