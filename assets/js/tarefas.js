import { db } from './firebase.js';
import { doc, getDoc, setDoc, deleteDoc, onSnapshot } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';

let usuarioAtual = null;
let pararDeOuvir = null;
let ultimoJsonEnviado = '';

function tarefasLocais() {
  try {
    return JSON.parse(localStorage.getItem('tasks')) || [];
  } catch (e) {
    return [];
  }
}

function donoDasTarefasLocais() {
  return localStorage.getItem('tasksOwner') || 'local';
}

function marcarDonoDasTarefasLocais(dono) {
  localStorage.setItem('tasksOwner', dono);
}

function tarefasLocaisPodemSubir() {
  const dono = donoDasTarefasLocais();
  return dono === 'local' || dono === usuarioAtual.uid;
}

function mostrarTarefasDaConta(tarefas) {
  marcarDonoDasTarefasLocais(usuarioAtual.uid);
  ultimoJsonEnviado = JSON.stringify(tarefas);
  if (window.receberTarefasDaNuvem) window.receberTarefasDaNuvem(tarefas);
}

async function enviarParaNuvem(tarefas) {
  if (!usuarioAtual) return;
  if (!tarefasLocaisPodemSubir()) return;
  const json = JSON.stringify(tarefas);
  if (json === ultimoJsonEnviado) return;
  ultimoJsonEnviado = json;
  marcarDonoDasTarefasLocais(usuarioAtual.uid);
  try {
    await setDoc(doc(db, 'users', usuarioAtual.uid), {
      tarefas: tarefas,
      atualizadoEm: Date.now()
    }, { merge: true });
  } catch (e) {
    ultimoJsonEnviado = '';
  }
}

window.salvarTarefasNaNuvem = function (tarefas) {
  enviarParaNuvem(tarefas);
};

export async function iniciarSincronizacao(usuario) {
  usuarioAtual = usuario;
  ultimoJsonEnviado = '';
  if (pararDeOuvir) pararDeOuvir();
  const referencia = doc(db, 'users', usuario.uid);
  try {
    const documento = await getDoc(referencia);
    const daNuvem = documento.exists() ? documento.data().tarefas : null;
    if (daNuvem && daNuvem.length > 0) {
      mostrarTarefasDaConta(daNuvem);
    } else if (tarefasLocais().length > 0 && tarefasLocaisPodemSubir()) {
      await enviarParaNuvem(tarefasLocais());
    } else {
      mostrarTarefasDaConta(daNuvem || []);
    }
  } catch (e) {
  }
  pararDeOuvir = onSnapshot(referencia, function (documento) {
    if (!usuarioAtual || usuarioAtual.uid !== usuario.uid) return;
    if (!documento.exists()) return;
    const daNuvem = documento.data().tarefas || [];
    const json = JSON.stringify(daNuvem);
    if (json === ultimoJsonEnviado) return;
    if (json === JSON.stringify(tarefasLocais()) && donoDasTarefasLocais() === usuario.uid) return;
    mostrarTarefasDaConta(daNuvem);
  }, function () {
  });
}

export async function apagarTarefasDaNuvem(usuario) {
  const referencia = doc(db, 'users', usuario.uid);
  const documento = await getDoc(referencia);
  const copia = documento.exists() ? documento.data() : null;
  await deleteDoc(referencia);
  return copia;
}

export async function restaurarTarefasNaNuvem(usuario, copia) {
  if (!copia) return;
  await setDoc(doc(db, 'users', usuario.uid), copia);
}

export function pararSincronizacao() {
  usuarioAtual = null;
  ultimoJsonEnviado = '';
  if (pararDeOuvir) pararDeOuvir();
  pararDeOuvir = null;
}
