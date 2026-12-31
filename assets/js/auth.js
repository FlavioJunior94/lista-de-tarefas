import { auth } from './firebase.js';
import { iniciarSincronizacao, pararSincronizacao } from './tarefas.js';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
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

document.getElementById('login-google').addEventListener('click', function () {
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
  barraUsuario.appendChild(nome);
  barraUsuario.appendChild(botao);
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
