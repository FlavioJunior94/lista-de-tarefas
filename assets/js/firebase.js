import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyBueqzLwUwti8VlmdY5OdXhNW2Krv0kVdg',
  authDomain: 'lista-de-tarefas-f749c.firebaseapp.com',
  projectId: 'lista-de-tarefas-f749c',
  storageBucket: 'lista-de-tarefas-f749c.firebasestorage.app',
  messagingSenderId: '270917082670',
  appId: '1:270917082670:web:c6382dc3833fcc479a09bf'
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
