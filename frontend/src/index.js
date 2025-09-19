import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.js';

// Get the root div from our HTML file
const root = ReactDOM.createRoot(document.getElementById('root'));

// Tell React to render our App component inside the root div
root.render(<App />);