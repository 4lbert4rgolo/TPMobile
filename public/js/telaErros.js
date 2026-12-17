// Menu > Erros recentes (v3.29): o que deu errado nos celulares, para o administrador.
// Os registros chegam por erros.js; o script do Google apaga os de mais de 30 dias.

import { $, esc, estado, tentar } from './nucleo.js';
import { nomeDia, dataCurta, toISO } from './escala.js';
import { registrar } from './telaAuditoria.js';

const ORIGENS = { erro: 'Erro no app', promessa: 'Falha ao carregar', acao: 'Ação que falhou', avisos: 'Avisos no celular' };

/** "Chrome no Android", "Safari no iPhone"... (só para ajudar a reconhecer o aparelho). */
export function resumoNavegador(ua = '') {
  const sistema = /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'aparelho';
  const nav = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'navegador';
  return `${nav} no ${sistema}`;
}

function hora(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const dia = toISO(d); // "AAAA-MM-DD" no horário do aparelho
  return `${nomeDia(dia)} ${dataCurta(dia)} às ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export async function renderErros() {
  const c = $('#conteudo');
  c.innerHTML = '<p class="text-slate-500 p-4">Carregando…</p>';
  let erros = [];
  try {
    erros = await estado.backend.listarErros({ limite: 100 });
  } catch (e) {
    console.error(e);
    c.innerHTML = '<p class="text-red-700 p-4">Não foi possível carregar os erros. Verifique a internet e tente de novo.</p>';
    return;
  }
  estado.errosVistos = erros.map((e) => e.id);
  c.innerHTML = `
    <h2 class="text-xl font-bold mb-1">Erros recentes</h2>
    <p class="text-sm text-slate-600 mb-4">
      O que deu errado no celular ou computador de quem usa o app (os últimos 100). Ajuda a corrigir problemas
      sem depender de alguém avisar no grupo. Registros com mais de 30 dias são apagados sozinhos.
      Falta de internet não aparece aqui.
    </p>
    ${erros.length ? `
      <div class="flex flex-wrap gap-2 mb-3">
        <button class="bg-slate-100 text-slate-700 rounded-lg px-3 py-2 text-sm font-semibold" data-acao="apagar-erros">Apagar estes ${erros.length} registro(s)</button>
      </div>
      <ul class="bg-white rounded-xl border divide-y">
        ${erros.map((e) => `
          <li class="p-3">
            <p class="text-sm text-slate-500">${esc(hora(e.criadoEm))} · ${esc(ORIGENS[e.origem] || e.origem || 'Erro')}${e.tela ? ` · tela ${esc(e.tela)}` : ''}</p>
            <p class="font-semibold quebra-texto">${esc(e.mensagem)}</p>
            <p class="text-sm text-slate-600">${esc(e.nome || 'Sem nome')} · ${esc(resumoNavegador(e.navegador))}${e.versao ? ` · ${esc(e.versao)}` : ''}</p>
            ${e.pilha ? `<details class="mt-1"><summary class="text-sm text-blue-700 cursor-pointer">Detalhes técnicos</summary>
              <pre class="pilha-erro text-xs bg-slate-100 rounded-lg p-2 mt-1">${esc(e.pilha)}</pre></details>` : ''}
          </li>`).join('')}
      </ul>` : '<div class="bg-green-50 text-green-800 rounded-xl p-4">Nenhum erro registrado. 👍</div>'}`;
}

export async function apagarErros() {
  const ids = estado.errosVistos || [];
  if (!ids.length || !confirm(`Apagar os ${ids.length} registro(s) de erro desta lista?`)) return;
  const ok = await tentar(() => estado.backend.apagarErros(ids), 'Registros de erro apagados.');
  if (ok) {
    registrar({ area: 'dados', acao: 'Apagou registros de erro', detalhe: `${ids.length} registro(s)` });
    renderErros();
  }
}
