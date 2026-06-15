# CIRETRAN · DETRAN-PA — Painel de Gestão (Oeste do Pará)

Protótipo navegável com **dados 100% mockados** (fictícios) do sistema de gestão da
Circunscrição Regional de Trânsito da região Oeste do Pará.

> ⚠️ Todos os números, nomes e registros são simulados, apenas para demonstração visual e de navegação.

## Como executar

Não precisa de build nem servidor. Basta abrir o arquivo:

```
web-ciretran/index.html
```

Dê duplo clique ou abra no navegador (Chrome/Edge/Firefox). As bibliotecas
(Chart.js e Leaflet) são carregadas via CDN, então é necessário **conexão com a internet**
na primeira abertura.

> Dica: para o mapa carregar os blocos (tiles) corretamente, abrir via navegador comum
> funciona. Se quiser servir localmente: `python -m http.server` dentro da pasta.

## Login (demo)

Qualquer **usuário/senha** é aceito. Selecione o **perfil** para ver as permissões:
- **Diretor**, **Coordenador**, **Servidor**, **Administrador**
- O painel **Backup & Manutenção** só abre com perfil **Administrador**.
- Há fluxo completo de **Esqueci minha senha** (3 etapas).

## Módulos implementados (protótipo)

| # | Módulo | Destaques |
|---|--------|-----------|
| 1 | **Login** | Logo institucional, perfis, recuperação de senha |
| 2 | **Dashboard Executivo** | 8 cards, 4 gráficos, filtros de período, auto-refresh 60s |
| 3 | **Habilitação** | Indicadores CNH, exames (médico/psi/teórico/prático), ranking por categoria |
| 4 | **Veículos** | Emplacamento/transferência/baixa, categorias, por município, export |
| 5 | **Vistoria** | Aprovadas/reprovadas, motivos, por vistoriador, pendentes com alerta de prazo |
| 7 | **Financeiro** | Receita dia/mês/ano, origem, meta × realizado, receita por serviço |
| 10 | **Mapa Interativo** | 12 municípios (Leaflet), mapa de calor, modal por município |
| 11 | **IA & Alertas** | Previsão 3 meses, alertas, sugestões automáticas, timeline |
| 12 | **Central de Relatórios** | Filtros avançados, modelos, export PDF/Excel/CSV, histórico |

## Módulos de referência (mockados de forma simplificada)

Infrações (6), Atendimento/Senhas (8), Produtividade (9), Recuperação de Senha (13),
Gestão de Usuários (14), Configurações (15), Logs de Auditoria (16), Perfil (17),
Notificações (18), Ajuda (19), Backup & Manutenção (20).

## Estrutura

```
web-ciretran/
├── index.html          # shell + CDNs
├── css/styles.css      # tema institucional azul/verde
├── js/
│   ├── data.js         # todos os dados mockados (gerador determinístico)
│   ├── icons.js        # ícones SVG
│   └── app.js          # SPA: login, router, views, gráficos, mapa
└── README.md
```

## Stack

HTML + CSS + JavaScript puro (sem framework/build) · [Chart.js](https://www.chartjs.org/) · [Leaflet](https://leafletjs.com/).
