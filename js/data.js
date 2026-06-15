/* ===========================================================
   CIRETRAN / DETRAN-PA — Dados mockados
   Tudo aqui é fictício, gerado para fins de protótipo.
   =========================================================== */
(function (global) {
  "use strict";

  const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

  // PRNG determinístico (seed) para dados estáveis entre renders
  function mulberry(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rnd = mulberry(20260615);
  function r(min, max) { return Math.floor(rnd() * (max - min + 1)) + min; }
  function series(n, min, max, trend = 1) {
    const out = []; let base = r(min, max);
    for (let i = 0; i < n; i++) {
      base += Math.floor((rnd() - 0.45) * (max - min) * 0.18) + trend * 4;
      base = Math.max(min, Math.min(max, base));
      out.push(base);
    }
    return out;
  }

  // ---------- Municípios do Oeste do Pará ----------
  const MUNICIPIOS = [
    { nome: "Santarém",          lat: -2.4431, lng: -54.7083, pop: 308000 },
    { nome: "Belterra",          lat: -2.6361, lng: -54.9369, pop: 17000 },
    { nome: "Mojuí dos Campos",  lat: -2.6839, lng: -54.6433, pop: 16000 },
    { nome: "Alenquer",          lat: -1.9417, lng: -54.7383, pop: 56000 },
    { nome: "Monte Alegre",      lat: -2.0078, lng: -54.0689, pop: 55000 },
    { nome: "Óbidos",            lat: -1.9075, lng: -55.5181, pop: 50000 },
    { nome: "Oriximiná",         lat: -1.7656, lng: -55.8661, pop: 72000 },
    { nome: "Juruti",            lat: -2.1522, lng: -56.0922, pop: 60000 },
    { nome: "Faro",              lat: -2.1697, lng: -56.7378, pop: 13000 },
    { nome: "Terra Santa",       lat: -2.1047, lng: -56.4869, pop: 20000 },
    { nome: "Curuá",             lat: -1.8869, lng: -55.1456, pop: 14000 },
    { nome: "Prainha",           lat: -1.7989, lng: -53.4794, pop: 31000 },
  ].map((m) => {
    const fator = m.pop / 308000;
    return {
      ...m,
      cnhs: Math.round(r(800, 5200) * (0.4 + fator)),
      licenciamentos: Math.round(r(1200, 9000) * (0.4 + fator)),
      infracoes: Math.round(r(300, 3800) * (0.4 + fator)),
      atendimentos: Math.round(r(2000, 14000) * (0.4 + fator)),
      arrecadacao: Math.round(r(180000, 2400000) * (0.4 + fator)),
    };
  });

  const SERVIDORES = [
    { nome: "Ana Beatriz Coelho",   setor: "Habilitação", perfil: "Servidor" },
    { nome: "Carlos Eduardo Lima",  setor: "Veículos",    perfil: "Servidor" },
    { nome: "Mariana Tavares",      setor: "Vistoria",    perfil: "Servidor" },
    { nome: "Roberto Nunes",        setor: "Atendimento", perfil: "Servidor" },
    { nome: "Patrícia Gomes",       setor: "Habilitação", perfil: "Coordenador" },
    { nome: "Fernando Aguiar",      setor: "Veículos",    perfil: "Servidor" },
    { nome: "Juliana Castro",       setor: "Financeiro",  perfil: "Coordenador" },
    { nome: "Marcelo Reis",         setor: "Vistoria",    perfil: "Servidor" },
    { nome: "Tatiane Moraes",       setor: "Atendimento", perfil: "Servidor" },
    { nome: "Diego Albuquerque",    setor: "Habilitação", perfil: "Servidor" },
  ].map((s) => ({
    ...s,
    atendimentos: r(180, 640),
    processos: r(90, 380),
    tempoMedio: r(6, 22),
    produtividade: r(72, 98),
  })).sort((a, b) => b.atendimentos - a.atendimentos);

  // ---------- Dashboard executivo ----------
  const dashboard = {
    cards: {
      atendDia:   { valor: 1287,  trend: +8.4,  label: "Atendimentos hoje" },
      atendMes:   { valor: 28934, trend: +5.1,  label: "Atendimentos no mês" },
      cnhs:       { valor: 4612,  trend: +12.3, label: "CNHs emitidas (mês)" },
      veiculos:   { valor: 9874,  trend: +3.7,  label: "Veículos licenciados (mês)" },
      vistorias:  { valor: 2156,  trend: -2.2,  label: "Vistorias realizadas (mês)" },
      arrecDia:   { valor: 412800,  trend: +6.9, label: "Arrecadação hoje (R$)" },
      arrecMes:   { valor: 9847200, trend: +4.4, label: "Arrecadação no mês (R$)" },
      pendentes:  { valor: 342,   trend: +1.8,  label: "Processos pendentes" },
    },
    evolucaoAtend: { labels: MESES, data: series(12, 18000, 31000, 1) },
    evolucaoArrec: { labels: MESES, data: series(12, 6500000, 10200000, 1).map((v) => v) },
    comparativoAnual: {
      labels: MESES,
      ano2025: series(12, 16000, 27000, 1),
      ano2026: series(12, 18000, 31000, 1),
    },
    servicosTop: {
      labels: ["Licenciamento", "Renovação CNH", "Transferência", "1ª Habilitação", "2ª Via CNH", "Vistoria", "Mudança Categoria"],
      data: [9874, 3120, 2880, 1492, 1340, 2156, 760],
    },
  };

  // ---------- Habilitação ----------
  const habilitacao = {
    cards: {
      primeira:   { valor: 1492, label: "1ª Habilitação", trend: +9.1 },
      renovacao:  { valor: 3120, label: "Renovação", trend: +4.2 },
      segundaVia: { valor: 1340, label: "2ª Via", trend: +2.0 },
      mudancaCat: { valor: 760,  label: "Mudança de Categoria", trend: -1.4 },
      ppd:        { valor: 188,  label: "PPD", trend: +6.7 },
      definitiva: { valor: 2740, label: "CNH Definitiva", trend: +3.3 },
    },
    exames: {
      medico:       { aprov: 4210, reprov: 402 },
      psicologico:  { aprov: 3980, reprov: 320 },
      teorico:      { aprov: 2870, reprov: 1110 },
      pratico:      { aprov: 1990, reprov: 1240 },
    },
    evolucaoExames: {
      labels: MESES,
      aprovados: series(12, 2200, 4200, 1),
      reprovados: series(12, 600, 1400, 0),
    },
    rankingCategoria: {
      labels: ["A (moto)", "B (carro)", "AB", "C (caminhão)", "D (ônibus)", "E (carreta)"],
      data: [3120, 4890, 2210, 940, 410, 360],
    },
  };

  // ---------- Veículos ----------
  const veiculos = {
    cards: {
      emplacamento: { valor: 2240, label: "1º Emplacamento", trend: +7.8 },
      transferencia:{ valor: 2880, label: "Transferência", trend: +3.1 },
      baixa:        { valor: 540,  label: "Baixa", trend: -4.0 },
      alteracao:    { valor: 690,  label: "Alteração de Característica", trend: +1.2 },
    },
    evolucao: { labels: MESES, data: series(12, 6500, 10500, 1) },
    porCategoria: { labels: ["Automóvel", "Motocicleta", "Caminhão", "Ônibus", "Reboque", "Outros"], data: [5120, 3380, 640, 180, 320, 234] },
    porMunicipio: MUNICIPIOS.map((m) => ({ nome: m.nome, valor: m.licenciamentos })).sort((a, b) => b.valor - a.valor),
  };

  // ---------- Vistoria ----------
  const vistoria = {
    cards: {
      realizadas: { valor: 2156, label: "Vistorias realizadas", trend: +2.0 },
      aprovadas:  { valor: 1712, label: "Aprovadas", trend: +3.4 },
      reprovadas: { valor: 444,  label: "Reprovadas", trend: -1.1 },
      pendentes:  { valor: 96,   label: "Pendentes", trend: +5.0 },
    },
    motivosReprovacao: { labels: ["Pneus", "Iluminação", "Documentação", "Equip. obrigatórios", "Chassi/Motor", "Emissões"], data: [128, 96, 84, 70, 38, 28] },
    porVistoriador: [
      { nome: "Mariana Tavares", realizadas: 612, aprov: 504, reprov: 108 },
      { nome: "Marcelo Reis",    realizadas: 540, aprov: 442, reprov: 98 },
      { nome: "Sérgio Pantoja",  realizadas: 498, aprov: 410, reprov: 88 },
      { nome: "Letícia Farias",  realizadas: 506, aprov: 356, reprov: 150 },
    ],
    pendentesList: [
      { protocolo: "VST-2026-04821", placa: "QPA1B23", municipio: "Santarém", prazo: "Hoje", status: "bad" },
      { protocolo: "VST-2026-04822", placa: "QPB5C67", municipio: "Óbidos", prazo: "1 dia", status: "warn" },
      { protocolo: "VST-2026-04825", placa: "QPC8D90", municipio: "Oriximiná", prazo: "2 dias", status: "warn" },
      { protocolo: "VST-2026-04830", placa: "QPD2E45", municipio: "Alenquer", prazo: "3 dias", status: "ok" },
      { protocolo: "VST-2026-04833", placa: "QPE7F12", municipio: "Juruti", prazo: "4 dias", status: "ok" },
    ],
  };

  // ---------- Financeiro ----------
  const financeiro = {
    cards: {
      dia:  { valor: 412800,   label: "Receita do dia", trend: +6.9 },
      mes:  { valor: 9847200,  label: "Receita do mês", trend: +4.4 },
      ano:  { valor: 102340000,label: "Receita do ano", trend: +7.2 },
      meta: { valor: 92,       label: "Meta atingida (%)", trend: +2.1 },
    },
    porOrigem: { labels: ["Habilitação", "Veículos", "Infrações", "Vistorias"], data: [3120000, 4280000, 1680000, 767200] },
    receitaPeriodo: { labels: MESES, data: series(12, 6500000, 10200000, 1) },
    metaRealizado: {
      labels: MESES,
      meta: MESES.map(() => 9000000),
      realizado: series(12, 6500000, 10200000, 1),
    },
    porServico: [
      { servico: "Licenciamento anual", valor: 4280000, pct: 43 },
      { servico: "Renovação de CNH", valor: 1980000, pct: 20 },
      { servico: "Multas / Infrações", valor: 1680000, pct: 17 },
      { servico: "Vistoria veicular", valor: 767200, pct: 8 },
      { servico: "1ª Habilitação", valor: 690000, pct: 7 },
      { servico: "Outros serviços", valor: 450000, pct: 5 },
    ],
  };

  // ---------- IA / Alertas ----------
  const ia = {
    previsao: {
      labels: [...MESES.slice(3, 6), "Jul (prev.)", "Ago (prev.)", "Set (prev.)"],
      historico: [22800, 24100, 25600, null, null, null],
      previsto:  [null, null, 25600, 27200, 28900, 30100],
    },
    alertas: [
      { tipo: "crit", titulo: "Queda anormal de arrecadação — Óbidos", desc: "Arrecadação 23% abaixo da média das últimas 8 semanas. Recomenda-se verificar integração bancária da unidade.", meta: "Detectado há 2h • confiança 94%" },
      { tipo: "warn", titulo: "Aumento de fila — Santarém (Habilitação)", desc: "Tempo médio de espera atingiu 38 min, acima da meta de 25 min. Pico previsto entre 10h e 12h.", meta: "Detectado há 35min • confiança 88%" },
      { tipo: "info", titulo: "Demanda crescente de 2ª via de CNH", desc: "Tendência de alta de 14% projetada para o próximo mês na região Oeste.", meta: "Modelo preditivo • confiança 81%" },
      { tipo: "ok", titulo: "Meta mensal de vistorias projetada", desc: "Com o ritmo atual, a meta de vistorias do mês será atingida 4 dias antes do prazo.", meta: "Atualizado hoje • confiança 90%" },
    ],
    sugestoes: [
      "Remanejar 2 servidores para o setor de Habilitação de Santarém entre 10h e 12h.",
      "Abrir mutirão de vistorias em Juruti para reduzir 96 processos pendentes.",
      "Revisar conciliação bancária da unidade de Óbidos nas últimas 2 semanas.",
    ],
    timeline: [
      { tipo: "crit", time: "Hoje 08:12", titulo: "Queda de arrecadação detectada", desc: "Óbidos — variação de -23%" },
      { tipo: "warn", time: "Hoje 07:40", titulo: "Fila acima da meta", desc: "Santarém — Habilitação" },
      { tipo: "ok",   time: "Ontem 17:05", titulo: "Pico de atendimento absorvido", desc: "Santarém — sem espera acima da meta" },
      { tipo: "info", time: "Ontem 09:20", titulo: "Novo padrão de demanda identificado", desc: "Aumento de transferências em Oriximiná" },
      { tipo: "warn", time: "2 dias atrás", titulo: "Reprovações em vistoria acima do normal", desc: "Causa principal: iluminação" },
    ],
  };

  // ---------- Notificações ----------
  const notificacoes = [
    { tipo: "crit", titulo: "Alerta de IA: queda de arrecadação em Óbidos", time: "há 2h", lida: false },
    { tipo: "warn", titulo: "Fila acima da meta em Santarém", time: "há 35min", lida: false },
    { tipo: "info", titulo: "Relatório mensal de junho disponível", time: "há 3h", lida: false },
    { tipo: "ok",   titulo: "Backup automático concluído com sucesso", time: "há 6h", lida: true },
    { tipo: "info", titulo: "Meta de vistorias 92% atingida", time: "ontem", lida: true },
  ];

  // ---------- Relatórios gerados (histórico) ----------
  const relatorios = [
    { nome: "Relatório Mensal — Maio/2026", tipo: "Mensal", formato: "PDF", data: "02/06/2026", usuario: "Juliana Castro" },
    { nome: "Arrecadação por Município — Q2", tipo: "Customizado", formato: "Excel", data: "10/06/2026", usuario: "Patrícia Gomes" },
    { nome: "Produtividade Servidores — Semana 23", tipo: "Semanal", formato: "PDF", data: "12/06/2026", usuario: "Diretor Geral" },
    { nome: "CNHs emitidas — Habilitação", tipo: "Customizado", formato: "CSV", data: "14/06/2026", usuario: "Ana Beatriz Coelho" },
  ];

  // ---------- Usuários (gestão) ----------
  const usuarios = [
    { nome: "Diretor Geral", email: "diretor@ciretran.pa.gov.br", perfil: "Diretor", ultimo: "15/06/2026 08:02", ativo: true },
    { nome: "Patrícia Gomes", email: "patricia.gomes@ciretran.pa.gov.br", perfil: "Coordenador", ultimo: "15/06/2026 07:55", ativo: true },
    { nome: "Ana Beatriz Coelho", email: "ana.coelho@ciretran.pa.gov.br", perfil: "Servidor", ultimo: "14/06/2026 17:31", ativo: true },
    { nome: "Carlos Eduardo Lima", email: "carlos.lima@ciretran.pa.gov.br", perfil: "Servidor", ultimo: "13/06/2026 16:10", ativo: true },
    { nome: "Suporte TI", email: "ti@ciretran.pa.gov.br", perfil: "Administrador", ultimo: "15/06/2026 06:40", ativo: true },
    { nome: "Marcelo Reis", email: "marcelo.reis@ciretran.pa.gov.br", perfil: "Servidor", ultimo: "20/05/2026 14:22", ativo: false },
  ];

  // ---------- Logs de auditoria ----------
  const logs = [
    { time: "15/06/2026 08:02", usuario: "Diretor Geral", acao: "Login", modulo: "Autenticação", detalhe: "Acesso autorizado (perfil Diretor)" },
    { time: "15/06/2026 08:05", usuario: "Diretor Geral", acao: "Exportação", modulo: "Financeiro", detalhe: "Relatório PDF gerado" },
    { time: "15/06/2026 07:55", usuario: "Patrícia Gomes", acao: "Edição", modulo: "Usuários", detalhe: "Permissões de C. Lima alteradas" },
    { time: "14/06/2026 17:31", usuario: "Ana Beatriz Coelho", acao: "Login", modulo: "Autenticação", detalhe: "Acesso autorizado (perfil Servidor)" },
    { time: "14/06/2026 16:48", usuario: "Suporte TI", acao: "Backup", modulo: "Manutenção", detalhe: "Backup manual executado" },
    { time: "14/06/2026 11:20", usuario: "Carlos Eduardo Lima", acao: "Geração de relatório", modulo: "Veículos", detalhe: "Licenciamentos por município" },
  ];

  global.MOCK = {
    MESES, MUNICIPIOS, SERVIDORES,
    dashboard, habilitacao, veiculos, vistoria, financeiro, ia,
    notificacoes, relatorios, usuarios, logs,
    // helpers expostos
    _r: r,
  };
})(window);
