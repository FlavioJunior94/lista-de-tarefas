import { db } from './firebase.js';
import { doc, getDoc, setDoc, onSnapshot } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';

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

async function enviarParaNuvem(tarefas) {
  if (!usuarioAtual) return;
  const json = JSON.stringify(tarefas);
  if (json === ultimoJsonEnviado) return;
  ultimoJsonEnviado = json;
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
  if (pararDeOuvir) pararDeOuvir();
  const referencia = doc(db, 'users', usuario.uid);
  try {
    const documento = await getDoc(referencia);
    const daNuvem = documento.exists() ? documento.data().tarefas : null;
    if ((!daNuvem || daNuvem.length === 0) && tarefasLocais().length > 0) {
      await enviarParaNuvem(tarefasLocais());
    } else if (daNuvem) {
      ultimoJsonEnviado = JSON.stringify(daNuvem);
      if (window.receberTarefasDaNuvem) window.receberTarefasDaNuvem(daNuvem);
    }
  } catch (e) {
  }
  pararDeOuvir = onSnapshot(referencia, function (documento) {
    if (!documento.exists()) return;
    const daNuvem = documento.data().tarefas || [];
    const json = JSON.stringify(daNuvem);
    if (json === ultimoJsonEnviado) return;
    if (json === JSON.stringify(tarefasLocais())) return;
    ultimoJsonEnviado = json;
    if (window.receberTarefasDaNuvem) window.receberTarefasDaNuvem(daNuvem);
  }, function () {
  });
}

export function pararSincronizacao() {
  usuarioAtual = null;
  ultimoJsonEnviado = '';
  if (pararDeOuvir) pararDeOuvir();
  pararDeOuvir = null;
}
