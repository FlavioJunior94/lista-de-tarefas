import { auth } from './firebase.js';
import { iniciarSincronizacao, pararSincronizacao, apagarTarefasDaNuvem, restaurarTarefasNaNuvem } from './tarefas.js';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  deleteUser,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';

const telaLogin = document.getElementById('tela-login');
const campoEmail = document.getElementById('login-email');
const campoSenha = document.getElementById('login-senha');
const caixaErro = document.getElementById('login-erro');
const barraUsuario = document.getElementById('barra-usuario');
const botoes = telaLogin.querySelectorAll('button');

function mostrarErro(mensagem) {
  caixaErro.textContent = mensagem;
  caixaErro.style.display = 'block';
}

function limparErro() {
  caixaErro.textContent = '';
  caixaErro.style.display = 'none';
}

function travarBotoes(travado) {
  botoes.forEach(function (botao) { botao.disabled = travado; });
}

function mensagemAmigavel(erro) {
  const codigo = erro && erro.code ? erro.code : '';
  if (codigo === 'auth/invalid-email') return 'Esse e-mail não parece válido. Confira e tente de novo.';
  if (codigo === 'auth/user-not-found' || codigo === 'auth/wrong-password' || codigo === 'auth/invalid-credential') return 'E-mail ou senha incorretos. Se ainda não tem conta, toque em Criar conta.';
  if (codigo === 'auth/email-already-in-use') return 'Esse e-mail já tem conta. Toque em Entrar.';
  if (codigo === 'auth/weak-password') return 'A senha precisa ter pelo menos 6 caracteres.';
  if (codigo === 'auth/popup-closed-by-user' || codigo === 'auth/cancelled-popup-request') return 'A janela do Google foi fechada antes de concluir. Tente de novo.';
  if (codigo === 'auth/popup-blocked' || codigo === 'auth/operation-not-supported-in-this-environment') return 'O login com Google não abriu neste aparelho. Use e-mail e senha.';
  if (codigo === 'auth/network-request-failed') return 'Sem conexão com a internet. Confira a rede e tente de novo.';
  if (codigo === 'auth/too-many-requests') return 'Muitas tentativas seguidas. Espere um pouco e tente de novo.';
  return 'Não foi possível entrar agora. Tente de novo em instantes.';
}

function dadosDoFormulario() {
  const email = campoEmail.value.trim();
  const senha = campoSenha.value;
  if (!email || !senha) {
    mostrarErro('Preencha o e-mail e a senha.');
    return null;
  }
  return { email: email, senha: senha };
}

async function tentar(acao) {
  limparErro();
  travarBotoes(true);
  try {
    await acao();
  } catch (erro) {
    mostrarErro(mensagemAmigavel(erro));
  } finally {
    travarBotoes(false);
  }
}

function estaNoAplicativo() {
  return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
}

document.getElementById('login-google').addEventListener('click', function () {
  if (estaNoAplicativo()) {
    mostrarErro('No aplicativo, o login é com e-mail e senha. O login com Google funciona na versão web.');
    campoEmail.focus();
    return;
  }
  tentar(function () {
    return signInWithPopup(auth, new GoogleAuthProvider());
  });
});

document.getElementById('login-entrar').addEventListener('click', function () {
  const dados = dadosDoFormulario();
  if (!dados) return;
  tentar(function () {
    return signInWithEmailAndPassword(auth, dados.email, dados.senha);
  });
});

document.getElementById('login-criar').addEventListener('click', function () {
  const dados = dadosDoFormulario();
  if (!dados) return;
  tentar(function () {
    return createUserWithEmailAndPassword(auth, dados.email, dados.senha);
  });
});

document.getElementById('login-sem-login').addEventListener('click', function () {
  localStorage.setItem('usar-sem-login', 'sim');
  telaLogin.classList.add('oculta');
  mostrarBarraDeslogado();
});

function mostrarBarraDeslogado() {
  barraUsuario.innerHTML = '';
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.textContent = 'Entrar';
  botao.addEventListener('click', function () {
    limparErro();
    telaLogin.classList.remove('oculta');
  });
  barraUsuario.appendChild(botao);
}

function loginRecente(usuario) {
  const ultimoLogin = Date.parse(usuario.metadata.lastSignInTime);
  if (!ultimoLogin) return true;
  return Date.now() - ultimoLogin < 5 * 60 * 1000;
}

async function excluirConta(usuario, botao) {
  const confirmou = window.confirm('Excluir sua conta?\n\nIsso apaga sua conta e todas as suas tarefas da nuvem, sem volta.');
  if (!confirmou) return;
  if (!loginRecente(usuario)) {
    window.alert('Para excluir a conta, é preciso ter entrado há pouco. Saia da conta, entre de novo e toque em Excluir conta outra vez. Nada foi apagado.');
    return;
  }
  botao.disabled = true;
  botao.textContent = 'Excluindo...';
  pararSincronizacao();
  let copia = null;
  try {
    copia = await apagarTarefasDaNuvem(usuario);
    await deleteUser(usuario);
  } catch (erro) {
    let restaurou = true;
    try {
      await restaurarTarefasNaNuvem(usuario, copia);
    } catch (e) {
      restaurou = false;
    }
    iniciarSincronizacao(usuario);
    botao.disabled = false;
    botao.textContent = 'Excluir conta';
    if (!restaurou) {
      window.alert('Não foi possível excluir a conta e também não foi possível restaurar suas tarefas na nuvem. Elas continuam neste aparelho.');
    } else if (erro && erro.code === 'auth/requires-recent-login') {
      window.alert('Para excluir a conta, é preciso ter entrado há pouco. Saia da conta, entre de novo e toque em Excluir conta outra vez. Nada foi apagado.');
    } else {
      window.alert('Não foi possível excluir a conta agora. Nada foi apagado. Tente de novo em instantes.');
    }
    return;
  }
  if (window.receberTarefasDaNuvem) window.receberTarefasDaNuvem([]);
  localStorage.removeItem('tasks');
  localStorage.removeItem('tasksOwner');
  localStorage.removeItem('usar-sem-login');
  telaLogin.classList.remove('oculta');
  window.alert('Conta excluída.');
}

function mostrarBarraLogado(usuario) {
  barraUsuario.innerHTML = '';
  const nome = document.createElement('span');
  nome.textContent = usuario.displayName || usuario.email || '';
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.textContent = 'Sair';
  botao.addEventListener('click', function () {
    signOut(auth);
  });
  const botaoExcluir = document.createElement('button');
  botaoExcluir.type = 'button';
  botaoExcluir.className = 'botao-excluir-conta';
  botaoExcluir.textContent = 'Excluir conta';
  botaoExcluir.addEventListener('click', function () {
    excluirConta(usuario, botaoExcluir);
  });
  barraUsuario.appendChild(nome);
  barraUsuario.appendChild(botao);
  barraUsuario.appendChild(botaoExcluir);
}

onAuthStateChanged(auth, function (usuario) {
  if (usuario) {
    localStorage.removeItem('usar-sem-login');
    telaLogin.classList.add('oculta');
    mostrarBarraLogado(usuario);
    iniciarSincronizacao(usuario);
  } else {
    pararSincronizacao();
    mostrarBarraDeslogado();
    if (localStorage.getItem('usar-sem-login') !== 'sim') {
      telaLogin.classList.remove('oculta');
    }
  }
});
