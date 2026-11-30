// Relatório de participação do mês (só o administrador).
// A conta fica em relatorioMes.js (testada); aqui só busca os dados, desenha e gera a planilha.

import { $, carregarExcel, ehAdmin, esc, estado, toast } from './nucleo.js';
import { mesesDisponiveis, nomeDoMes, planilhaDoRelatorio, relatorioDoMes } from './relatorioMes.js';
import { dataCurta } from './escala.js';
import { registrar } from './telaAuditoria.js';

/** Busca escalas e votos das enquetes publicadas (uma vez por abertura da tela). */
async function carregarDados() {
  const publicadas = estado.enquetes.filter((e) => e.status === 'publicada');
  const escalas = new Map();
  const votos = new Map();
  await Promise.all(publicadas.map(async (e) => {
    try {
      const [escala, lista] = await Promise.all([estado.backend.getEscala(e.id), estado.backend.listarVotos(e.id)]);
      escalas.set(e.id, escala);
      votos.set(e.id, lista);
    } catch (err) { console.error(err); }
  }));
  return { publicadas, escalas, votos };
}

export async function renderRelatorio() {
  const c = $('#conteudo');
  if (!ehAdmin()) { c.innerHTML = '<p class="text-slate-600">O relatório do mês é só para o administrador.</p>'; return; }
  const dados = await carregarDados();
  estado.relatorioDados = dados;
  const meses = mesesDisponiveis(dados.publicadas, dados.escalas);
  if (!meses.length) {
    c.innerHTML = '<h2 class="text-xl font-bold mb-2">Relatório do mês</h2><div class="bg-white rounded-xl border p-6 text-slate-600">Ainda não há escala publicada para fazer o relatório.</div>';
    return;
  }
  if (!meses.includes(estado.relatorioMes)) estado.relatorioMes = meses[0];
  const mes = estado.relatorioMes;
  const rel = relatorioDoMes({ enquetes: dados.publicadas, escalas: dados.escalas, votos: dados.votos, publicadores: estado.pubs, mes });
  estado.relatorioAtual = { rel, mes };
  const r = rel.resumo;
  const lista = (nomes) => nomes.map(esc).join(', ');

  c.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
      <h2 class="text-xl font-bold">Relatório do mês</h2>
      <button class="px-3 py-2 rounded-lg bg-blue-600 text-white font-semibold text-sm" data-acao="relatorio-excel">Baixar planilha (Excel)</button>
    </div>
    <p class="text-slate-600 mb-3">Quantas vezes cada um participou, nas escalas publicadas. Só o administrador vê esta tela.</p>
    <label class="rel-mes mb-4 text-sm font-semibold">Mês
      <select class="border rounded-lg p-2 ml-2 font-normal" data-acao="relatorio-mes">
        ${meses.map((m) => `<option value="${m}" ${m === mes ? 'selected' : ''}>${esc(nomeDoMes(m))}</option>`).join('')}
      </select>
    </label>

    <div class="grid sm:grid-cols-3 gap-3 mb-4">
      <div class="bg-white rounded-xl border p-4"><p class="rel-numero">${r.horariosComEquipe}</p><p class="text-sm text-slate-600">horários com equipe</p></div>
      <div class="bg-white rounded-xl border p-4"><p class="rel-numero">${r.participaram}</p><p class="text-sm text-slate-600">pessoas participaram</p></div>
      <div class="bg-white rounded-xl border p-4"><p class="rel-numero">${String(r.media).replace('.', ',')}</p><p class="text-sm text-slate-600">vezes por pessoa, em média</p></div>
    </div>
    ${r.marcaramSemEscala.length ? `<div class="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-3 text-sm text-amber-900"><strong>Marcaram que podiam, mas não foram escalados:</strong> ${lista(r.marcaramSemEscala)}</div>` : ''}
    ${r.semParticipar.length ? `<div class="bg-white border rounded-xl p-3 mb-4 text-sm text-slate-700"><strong>Não marcaram horário nem participaram:</strong> ${lista(r.semParticipar)}</div>` : ''}

    <div class="bg-white rounded-xl border overflow-x-auto">
      <table class="w-full text-sm">
        <thead class="bg-slate-100 text-left">
          <tr><th class="p-3">Publicador</th><th class="p-3 text-center">Vezes</th><th class="p-3 text-center">Dias</th>
          ${rel.pontos.map((p) => `<th class="p-3 text-center">${esc(p)}</th>`).join('')}
          <th class="p-3 text-center">Marcou</th><th class="p-3 text-center">Última vez</th></tr>
        </thead>
        <tbody>
          ${rel.linhas.map((l) => `<tr class="border-t ${l.vezes === 0 ? 'text-slate-500' : ''}">
            <td class="p-3 font-medium">${esc(l.nome)}${l.ativo ? '' : ' <span class="text-xs">(inativo)</span>'}</td>
            <td class="p-3 text-center font-bold">${l.vezes}</td>
            <td class="p-3 text-center">${l.dias}</td>
            ${rel.pontos.map((p) => `<td class="p-3 text-center">${l.porPonto[p] || 0}</td>`).join('')}
            <td class="p-3 text-center">${l.marcou}</td>
            <td class="p-3 text-center">${l.ultima ? esc(dataCurta(l.ultima)) : '—'}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <p class="text-xs text-slate-500 mt-2">"Marcou" = horários que a pessoa marcou como "posso" nos dias deste mês. Dados com mais de 3 meses são apagados, então o relatório só alcança os meses mais recentes.</p>`;
}

export async function baixarRelatorioExcel() {
  if (!ehAdmin() || !estado.relatorioAtual) return;
  if (!(await carregarExcel())) return toast('A biblioteca do Excel não carregou. Verifique a internet.', 'erro');
  const { rel, mes } = estado.relatorioAtual;
  const aba = planilhaDoRelatorio(rel, mes);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(aba.linhas);
  aba.estilos.forEach((linha, r) => linha.forEach((estilo, col) => {
    if (!estilo) return;
    const endereco = XLSX.utils.encode_cell({ r, c: col });
    if (!ws[endereco]) ws[endereco] = { t: 's', v: '' };
    ws[endereco].s = estilo;
  }));
  ws['!merges'] = aba.mesclar;
  ws['!cols'] = aba.larguras;
  XLSX.utils.book_append_sheet(wb, ws, aba.nome);
  XLSX.writeFile(wb, `Participação - ${nomeDoMes(mes)}.xlsx`);
  registrar({ area: 'dados', acao: 'Baixou o relatório do mês', alvo: nomeDoMes(mes) });
}
