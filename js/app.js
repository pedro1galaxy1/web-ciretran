/* ===========================================================
   CIRETRAN / DETRAN-PA — Aplicação (SPA, hash routing)
   =========================================================== */
(function () {
  "use strict";
  const M = window.MOCK, I = window.ICON;
  const $ = (s, r = document) => r.querySelector(s);
  const charts = {}; // registry para destruir antes de recriar
  let refreshTimer = null;

  /* ---------------- Helpers de formatação ---------------- */
  const nf = new Intl.NumberFormat("pt-BR");
  const cf = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
  const fmt = (n) => nf.format(Math.round(n));
  const brl = (n) => cf.format(n);
  const brlShort = (n) => n >= 1e6 ? "R$ " + (n / 1e6).toFixed(1).replace(".", ",") + "M" : n >= 1e3 ? "R$ " + (n / 1e3).toFixed(0) + "k" : brl(n);
  const trendHtml = (t) => `<span class="trend ${t >= 0 ? "up" : "down"}">${t >= 0 ? "▲" : "▼"} ${Math.abs(t).toFixed(1)}%</span>`;

  /* ---------------- Chart.js defaults ---------------- */
  const C = {
    azul: "#1565a8", azulC: "rgba(21,101,168,.15)",
    verde: "#16a085", verdeC: "rgba(22,160,133,.15)",
    amarelo: "#f4b400", vermelho: "#e74c3c", roxo: "#8e44ad", laranja: "#e67e22",
    palette: ["#1565a8", "#16a085", "#f4b400", "#e67e22", "#8e44ad", "#e74c3c", "#2ecc8f", "#0a3d62"],
    grid: "rgba(0,0,0,.06)",
  };
  function setupChartDefaults() {
    if (!window.Chart) return;
    Chart.defaults.font.family = '"Segoe UI", Roboto, system-ui, sans-serif';
    Chart.defaults.font.size = 12;
    Chart.defaults.color = "#7a8a9a";
    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.legend.labels.boxWidth = 8;
    Chart.defaults.plugins.legend.labels.padding = 14;
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.cornerRadius = 8;
    Chart.defaults.plugins.tooltip.backgroundColor = "rgba(6,42,78,.92)";
    Chart.defaults.maintainAspectRatio = false;
  }
  function mkChart(id, cfg) {
    const el = document.getElementById(id);
    if (!el) return;
    if (charts[id]) charts[id].destroy();
    charts[id] = new Chart(el, cfg);
  }
  function destroyCharts() { Object.keys(charts).forEach((k) => { charts[k].destroy(); delete charts[k]; }); }
  const axisMoney = { ticks: { callback: (v) => brlShort(v) }, grid: { color: C.grid } };
  const axisNum = { ticks: { callback: (v) => fmt(v) }, grid: { color: C.grid }, beginAtZero: true };
  const gridX = { grid: { display: false } };

  /* ---------------- Navegação ---------------- */
  const NAV = [
    { grupo: "Visão Geral", itens: [
      { id: "dashboard", nome: "Dashboard Executivo", icon: "grid" },
      { id: "mapa", nome: "Mapa Oeste do Pará", icon: "map" },
      { id: "ia", nome: "IA & Alertas", icon: "brain", badge: 2 },
    ]},
    { grupo: "Módulos", itens: [
      { id: "habilitacao", nome: "Habilitação (CNH)", icon: "id" },
      { id: "veiculos", nome: "Veículos", icon: "car" },
      { id: "vistoria", nome: "Vistoria", icon: "check" },
      { id: "financeiro", nome: "Financeiro", icon: "money" },
      { id: "infracoes", nome: "Infrações", icon: "alert", ref: true },
      { id: "atendimento", nome: "Atendimento / Senhas", icon: "ticket", ref: true },
      { id: "produtividade", nome: "Produtividade", icon: "activity", ref: true },
    ]},
    { grupo: "Gestão", itens: [
      { id: "relatorios", nome: "Central de Relatórios", icon: "file" },
      { id: "usuarios", nome: "Gestão de Usuários", icon: "users", ref: true },
      { id: "logs", nome: "Logs de Auditoria", icon: "shield", ref: true },
      { id: "notificacoes", nome: "Notificações", icon: "bell", ref: true },
      { id: "perfil", nome: "Meu Perfil", icon: "user", ref: true },
      { id: "config", nome: "Configurações", icon: "settings", ref: true },
      { id: "backup", nome: "Backup & Manutenção", icon: "database", ref: true },
      { id: "ajuda", nome: "Ajuda & Documentação", icon: "help", ref: true },
    ]},
  ];
  const PAGE_TITLES = {};
  NAV.forEach((g) => g.itens.forEach((i) => (PAGE_TITLES[i.id] = i.nome)));

  /* ============================================================
     LOGIN
     ============================================================ */
  const PERFIS = ["Diretor", "Coordenador", "Servidor", "Administrador"];
  function getSession() { try { return JSON.parse(sessionStorage.getItem("ciretran_user")); } catch { return null; } }
  function setSession(u) { sessionStorage.setItem("ciretran_user", JSON.stringify(u)); }
  function clearSession() { sessionStorage.removeItem("ciretran_user"); }

  function logoSvg() {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>`;
  }

  function renderLogin() {
    const el = $("#login-screen");
    el.innerHTML = `
      <div class="login-bg-pattern"></div>
      <div class="login-card" id="login-card"></div>`;
    showLoginForm();
  }

  function showLoginForm(msg) {
    $("#login-card").innerHTML = `
      <div class="brand">
        <div class="brand-logo">${logoSvg()}</div>
        <h1>CIRETRAN · DETRAN-PA</h1>
        <div class="sub">Painel de Gestão — Circunscrição Regional de Trânsito<br>Região Oeste do Pará</div>
        <div class="gov-bar"><span style="background:#0a3d62"></span><span style="background:#16a085"></span><span style="background:#f4b400"></span></div>
      </div>
      ${msg ? `<div class="success-msg">${msg}</div>` : ""}
      <div id="login-alert"></div>
      <form id="login-form">
        <div class="field"><label>Usuário / CPF</label><input type="text" id="li-user" placeholder="seu.usuario" value="diretor" autocomplete="username"></div>
        <div class="field"><label>Senha</label><input type="password" id="li-pass" placeholder="••••••••" value="123456" autocomplete="current-password"></div>
        <div class="field"><label>Perfil de acesso</label>
          <select id="li-perfil">${PERFIS.map((p) => `<option ${p === "Diretor" ? "selected" : ""}>${p}</option>`).join("")}</select>
        </div>
        <div class="login-extra">
          <label style="display:flex;align-items:center;gap:6px;font-weight:500;color:var(--cinza-suave)"><input type="checkbox" checked> Manter conectado</label>
          <a href="#" id="li-forgot">Esqueci minha senha</a>
        </div>
        <button type="submit" class="btn-primary">Entrar no sistema</button>
      </form>
      <div class="login-hint"><b>Demo:</b> qualquer usuário/senha é aceito. Selecione o perfil para explorar as permissões.</div>
      <div class="login-foot">Governo do Estado do Pará · DETRAN-PA · v1.0 (protótipo)</div>`;

    $("#login-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const user = $("#li-user").value.trim();
      const pass = $("#li-pass").value;
      if (!user || !pass) {
        $("#login-alert").innerHTML = `<div class="alert-msg">Informe usuário e senha para continuar.</div>`;
        return;
      }
      const perfil = $("#li-perfil").value;
      const nome = user.toLowerCase() === "diretor" ? "Diretor Geral" : user.charAt(0).toUpperCase() + user.slice(1).replace(/\./g, " ");
      setSession({ user, nome, perfil });
      enterApp();
    });
    $("#li-forgot").addEventListener("click", (e) => { e.preventDefault(); showRecovery(1); });
  }

  function showRecovery(step) {
    const card = $("#login-card");
    const steps = `<div class="steps">${[1, 2, 3].map((s) => `<div class="step ${s <= step ? "active" : ""}"></div>`).join("")}</div>`;
    const head = `<div class="brand"><div class="brand-logo">${I.lock}</div><h1>Recuperar senha</h1><div class="sub">Siga as etapas para redefinir seu acesso</div></div>`;
    if (step === 1) {
      card.innerHTML = `${head}${steps}
        <form id="rec-form">
          <div class="field"><label>E-mail ou CPF cadastrado</label><input type="text" id="rec-email" placeholder="seu.email@ciretran.pa.gov.br"></div>
          <button type="submit" class="btn-primary">Enviar código de verificação</button>
        </form>
        <div class="login-hint"><a href="#" id="rec-back" style="color:var(--azul-600);font-weight:600">← Voltar ao login</a></div>`;
      $("#rec-form").addEventListener("submit", (e) => { e.preventDefault(); if (!$("#rec-email").value.trim()) return; showRecovery(2); });
    } else if (step === 2) {
      card.innerHTML = `${head}${steps}
        <div class="success-msg">Enviamos um código de 6 dígitos para o e-mail cadastrado. (Demo: digite qualquer código)</div>
        <form id="rec-form">
          <div class="field"><label>Código de verificação</label><input type="text" id="rec-code" placeholder="______" maxlength="6" style="letter-spacing:8px;text-align:center;font-size:20px"></div>
          <button type="submit" class="btn-primary">Validar código</button>
        </form>
        <div class="login-hint"><a href="#" id="rec-back" style="color:var(--azul-600);font-weight:600">← Voltar ao login</a></div>`;
      $("#rec-form").addEventListener("submit", (e) => { e.preventDefault(); showRecovery(3); });
    } else {
      card.innerHTML = `${head}${steps}
        <form id="rec-form">
          <div class="field"><label>Nova senha</label><input type="password" id="rec-p1" placeholder="••••••••"></div>
          <div class="field"><label>Confirmar nova senha</label><input type="password" id="rec-p2" placeholder="••••••••"></div>
          <div id="rec-alert"></div>
          <button type="submit" class="btn-primary">Redefinir senha</button>
        </form>`;
      $("#rec-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const p1 = $("#rec-p1").value, p2 = $("#rec-p2").value;
        if (!p1 || p1 !== p2) { $("#rec-alert").innerHTML = `<div class="alert-msg">As senhas não conferem.</div>`; return; }
        showLoginForm("Senha redefinida com sucesso! Faça login com a nova senha.");
      });
    }
    const back = $("#rec-back");
    if (back) back.addEventListener("click", (e) => { e.preventDefault(); showLoginForm(); });
  }

  /* ============================================================
     APP SHELL
     ============================================================ */
  function enterApp() {
    $("#login-screen").classList.add("hidden");
    $("#app").classList.add("visible");
    buildShell();
    if (!location.hash) location.hash = "#dashboard";
    else route();
  }

  function buildShell() {
    const u = getSession();
    const initials = u.nome.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
    const navHtml = NAV.map((g) => `
      <div class="nav-group-title">${g.grupo}</div>
      ${g.itens.map((i) => `
        <div class="nav-item" data-route="${i.id}">
          ${I[i.icon]}<span>${i.nome}</span>${i.badge ? `<span class="badge">${i.badge}</span>` : ""}
        </div>`).join("")}`).join("");

    $("#app").innerHTML = `
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-brand">
          <div class="logo-sm">${logoSvg()}</div>
          <div class="txt"><b>CIRETRAN</b><span>DETRAN-PA · Oeste</span></div>
        </div>
        <nav class="nav">${navHtml}</nav>
      </aside>
      <div class="main">
        <header class="topbar">
          <button class="menu-toggle icon-btn" id="menu-toggle">${I.menu}</button>
          <div>
            <h2 id="page-title">Dashboard Executivo</h2>
            <div class="page-sub" id="page-sub">Visão consolidada da regional</div>
          </div>
          <div class="spacer"></div>
          <div class="refresh-info" id="refresh-info"></div>
          <button class="icon-btn" id="btn-refresh" title="Atualizar">${I.refresh}</button>
          <button class="icon-btn" id="btn-bell" title="Notificações">${I.bell}<span class="ping"></span></button>
          <div class="user-chip" id="user-chip">
            <div class="avatar">${initials}</div>
            <div class="ud"><b>${u.nome}</b><span>${u.perfil}</span></div>
          </div>
        </header>
        <main class="content" id="content"></main>
      </div>`;

    $("#menu-toggle").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
    $("#btn-refresh").addEventListener("click", () => { route(); toast("Dados atualizados."); });
    $("#btn-bell").addEventListener("click", toggleNotifications);
    $("#user-chip").addEventListener("click", () => { location.hash = "#perfil"; });
    $("#sidebar").addEventListener("click", (e) => {
      const item = e.target.closest(".nav-item");
      if (item) { location.hash = "#" + item.dataset.route; $("#sidebar").classList.remove("open"); }
    });
  }

  function toggleNotifications() {
    const existing = $("#notif-dd");
    if (existing) { existing.remove(); return; }
    const dotColor = { crit: C.vermelho, warn: C.amarelo, info: C.azul, ok: C.verde };
    const dd = document.createElement("div");
    dd.className = "dropdown"; dd.id = "notif-dd";
    dd.innerHTML = `
      <div class="dd-head"><b>Notificações</b><a href="#notificacoes" style="font-size:12px;color:var(--azul-600);font-weight:600">Ver todas</a></div>
      <div class="dd-list">${M.notificacoes.map((n) => `
        <div class="dd-item ${n.lida ? "" : "unread"}">
          <span class="dd-dot" style="background:${dotColor[n.tipo]}"></span>
          <div><div style="font-size:13px;color:var(--azul-900)">${n.titulo}</div><small>${n.time}</small></div>
        </div>`).join("")}</div>`;
    $(".main").appendChild(dd);
    setTimeout(() => document.addEventListener("click", function close(e) {
      if (!dd.contains(e.target) && e.target.id !== "btn-bell" && !$("#btn-bell").contains(e.target)) { dd.remove(); document.removeEventListener("click", close); }
    }), 0);
    $("#notif-dd a").addEventListener("click", () => dd.remove());
  }

  function toast(msg, green) {
    const t = document.createElement("div");
    t.className = "toast" + (green ? " green" : "");
    t.innerHTML = `${green ? I.check : I.activity}<span>${msg}</span>`;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  /* ============================================================
     ROUTER
     ============================================================ */
  function route() {
    if (!getSession()) { location.hash = ""; return; }
    const id = (location.hash || "#dashboard").slice(1).split("?")[0] || "dashboard";
    destroyCharts();
    if (refreshTimer) { clearInterval(refreshTimer); refreshTimer = null; }
    $("#refresh-info").innerHTML = "";

    document.querySelectorAll(".nav-item").forEach((n) => n.classList.toggle("active", n.dataset.route === id));
    const title = PAGE_TITLES[id] || "Página";
    $("#page-title").textContent = title;
    $("#page-sub").textContent = SUBTITLES[id] || "";

    const fn = VIEWS[id] || VIEWS.dashboard;
    fn($("#content"));
    window.scrollTo(0, 0);
  }

  const SUBTITLES = {
    dashboard: "Visão consolidada da regional · auto-atualização 60s",
    mapa: "12 municípios da região Oeste do Pará",
    ia: "Previsões, anomalias e recomendações automáticas",
    habilitacao: "Indicadores de CNH e exames",
    veiculos: "Licenciamento e frota regional",
    vistoria: "Vistorias veiculares e reprovações",
    financeiro: "Arrecadação e metas",
    relatorios: "Geração e histórico de relatórios",
  };

  /* ============================================================
     COMPONENTES REUTILIZÁVEIS
     ============================================================ */
  function kpiCard(c) {
    return `<div class="kpi ${c.color || ""}">
      <div class="kpi-top">
        <div><div class="kpi-label">${c.label}</div></div>
        <div class="kpi-ic">${I[c.icon] || I.chart}</div>
      </div>
      <div class="kpi-value" ${c.live ? `data-live="${c.live}"` : ""}>${c.value}</div>
      <div class="kpi-foot">${c.trend != null ? trendHtml(c.trend) : ""}<span>${c.sub || "vs período anterior"}</span></div>
    </div>`;
  }
  function periodToolbar(active = "mensal", extra = "") {
    const opts = [["diario", "Diário"], ["semanal", "Semanal"], ["mensal", "Mensal"], ["anual", "Anual"]];
    return `<div class="toolbar">
      <div class="seg" id="seg-periodo">${opts.map(([v, l]) => `<button data-p="${v}" class="${v === active ? "active" : ""}">${l}</button>`).join("")}</div>
      ${extra}
      <div class="spacer"></div>
      <button class="btn-ghost" data-export="pdf">${I.download} PDF</button>
      <button class="btn-ghost" data-export="excel">${I.download} Excel</button>
    </div>`;
  }
  function bindToolbar(root) {
    const seg = root.querySelector("#seg-periodo");
    if (seg) seg.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      seg.querySelectorAll("button").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      toast(`Período: ${b.textContent} (dados simulados)`);
    });
    root.querySelectorAll("[data-export]").forEach((b) => b.addEventListener("click", () => {
      toast(`Relatório ${b.dataset.export.toUpperCase()} gerado e enviado para download.`, true);
    }));
  }
  function panel(title, bodyId, opts = {}) {
    return `<div class="panel">
      <div class="panel-head"><h3>${title}</h3>${opts.tag ? `<span class="tag">${opts.tag}</span>` : opts.hint ? `<span class="hint">${opts.hint}</span>` : ""}</div>
      <div class="chart-box ${opts.size || ""}"><canvas id="${bodyId}"></canvas></div>
    </div>`;
  }

  /* ============================================================
     VIEWS
     ============================================================ */
  const VIEWS = {};

  /* ----- DASHBOARD ----- */
  VIEWS.dashboard = (root) => {
    const d = M.dashboard, c = d.cards;
    root.innerHTML = `
      ${periodToolbar("mensal")}
      <div class="kpi-grid">
        ${kpiCard({ label: c.atendDia.label, value: `<span data-live="atendDia">${fmt(c.atendDia.valor)}</span>`, trend: c.atendDia.trend, icon: "ticket", color: "" })}
        ${kpiCard({ label: c.atendMes.label, value: fmt(c.atendMes.valor), trend: c.atendMes.trend, icon: "activity", color: "green" })}
        ${kpiCard({ label: c.cnhs.label, value: fmt(c.cnhs.valor), trend: c.cnhs.trend, icon: "id" })}
        ${kpiCard({ label: c.veiculos.label, value: fmt(c.veiculos.valor), trend: c.veiculos.trend, icon: "car", color: "green" })}
        ${kpiCard({ label: c.vistorias.label, value: fmt(c.vistorias.valor), trend: c.vistorias.trend, icon: "check", color: "amber" })}
        ${kpiCard({ label: c.arrecDia.label, value: `<span data-live="arrecDia">${brl(c.arrecDia.valor)}</span>`, trend: c.arrecDia.trend, icon: "money", color: "purple" })}
        ${kpiCard({ label: c.arrecMes.label, value: brlShort(c.arrecMes.valor), trend: c.arrecMes.trend, icon: "money", color: "purple" })}
        ${kpiCard({ label: c.pendentes.label, value: fmt(c.pendentes.valor), trend: c.pendentes.trend, icon: "clock", color: "red", sub: "aguardando ação" })}
      </div>
      <div class="grid-2">
        ${panel("Evolução mensal de atendimentos", "ch-atend", { tag: "12 meses" })}
        ${panel("Evolução da arrecadação", "ch-arrec", { tag: "12 meses" })}
      </div>
      <div class="grid-2">
        ${panel("Comparativo anual (2025 × 2026)", "ch-comp")}
        ${panel("Serviços mais solicitados", "ch-serv")}
      </div>`;
    bindToolbar(root);

    mkChart("ch-atend", {
      type: "line",
      data: { labels: d.evolucaoAtend.labels, datasets: [{ label: "Atendimentos", data: d.evolucaoAtend.data, borderColor: C.azul, backgroundColor: C.azulC, fill: true, tension: .4, pointRadius: 2 }] },
      options: { plugins: { legend: { display: false } }, scales: { x: gridX, y: axisNum } },
    });
    mkChart("ch-arrec", {
      type: "line",
      data: { labels: d.evolucaoArrec.labels, datasets: [{ label: "Arrecadação", data: d.evolucaoArrec.data, borderColor: C.verde, backgroundColor: C.verdeC, fill: true, tension: .4, pointRadius: 2 }] },
      options: { plugins: { legend: { display: false } }, scales: { x: gridX, y: axisMoney } },
    });
    mkChart("ch-comp", {
      type: "bar",
      data: { labels: d.comparativoAnual.labels, datasets: [
        { label: "2025", data: d.comparativoAnual.ano2025, backgroundColor: "#9bb7cf", borderRadius: 5 },
        { label: "2026", data: d.comparativoAnual.ano2026, backgroundColor: C.azul, borderRadius: 5 }] },
      options: { scales: { x: gridX, y: axisNum } },
    });
    mkChart("ch-serv", {
      type: "doughnut",
      data: { labels: d.servicosTop.labels, datasets: [{ data: d.servicosTop.data, backgroundColor: C.palette, borderWidth: 2, borderColor: "#fff" }] },
      options: { cutout: "58%", plugins: { legend: { position: "right" } } },
    });

    startAutoRefresh();
  };

  function startAutoRefresh() {
    let secs = 60;
    const info = $("#refresh-info");
    const tick = () => { if (info) info.innerHTML = `<span class="dot-live"></span> Atualiza em ${secs}s`; };
    tick();
    refreshTimer = setInterval(() => {
      secs--;
      if (secs <= 0) {
        secs = 60;
        // jitter nos valores "ao vivo"
        document.querySelectorAll("[data-live]").forEach((el) => {
          const key = el.dataset.live;
          const base = M.dashboard.cards[key].valor;
          const jit = base * (1 + (M._r(-30, 30) / 1000));
          el.textContent = key.startsWith("arrec") ? brl(jit) : fmt(jit);
        });
        if (info) info.innerHTML = `<span class="dot-live"></span> Atualizado agora`;
        return;
      }
      tick();
    }, 1000);
  }

  /* ----- HABILITAÇÃO ----- */
  VIEWS.habilitacao = (root) => {
    const h = M.habilitacao;
    const ex = h.exames;
    const filtros = `
      <select><option>Todos os servidores</option>${M.SERVIDORES.filter((s) => s.setor === "Habilitação").map((s) => `<option>${s.nome}</option>`).join("")}</select>
      <select><option>Todos os municípios</option>${M.MUNICIPIOS.map((m) => `<option>${m.nome}</option>`).join("")}</select>`;
    root.innerHTML = `
      ${periodToolbar("mensal", filtros)}
      <div class="kpi-grid cols-3">
        ${kpiCard({ label: h.cards.primeira.label, value: fmt(h.cards.primeira.valor), trend: h.cards.primeira.trend, icon: "id" })}
        ${kpiCard({ label: h.cards.renovacao.label, value: fmt(h.cards.renovacao.valor), trend: h.cards.renovacao.trend, icon: "refresh", color: "green" })}
        ${kpiCard({ label: h.cards.segundaVia.label, value: fmt(h.cards.segundaVia.valor), trend: h.cards.segundaVia.trend, icon: "file" })}
        ${kpiCard({ label: h.cards.mudancaCat.label, value: fmt(h.cards.mudancaCat.valor), trend: h.cards.mudancaCat.trend, icon: "car", color: "amber" })}
        ${kpiCard({ label: h.cards.ppd.label, value: fmt(h.cards.ppd.valor), trend: h.cards.ppd.trend, icon: "user", color: "purple" })}
        ${kpiCard({ label: h.cards.definitiva.label, value: fmt(h.cards.definitiva.valor), trend: h.cards.definitiva.trend, icon: "check", color: "green" })}
      </div>
      <div class="section-title">Exames — Aprovação × Reprovação</div>
      <div class="grid-2">
        ${panel("Resultados por tipo de exame", "ch-ex", { hint: "Médico · Psicológico · Teórico · Prático" })}
        ${panel("Evolução mensal de exames", "ch-ex-evo")}
      </div>
      <div class="grid-2">
        ${panel("Ranking por categoria de CNH", "ch-cat", { tag: "A · B · C · D · E" })}
        <div class="panel">
          <div class="panel-head"><h3>Taxa de aprovação por exame</h3></div>
          <div class="table-wrap"><table class="data">
            <thead><tr><th>Exame</th><th>Aprovados</th><th>Reprovados</th><th>Taxa aprovação</th></tr></thead>
            <tbody>${Object.entries(ex).map(([k, v]) => {
              const tx = Math.round(v.aprov / (v.aprov + v.reprov) * 100);
              const nm = { medico: "Médico", psicologico: "Psicológico", teorico: "Teórico", pratico: "Prático" }[k];
              return `<tr><td><b>${nm}</b></td><td>${fmt(v.aprov)}</td><td>${fmt(v.reprov)}</td>
                <td><div style="display:flex;align-items:center;gap:8px"><div class="bar-mini" style="flex:1"><span style="width:${tx}%"></span></div><b style="color:var(--azul-800)">${tx}%</b></div></td></tr>`;
            }).join("")}</tbody>
          </table></div>
        </div>
      </div>`;
    bindToolbar(root);

    mkChart("ch-ex", {
      type: "bar",
      data: { labels: ["Médico", "Psicológico", "Teórico", "Prático"], datasets: [
        { label: "Aprovados", data: [ex.medico.aprov, ex.psicologico.aprov, ex.teorico.aprov, ex.pratico.aprov], backgroundColor: C.verde, borderRadius: 5 },
        { label: "Reprovados", data: [ex.medico.reprov, ex.psicologico.reprov, ex.teorico.reprov, ex.pratico.reprov], backgroundColor: C.vermelho, borderRadius: 5 }] },
      options: { scales: { x: gridX, y: axisNum } },
    });
    mkChart("ch-ex-evo", {
      type: "line",
      data: { labels: h.evolucaoExames.labels, datasets: [
        { label: "Aprovados", data: h.evolucaoExames.aprovados, borderColor: C.verde, backgroundColor: C.verdeC, fill: true, tension: .4, pointRadius: 2 },
        { label: "Reprovados", data: h.evolucaoExames.reprovados, borderColor: C.vermelho, fill: false, tension: .4, pointRadius: 2 }] },
      options: { scales: { x: gridX, y: axisNum } },
    });
    mkChart("ch-cat", {
      type: "bar",
      data: { labels: h.rankingCategoria.labels, datasets: [{ label: "Habilitações", data: h.rankingCategoria.data, backgroundColor: C.palette, borderRadius: 5 }] },
      options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: axisNum, y: gridX } },
    });
  };

  /* ----- VEÍCULOS ----- */
  VIEWS.veiculos = (root) => {
    const v = M.veiculos;
    root.innerHTML = `
      ${periodToolbar("mensal", `<select><option>Todos os municípios</option>${M.MUNICIPIOS.map((m) => `<option>${m.nome}</option>`).join("")}</select>`)}
      <div class="kpi-grid">
        ${kpiCard({ label: v.cards.emplacamento.label, value: fmt(v.cards.emplacamento.valor), trend: v.cards.emplacamento.trend, icon: "car" })}
        ${kpiCard({ label: v.cards.transferencia.label, value: fmt(v.cards.transferencia.valor), trend: v.cards.transferencia.trend, icon: "refresh", color: "green" })}
        ${kpiCard({ label: v.cards.baixa.label, value: fmt(v.cards.baixa.valor), trend: v.cards.baixa.trend, icon: "file", color: "red" })}
        ${kpiCard({ label: v.cards.alteracao.label, value: fmt(v.cards.alteracao.valor), trend: v.cards.alteracao.trend, icon: "settings", color: "amber" })}
      </div>
      <div class="grid-2">
        ${panel("Evolução mensal de licenciamentos", "ch-vev", { tag: "12 meses" })}
        ${panel("Distribuição por categoria de veículo", "ch-vcat")}
      </div>
      <div class="panel">
        <div class="panel-head"><h3>Licenciamentos por município — Oeste do Pará</h3><span class="hint">Top municípios</span></div>
        <div class="chart-box lg"><canvas id="ch-vmun"></canvas></div>
      </div>`;
    bindToolbar(root);

    mkChart("ch-vev", {
      type: "line",
      data: { labels: v.evolucao.labels, datasets: [{ label: "Licenciamentos", data: v.evolucao.data, borderColor: C.azul, backgroundColor: C.azulC, fill: true, tension: .4, pointRadius: 2 }] },
      options: { plugins: { legend: { display: false } }, scales: { x: gridX, y: axisNum } },
    });
    mkChart("ch-vcat", {
      type: "polarArea",
      data: { labels: v.porCategoria.labels, datasets: [{ data: v.porCategoria.data, backgroundColor: C.palette.map((c) => c + "cc") }] },
      options: { scales: { r: { grid: { color: C.grid }, ticks: { display: false } } }, plugins: { legend: { position: "right" } } },
    });
    mkChart("ch-vmun", {
      type: "bar",
      data: { labels: v.porMunicipio.map((m) => m.nome), datasets: [{ label: "Licenciamentos", data: v.porMunicipio.map((m) => m.valor), backgroundColor: C.verde, borderRadius: 5 }] },
      options: { plugins: { legend: { display: false } }, scales: { x: gridX, y: axisNum } },
    });
  };

  /* ----- VISTORIA ----- */
  VIEWS.vistoria = (root) => {
    const v = M.vistoria;
    root.innerHTML = `
      ${periodToolbar("mensal", `<select><option>Todos os vistoriadores</option>${v.porVistoriador.map((x) => `<option>${x.nome}</option>`).join("")}</select>`)}
      <div class="kpi-grid">
        ${kpiCard({ label: v.cards.realizadas.label, value: fmt(v.cards.realizadas.valor), trend: v.cards.realizadas.trend, icon: "check" })}
        ${kpiCard({ label: v.cards.aprovadas.label, value: fmt(v.cards.aprovadas.valor), trend: v.cards.aprovadas.trend, icon: "check", color: "green" })}
        ${kpiCard({ label: v.cards.reprovadas.label, value: fmt(v.cards.reprovadas.valor), trend: v.cards.reprovadas.trend, icon: "alert", color: "red" })}
        ${kpiCard({ label: v.cards.pendentes.label, value: fmt(v.cards.pendentes.valor), trend: v.cards.pendentes.trend, icon: "clock", color: "amber", sub: "com alerta de prazo" })}
      </div>
      <div class="grid-2">
        ${panel("Motivos de reprovação", "ch-vrep", { hint: "Principais causas" })}
        ${panel("Aprovadas × Reprovadas por vistoriador", "ch-vvist")}
      </div>
      <div class="panel">
        <div class="panel-head"><h3>Vistorias pendentes — alertas de prazo</h3><span class="tag">${v.pendentesList.length} pendentes</span></div>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>Protocolo</th><th>Placa</th><th>Município</th><th>Prazo</th><th>Situação</th></tr></thead>
          <tbody>${v.pendentesList.map((p) => `<tr>
            <td><b>${p.protocolo}</b></td><td>${p.placa}</td><td>${p.municipio}</td>
            <td>${p.prazo}</td>
            <td><span class="pill ${p.status}">${p.status === "bad" ? "Vence hoje" : p.status === "warn" ? "Atenção" : "No prazo"}</span></td>
          </tr>`).join("")}</tbody>
        </table></div>
      </div>`;
    bindToolbar(root);

    mkChart("ch-vrep", {
      type: "bar",
      data: { labels: v.motivosReprovacao.labels, datasets: [{ label: "Ocorrências", data: v.motivosReprovacao.data, backgroundColor: C.palette, borderRadius: 5 }] },
      options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: axisNum, y: gridX } },
    });
    mkChart("ch-vvist", {
      type: "bar",
      data: { labels: v.porVistoriador.map((x) => x.nome.split(" ")[0]), datasets: [
        { label: "Aprovadas", data: v.porVistoriador.map((x) => x.aprov), backgroundColor: C.verde, borderRadius: 5, stack: "s" },
        { label: "Reprovadas", data: v.porVistoriador.map((x) => x.reprov), backgroundColor: C.vermelho, borderRadius: 5, stack: "s" }] },
      options: { scales: { x: { ...gridX, stacked: true }, y: { ...axisNum, stacked: true } } },
    });
  };

  /* ----- FINANCEIRO ----- */
  VIEWS.financeiro = (root) => {
    const f = M.financeiro;
    root.innerHTML = `
      ${periodToolbar("mensal")}
      <div class="kpi-grid">
        ${kpiCard({ label: f.cards.dia.label, value: brl(f.cards.dia.valor), trend: f.cards.dia.trend, icon: "money" })}
        ${kpiCard({ label: f.cards.mes.label, value: brlShort(f.cards.mes.valor), trend: f.cards.mes.trend, icon: "money", color: "green" })}
        ${kpiCard({ label: f.cards.ano.label, value: brlShort(f.cards.ano.valor), trend: f.cards.ano.trend, icon: "trend", color: "purple" })}
        ${kpiCard({ label: f.cards.meta.label, value: f.cards.meta.valor + "%", trend: f.cards.meta.trend, icon: "activity", color: "amber", sub: "da meta mensal" })}
      </div>
      <div class="grid-2">
        ${panel("Receita por período", "ch-fper", { tag: "12 meses" })}
        ${panel("Breakdown por origem", "ch-forig", { hint: "Habilitação · Veículos · Infrações · Vistorias" })}
      </div>
      <div class="grid-2">
        ${panel("Meta × Realizado", "ch-fmeta")}
        <div class="panel">
          <div class="panel-head"><h3>Receita por serviço</h3><button class="btn-ghost" data-export="excel">${I.download} Excel</button></div>
          <div class="table-wrap"><table class="data">
            <thead><tr><th>Serviço</th><th>Receita</th><th>Participação</th></tr></thead>
            <tbody>${f.porServico.map((s) => `<tr>
              <td><b>${s.servico}</b></td><td>${brl(s.valor)}</td>
              <td><div style="display:flex;align-items:center;gap:8px"><div class="bar-mini" style="flex:1"><span style="width:${s.pct}%"></span></div><b>${s.pct}%</b></div></td>
            </tr>`).join("")}</tbody>
          </table></div>
        </div>
      </div>`;
    bindToolbar(root);

    mkChart("ch-fper", {
      type: "bar",
      data: { labels: f.receitaPeriodo.labels, datasets: [{ label: "Receita", data: f.receitaPeriodo.data, backgroundColor: C.verde, borderRadius: 5 }] },
      options: { plugins: { legend: { display: false } }, scales: { x: gridX, y: axisMoney } },
    });
    mkChart("ch-forig", {
      type: "doughnut",
      data: { labels: f.porOrigem.labels, datasets: [{ data: f.porOrigem.data, backgroundColor: [C.azul, C.verde, C.laranja, C.roxo], borderWidth: 2, borderColor: "#fff" }] },
      options: { cutout: "58%", plugins: { legend: { position: "right" }, tooltip: { callbacks: { label: (ctx) => ` ${ctx.label}: ${brl(ctx.raw)}` } } } },
    });
    mkChart("ch-fmeta", {
      type: "line",
      data: { labels: f.metaRealizado.labels, datasets: [
        { label: "Meta", data: f.metaRealizado.meta, borderColor: C.amarelo, borderDash: [6, 5], fill: false, tension: 0, pointRadius: 0 },
        { label: "Realizado", data: f.metaRealizado.realizado, borderColor: C.azul, backgroundColor: C.azulC, fill: true, tension: .4, pointRadius: 2 }] },
      options: { scales: { x: gridX, y: axisMoney } },
    });
  };

  /* ----- MAPA ----- */
  VIEWS.mapa = (root) => {
    root.innerHTML = `
      <div class="toolbar">
        <div class="seg"><button class="active">Mapa de calor</button><button>Marcadores</button></div>
        <div class="spacer"></div>
        <button class="btn-ghost" data-export="pdf">${I.download} Exportar mapa</button>
      </div>
      <div class="panel">
        <div class="panel-head"><h3>Mapa interativo — Região Oeste do Pará</h3><span class="hint">Clique em um município para detalhes</span></div>
        <div id="mapa"></div>
        <div class="map-legend">
          <div class="lg"><span class="sw" style="background:#2ecc8f"></span> Baixo volume</div>
          <div class="lg"><span class="sw" style="background:#f4b400"></span> Médio volume</div>
          <div class="lg"><span class="sw" style="background:#e67e22"></span> Alto volume</div>
          <div class="lg"><span class="sw" style="background:#e74c3c"></span> Volume crítico</div>
          <div class="lg" style="margin-left:auto">Raio do círculo ∝ total de serviços</div>
        </div>
      </div>`;
    root.querySelectorAll("[data-export]").forEach((b) => b.addEventListener("click", () => toast("Mapa exportado em PDF.", true)));

    setTimeout(() => initMap(), 60);
  };

  function initMap() {
    if (!window.L || !document.getElementById("mapa")) return;
    const map = L.map("mapa", { scrollWheelZoom: false }).setView([-2.1, -55.2], 7);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
      attribution: "© OpenStreetMap, © CARTO", maxZoom: 19,
    }).addTo(map);

    const max = Math.max(...M.MUNICIPIOS.map((m) => m.atendimentos + m.licenciamentos));
    const colorFor = (t) => { const p = t / max; return p > .75 ? "#e74c3c" : p > .5 ? "#e67e22" : p > .25 ? "#f4b400" : "#2ecc8f"; };

    M.MUNICIPIOS.forEach((m) => {
      const total = m.atendimentos + m.licenciamentos;
      const radius = 9000 + (total / max) * 32000;
      const col = colorFor(total);
      const circle = L.circle([m.lat, m.lng], { radius, color: col, weight: 1.5, fillColor: col, fillOpacity: .42 }).addTo(map);
      circle.bindTooltip(`<b>${m.nome}</b>`, { direction: "top" });
      circle.on("click", () => openMunicipioModal(m));
      L.marker([m.lat, m.lng]).addTo(map).on("click", () => openMunicipioModal(m)).bindTooltip(m.nome, { permanent: false });
    });
  }

  function openMunicipioModal(m) {
    const ov = document.createElement("div");
    ov.className = "modal-overlay";
    ov.innerHTML = `
      <div class="modal">
        <div class="modal-head"><h3>${I.map} ${m.nome}</h3><button class="x">×</button></div>
        <div class="modal-body">
          <p class="muted" style="margin-bottom:14px">População estimada: ${fmt(m.pop)} hab.</p>
          <div class="modal-kpis">
            <div class="mk"><div class="l">CNHs emitidas</div><div class="v">${fmt(m.cnhs)}</div></div>
            <div class="mk"><div class="l">Licenciamentos</div><div class="v">${fmt(m.licenciamentos)}</div></div>
            <div class="mk"><div class="l">Infrações</div><div class="v">${fmt(m.infracoes)}</div></div>
            <div class="mk"><div class="l">Atendimentos</div><div class="v">${fmt(m.atendimentos)}</div></div>
            <div class="mk" style="grid-column:1/3"><div class="l">Arrecadação no período</div><div class="v">${brl(m.arrecadacao)}</div></div>
          </div>
        </div>
      </div>`;
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.querySelector(".x").addEventListener("click", close);
    ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
  }

  /* ----- IA & ALERTAS ----- */
  VIEWS.ia = (root) => {
    const a = M.ia;
    const tipoIc = { crit: "alert", warn: "alert", info: "trend", ok: "check" };
    root.innerHTML = `
      <div class="grid-23">
        ${panel("Previsão de demanda — próximos 3 meses", "ch-prev", { tag: "Machine Learning" })}
        <div class="panel">
          <div class="panel-head"><h3>Sugestões automáticas</h3><span class="tag">IA</span></div>
          ${a.sugestoes.map((s) => `<div class="ai-suggest"><b>Ação sugerida</b><p>${s}</p></div>`).join("")}
        </div>
      </div>
      <div class="grid-2">
        <div class="panel">
          <div class="panel-head"><h3>Alertas inteligentes</h3><span class="tag">${a.alertas.length} ativos</span></div>
          ${a.alertas.map((al) => `<div class="alert-item ${al.tipo}">
            <div class="ai-ic">${I[tipoIc[al.tipo]]}</div>
            <div class="ai-body"><b>${al.titulo}</b><p>${al.desc}</p><div class="ai-meta">${al.meta}</div></div>
          </div>`).join("")}
        </div>
        <div class="panel">
          <div class="panel-head"><h3>Timeline de alertas históricos</h3></div>
          <div class="timeline">${a.timeline.map((t) => `<div class="tl-item ${t.tipo}">
            <time>${t.time}</time><b>${t.titulo}</b><p>${t.desc}</p></div>`).join("")}</div>
        </div>
      </div>`;

    mkChart("ch-prev", {
      type: "line",
      data: { labels: a.previsao.labels, datasets: [
        { label: "Histórico", data: a.previsao.historico, borderColor: C.azul, backgroundColor: C.azulC, fill: true, tension: .4, pointRadius: 3 },
        { label: "Previsto (IA)", data: a.previsao.previsto, borderColor: C.verde, borderDash: [6, 5], fill: false, tension: .4, pointRadius: 3 }] },
      options: { scales: { x: gridX, y: axisNum } },
    });
  };

  /* ----- CENTRAL DE RELATÓRIOS ----- */
  VIEWS.relatorios = (root) => {
    root.innerHTML = `
      <div class="grid-23">
        <div class="panel">
          <div class="panel-head"><h3>Gerar relatório customizado</h3></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
            <div class="field"><label>Data inicial</label><input type="date" value="2026-06-01"></div>
            <div class="field"><label>Data final</label><input type="date" value="2026-06-15"></div>
            <div class="field"><label>Município</label><select><option>Todos</option>${M.MUNICIPIOS.map((m) => `<option>${m.nome}</option>`).join("")}</select></div>
            <div class="field"><label>Tipo de serviço</label><select><option>Todos</option><option>Habilitação</option><option>Veículos</option><option>Vistoria</option><option>Infrações</option><option>Financeiro</option></select></div>
            <div class="field"><label>Servidor</label><select><option>Todos</option>${M.SERVIDORES.map((s) => `<option>${s.nome}</option>`).join("")}</select></div>
            <div class="field"><label>Setor</label><select><option>Todos</option><option>Habilitação</option><option>Veículos</option><option>Vistoria</option><option>Atendimento</option><option>Financeiro</option></select></div>
          </div>
          <div style="display:flex;gap:10px;margin-top:8px;flex-wrap:wrap">
            <button class="btn-solid" data-gen="PDF">${I.download} Gerar PDF</button>
            <button class="btn-solid" data-gen="Excel" style="background:linear-gradient(135deg,#0e7a5f,#16a085)">${I.download} Gerar Excel</button>
            <button class="btn-ghost" data-gen="CSV">${I.download} Gerar CSV</button>
          </div>
        </div>
        <div class="panel">
          <div class="panel-head"><h3>Modelos pré-configurados</h3></div>
          ${["Diário","Semanal","Mensal","Anual"].map((m) => `<div class="ai-suggest" style="display:flex;justify-content:space-between;align-items:center"><div><b>Relatório ${m}</b><p>Modelo padrão consolidado</p></div><button class="btn-ghost" data-gen="${m}">${I.file} Usar</button></div>`).join("")}
        </div>
      </div>
      <div class="panel">
        <div class="panel-head"><h3>Histórico de relatórios gerados</h3><span class="hint">Últimos downloads disponíveis</span></div>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>Relatório</th><th>Tipo</th><th>Formato</th><th>Data</th><th>Gerado por</th><th></th></tr></thead>
          <tbody>${M.relatorios.map((r) => `<tr>
            <td><b>${r.nome}</b></td><td><span class="pill info">${r.tipo}</span></td>
            <td>${r.formato}</td><td>${r.data}</td><td>${r.usuario}</td>
            <td><button class="btn-ghost" data-dl>${I.download} Baixar</button></td>
          </tr>`).join("")}</tbody>
        </table></div>
      </div>`;
    root.querySelectorAll("[data-gen]").forEach((b) => b.addEventListener("click", () => toast(`Relatório "${b.dataset.gen}" gerado com sucesso.`, true)));
    root.querySelectorAll("[data-dl]").forEach((b) => b.addEventListener("click", () => toast("Download iniciado.", true)));
  };

  /* ----- MÓDULOS DE REFERÊNCIA (implementação simplificada) ----- */
  VIEWS.infracoes = (root) => {
    refTag(root, "Painel de multas, ranking de infrações e arrecadação por tipo.");
    root.insertAdjacentHTML("beforeend", `
      <div class="kpi-grid">
        ${kpiCard({ label: "Multas emitidas (mês)", value: fmt(6420), trend: 3.2, icon: "alert" })}
        ${kpiCard({ label: "Multas pagas", value: fmt(4180), trend: 5.1, icon: "money", color: "green" })}
        ${kpiCard({ label: "Multas pendentes", value: fmt(2240), trend: -1.4, icon: "clock", color: "red" })}
        ${kpiCard({ label: "Arrecadação infrações", value: brlShort(1680000), trend: 4.0, icon: "trend", color: "purple" })}
      </div>
      <div class="grid-2">${panel("Pagas × Pendentes (evolução)","ch-inf1")}${panel("Infrações mais comuns","ch-inf2")}</div>`);
    mkChart("ch-inf1", { type: "line", data: { labels: M.MESES, datasets: [
      { label: "Pagas", data: M.dashboard.evolucaoAtend.data.map((x) => Math.round(x * .14)), borderColor: C.verde, backgroundColor: C.verdeC, fill: true, tension: .4 },
      { label: "Pendentes", data: M.dashboard.evolucaoAtend.data.map((x) => Math.round(x * .08)), borderColor: C.vermelho, tension: .4 }] }, options: { scales: { x: gridX, y: axisNum } } });
    mkChart("ch-inf2", { type: "bar", data: { labels: ["Velocidade","Estacionamento","Sem cinto","Celular","Doc. vencido","Embriaguez"], datasets: [{ data: [1820,1240,960,720,540,300], backgroundColor: C.palette, borderRadius: 5 }] }, options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: axisNum, y: gridX } } });
  };

  VIEWS.atendimento = (root) => {
    refTag(root, "Gestão de senhas e monitor de filas em tempo real.");
    root.insertAdjacentHTML("beforeend", `
      <div class="kpi-grid">
        ${kpiCard({ label: "Senhas emitidas (hoje)", value: fmt(1287), trend: 8.4, icon: "ticket" })}
        ${kpiCard({ label: "Senhas atendidas", value: fmt(1192), trend: 7.1, icon: "check", color: "green" })}
        ${kpiCard({ label: "Tempo médio de espera", value: "28 min", trend: 6.0, icon: "clock", color: "amber", sub: "meta: 25 min" })}
        ${kpiCard({ label: "Tempo médio atendimento", value: "11 min", trend: -2.1, icon: "activity", color: "green" })}
      </div>
      <div class="grid-2">${panel("Fluxo diário de senhas","ch-at1")}${panel("Distribuição por guichê","ch-at2")}</div>`);
    mkChart("ch-at1", { type: "bar", data: { labels: ["8h","9h","10h","11h","12h","13h","14h","15h","16h","17h"], datasets: [{ label: "Senhas", data: [60,142,188,210,95,70,160,175,150,90], backgroundColor: C.azul, borderRadius: 5 }] }, options: { plugins: { legend: { display: false } }, scales: { x: gridX, y: axisNum } } });
    mkChart("ch-at2", { type: "doughnut", data: { labels: ["Habilitação","Veículos","Vistoria","Financeiro","Geral"], datasets: [{ data: [420,380,210,120,157], backgroundColor: C.palette, borderWidth: 2, borderColor: "#fff" }] }, options: { cutout: "58%", plugins: { legend: { position: "right" } } } });
  };

  VIEWS.produtividade = (root) => {
    refTag(root, "Ranking de servidores e produtividade por setor.");
    root.insertAdjacentHTML("beforeend", `
      <div class="grid-2">
        <div class="panel"><div class="panel-head"><h3>Ranking de servidores</h3><span class="hint">Por atendimentos no período</span></div>
          <div class="table-wrap"><table class="data"><thead><tr><th>#</th><th>Servidor</th><th>Setor</th><th>Atendimentos</th><th>Processos</th><th>Tempo médio</th><th>Produtividade</th></tr></thead>
          <tbody>${M.SERVIDORES.map((s, i) => `<tr>
            <td><span class="rank-num ${i === 0 ? "top" : ""}">${i + 1}</span></td>
            <td><b>${s.nome}</b></td><td>${s.setor}</td><td>${fmt(s.atendimentos)}</td><td>${fmt(s.processos)}</td><td>${s.tempoMedio} min</td>
            <td><div style="display:flex;align-items:center;gap:8px"><div class="bar-mini" style="width:70px"><span style="width:${s.produtividade}%"></span></div><b>${s.produtividade}%</b></div></td>
          </tr>`).join("")}</tbody></table></div>
        </div>
        ${panel("Produtividade por setor","ch-prod")}
      </div>`);
    mkChart("ch-prod", { type: "bar", data: { labels: ["Habilitação","Veículos","Vistoria","Atendimento","Financeiro"], datasets: [{ label: "Processos concluídos", data: [1240,1180,860,1420,540], backgroundColor: C.palette, borderRadius: 5 }] }, options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: axisNum, y: gridX } } });
  };

  VIEWS.usuarios = (root) => {
    refTag(root, "Cadastro, perfis, permissões e status dos usuários.");
    root.insertAdjacentHTML("beforeend", `
      <div class="toolbar"><button class="btn-solid">${I.users} Novo usuário</button><div class="spacer"></div><input type="text" placeholder="Buscar usuário..." style="padding:8px 12px;border:1px solid var(--cinza-borda);border-radius:9px"></div>
      <div class="panel"><div class="table-wrap"><table class="data">
        <thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Último acesso</th><th>Status</th><th>Ações</th></tr></thead>
        <tbody>${M.usuarios.map((u) => `<tr>
          <td><b>${u.nome}</b></td><td>${u.email}</td>
          <td><span class="pill info">${u.perfil}</span></td><td>${u.ultimo}</td>
          <td><span class="pill ${u.ativo ? "ok" : "bad"}">${u.ativo ? "Ativo" : "Inativo"}</span></td>
          <td><button class="btn-ghost" style="padding:5px 10px">Editar</button></td>
        </tr>`).join("")}</tbody>
      </table></div></div>`);
  };

  VIEWS.logs = (root) => {
    refTag(root, "Auditoria completa de ações · retenção de 12 meses.");
    root.insertAdjacentHTML("beforeend", `
      <div class="toolbar">
        <select><option>Todos os usuários</option>${M.usuarios.map((u) => `<option>${u.nome}</option>`).join("")}</select>
        <select><option>Todas as ações</option><option>Login</option><option>Edição</option><option>Exportação</option><option>Backup</option></select>
        <div class="spacer"></div><button class="btn-ghost" data-export>${I.download} Exportar logs</button></div>
      <div class="panel"><div class="table-wrap"><table class="data">
        <thead><tr><th>Data/Hora</th><th>Usuário</th><th>Ação</th><th>Módulo</th><th>Detalhe</th></tr></thead>
        <tbody>${M.logs.map((l) => `<tr><td>${l.time}</td><td><b>${l.usuario}</b></td><td><span class="pill info">${l.acao}</span></td><td>${l.modulo}</td><td class="muted">${l.detalhe}</td></tr>`).join("")}</tbody>
      </table></div></div>`);
    const e = root.querySelector("[data-export]"); if (e) e.addEventListener("click", () => toast("Logs exportados para análise.", true));
  };

  VIEWS.notificacoes = (root) => {
    refTag(root, "Central de notificações · IA, prazos, metas e comunicados.");
    const tipoIc = { crit: "alert", warn: "alert", info: "trend", ok: "check" };
    root.insertAdjacentHTML("beforeend", `
      <div class="toolbar"><div class="seg"><button class="active">Todas</button><button>Não lidas</button><button>Lidas</button></div><div class="spacer"></div><button class="btn-ghost">Marcar todas como lidas</button></div>
      <div class="panel">${M.notificacoes.map((n) => `<div class="alert-item ${n.tipo}">
        <div class="ai-ic">${I[tipoIc[n.tipo]]}</div>
        <div class="ai-body"><b>${n.titulo}</b><div class="ai-meta">${n.time} ${n.lida ? "" : "· <span style='color:var(--azul-600)'>não lida</span>"}</div></div>
      </div>`).join("")}</div>`);
  };

  VIEWS.perfil = (root) => {
    const u = getSession();
    const initials = u.nome.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
    refTag(root, "Dados pessoais, segurança e estatísticas individuais.");
    root.insertAdjacentHTML("beforeend", `
      <div class="grid-23">
        <div class="panel">
          <div class="panel-head"><h3>Dados do servidor</h3></div>
          <div style="display:flex;gap:16px;align-items:center;margin-bottom:16px">
            <div class="avatar" style="width:64px;height:64px;font-size:24px;border-radius:50%;background:linear-gradient(135deg,var(--azul-600),var(--verde-500));color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700">${initials}</div>
            <div><b style="font-size:18px;color:var(--azul-800)">${u.nome}</b><div class="muted">${u.perfil} · CIRETRAN Santarém</div></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
            <div class="field"><label>Nome completo</label><input value="${u.nome}"></div>
            <div class="field"><label>CPF</label><input value="***.456.789-**"></div>
            <div class="field"><label>E-mail</label><input value="${u.user}@ciretran.pa.gov.br"></div>
            <div class="field"><label>Setor</label><input value="Direção Geral"></div>
            <div class="field"><label>Nova senha</label><input type="password" placeholder="••••••••"></div>
            <div class="field"><label>Confirmar senha</label><input type="password" placeholder="••••••••"></div>
          </div>
          <button class="btn-solid" id="save-perfil">${I.check} Salvar alterações</button>
        </div>
        <div class="panel"><div class="panel-head"><h3>Minhas estatísticas</h3></div>
          ${kpiCard({ label: "Atendimentos no mês", value: fmt(486), icon: "ticket", trend: 4.2 })}
          <div style="height:12px"></div>
          ${kpiCard({ label: "Processos concluídos", value: fmt(318), icon: "check", color: "green", trend: 6.1 })}
          <div style="height:12px"></div>
          ${kpiCard({ label: "Tempo médio", value: "9 min", icon: "clock", color: "amber", trend: -1.0 })}
        </div>
      </div>`);
    const sb = root.querySelector("#save-perfil"); if (sb) sb.addEventListener("click", () => toast("Perfil atualizado com sucesso.", true));
    root.insertAdjacentHTML("beforeend", `<div class="panel"><button class="btn-ghost" id="logout-btn">${I.logout} Sair do sistema</button></div>`);
    root.querySelector("#logout-btn").addEventListener("click", logout);
  };

  VIEWS.config = (root) => {
    refTag(root, "Parâmetros operacionais e integrações. Acesso conforme perfil.");
    root.insertAdjacentHTML("beforeend", `
      <div class="grid-2">
        <div class="panel"><div class="panel-head"><h3>Parâmetros de atendimento</h3></div>
          <div class="field"><label>Meta de atendimentos/dia</label><input type="number" value="1300"></div>
          <div class="field"><label>Tempo máximo de espera (min)</label><input type="number" value="25"></div>
          <div class="field"><label>Intervalo de auto-refresh (s)</label><input type="number" value="60"></div>
        </div>
        <div class="panel"><div class="panel-head"><h3>Integração banco Ciretran</h3></div>
          <div class="field"><label>String de conexão</label><input value="Server=db.ciretran.pa.gov.br;Port=5432;Database=ciretran" type="password"></div>
          <div class="field"><label>Usuário do banco</label><input value="svc_ciretran"></div>
          <div class="field"><label>Senha</label><input type="password" value="••••••••••"></div>
          <span class="pill ok">${"Conexão ativa"}</span>
        </div>
      </div>
      <div class="panel"><div class="panel-head"><h3>Backup automático & notificações</h3></div>
        <div class="grid-2"><div class="field"><label>Frequência de backup</label><select><option>Diário (02h)</option><option>A cada 12h</option><option>Semanal</option></select></div>
        <div class="field"><label>Notificações por perfil</label><select><option>Todos os perfis</option><option>Apenas Diretor/Coordenador</option></select></div></div>
        <button class="btn-solid" id="save-cfg">${I.check} Salvar configurações</button>
      </div>`);
    root.querySelector("#save-cfg").addEventListener("click", () => toast("Configurações salvas.", true));
  };

  VIEWS.backup = (root) => {
    const u = getSession();
    if (u.perfil !== "Administrador") {
      placeholder(root, "lock", "Acesso restrito", "Esta área é exclusiva do perfil <b>Administrador</b>. Faça login com esse perfil para acessar o painel de infraestrutura.");
      return;
    }
    refTag(root, "Infraestrutura, backups e manutenção. Perfil Administrador.");
    root.insertAdjacentHTML("beforeend", `
      <div class="kpi-grid">
        ${kpiCard({ label: "Último backup", value: "06:00", icon: "database", color: "green", trend: null, sub: "concluído · hoje" })}
        ${kpiCard({ label: "Espaço em disco", value: "63%", icon: "database", color: "amber", trend: null, sub: "412 GB / 650 GB" })}
        ${kpiCard({ label: "Performance do BD", value: "98ms", icon: "activity", color: "green", trend: null, sub: "latência média" })}
        ${kpiCard({ label: "Erros (24h)", value: "3", icon: "alert", color: "red", trend: null, sub: "não críticos" })}
      </div>
      <div class="grid-2">
        <div class="panel"><div class="panel-head"><h3>Ferramentas de manutenção</h3></div>
          <div style="display:flex;flex-direction:column;gap:10px">
            <button class="btn-solid" id="bk-now">${I.database} Executar backup manual</button>
            <button class="btn-ghost">${I.refresh} Restaurar backup</button>
            <button class="btn-ghost">${I.activity} Otimizar banco de dados</button>
          </div></div>
        ${panel("Uso de recursos (24h)","ch-bk")}
      </div>`);
    root.querySelector("#bk-now").addEventListener("click", () => toast("Backup manual iniciado…", true));
    mkChart("ch-bk", { type: "line", data: { labels: ["00h","04h","08h","12h","16h","20h","24h"], datasets: [
      { label: "CPU %", data: [22,18,55,72,68,40,25], borderColor: C.azul, backgroundColor: C.azulC, fill: true, tension: .4 },
      { label: "Memória %", data: [40,38,60,75,70,55,45], borderColor: C.verde, tension: .4 }] }, options: { scales: { x: gridX, y: { ...axisNum, max: 100 } } } });
  };

  VIEWS.ajuda = (root) => {
    refTag(root, "Manual, tutoriais por módulo, FAQ e suporte.");
    const faqs = [
      ["Como gerar um relatório customizado?", "Acesse Central de Relatórios, defina os filtros (data, município, serviço) e clique em Gerar PDF/Excel/CSV."],
      ["Como interpretar o mapa de calor?", "No Mapa Oeste do Pará, o tamanho e a cor de cada círculo representam o volume total de serviços do município."],
      ["O que são os alertas de IA?", "São detecções automáticas de anomalias (filas, arrecadação) e previsões de demanda baseadas no histórico."],
      ["Como alterar minha senha?", "Acesse Meu Perfil, preencha os campos de nova senha e clique em Salvar alterações."],
    ];
    root.insertAdjacentHTML("beforeend", `
      <div class="toolbar"><input type="text" placeholder="Buscar na documentação..." style="flex:1;padding:10px 14px;border:1px solid var(--cinza-borda);border-radius:9px"><button class="btn-solid">${I.search} Buscar</button></div>
      <div class="grid-3">
        ${[["Primeiros passos","Guia de introdução ao painel"],["Tutoriais por módulo","Vídeos e passo a passo"],["Suporte técnico","suporte.ti@ciretran.pa.gov.br"]].map(([t, d]) => `<div class="panel" style="text-align:center"><div class="kpi-ic" style="margin:0 auto 10px">${I.help}</div><b style="color:var(--azul-800)">${t}</b><p class="muted" style="margin-top:6px">${d}</p></div>`).join("")}
      </div>
      <div class="panel"><div class="panel-head"><h3>Perguntas frequentes</h3></div>
        ${faqs.map(([q, a]) => `<div class="ai-suggest"><b>${q}</b><p>${a}</p></div>`).join("")}</div>`);
  };

  /* helpers para módulos de referência */
  function refTag(root, desc) {
    root.innerHTML = `<div class="tag-ref">Módulo de referência</div><p class="muted" style="margin:-6px 0 16px">${desc}</p>`;
  }
  function placeholder(root, icon, title, msg) {
    root.innerHTML = `<div class="panel"><div class="placeholder-card">${I[icon]}<h3>${title}</h3><p class="muted">${msg}</p></div></div>`;
  }

  /* ============================================================
     LOGOUT
     ============================================================ */
  function logout() {
    if (refreshTimer) clearInterval(refreshTimer);
    destroyCharts();
    clearSession();
    location.hash = "";
    $("#app").classList.remove("visible");
    $("#app").innerHTML = "";
    $("#login-screen").classList.remove("hidden");
    renderLogin();
  }

  /* ============================================================
     INIT
     ============================================================ */
  window.addEventListener("hashchange", () => { if (getSession() && $("#app").classList.contains("visible")) route(); });
  document.addEventListener("DOMContentLoaded", () => {
    setupChartDefaults();
    if (getSession()) enterApp();
    else renderLogin();
  });
})();
