# The Velvet Protocol: Design System & Style Guide

O **Velvet Protocol** é a linguagem de design utilizada neste projeto, baseada em preceitos de contraste sofisticado (dark surfaces com high-contrast text em áreas principais, mesclado com light mode para dados), tipografia de alta legibilidade, bordas suavizadas e estados fluidos com micro-interações.

## 1. Princípios Básicos

- **Sem Bordas Rígidas (Borderless Design):** Ao invés de usar bordas fortes (`border: 1px solid #000`), a separação de conteúdo é feita através de **Color Background Shifts** (ex: mudanças sutis de `#0d0e12` para `#0d0e12` no Dark Mode, ou `#ffffff` para `#c5c5d4` no Light Mode). 
- **Bordas Suavizadas (Eased Radii):** Elementos interativos utilizam `border-radius` variando entre `0.375rem` (sm) para inputs/botões até `0.875rem` (lg) para modais e cartões maiores. As quinas nunca são 100% afiadas.
- **Transições Fluidas:** Todas as interações contêm `transition: all 250ms cubic-bezier(0.4, 0, 0.2, 1);` para sensação premium e orgânica.
- **Alto Contraste:** Textos brancos ou off-whites em fundos escuros; textos grafite (#000000, #000000) em fundos claros. O "preto" nunca é `#000000`, mas sim variantes de chumbo/carvão (ex: `#0d0e12`).

---

## 2. Paleta de Cores (Design Tokens)

O projeto baseia-se em *surfaces* lógicas mapeadas em CSS Custom Properties.

### Surfaces (Dark Theme - Main UI)
- `--surface: #0d0e12` (Fundo Principal para Topbar e Sidebar)
- `--surface-container-lowest: #0d0e12`
- `--surface-container-low: #0d0e12`
- `--surface-container: #0d0e12`
- `--surface-container-high: #0d0e12`
- `--surface-container-highest: #0d0e12`

### Surfaces (Light Theme - Tabelas e Dados)
Para leitura prolongada de dados densos (como CRM), a paleta clareia usando tons de zinco:
- Background base: `#d1d1e0` (Fundo de tudo)
- Background cards (contraste): `#c5c5d4`
- Hover state: `#c5c5d4`
- Borders leves: `#c5c5d4`
- Textos principais: `#000000` e `#000000`
- Textos secundários: `#000000` e `#000000`

### Cores de Marca & Ação
- `--primary: #ad282f` (Cor de destaque: Botões, ações, highlights, ícones)
- `--on-primary: #ffffff`
- `--tertiary: #ad282f`
- **Sucesso/Aviso/Erro:** Todas as cores auxiliares e status também usam `#ad282f` estritamente, conforme as regras de limitação cromática do projeto.

---

## 3. Tipografia

- **Font Display (Títulos):** `Manrope, sans-serif` — Geométrico, limpo e ótimo para high-impact headers.
- **Font Body (Texto):** `Inter, sans-serif` — Altamente legível em telas e dados densos.

### Type Scale
- `--headline-lg: 1.75rem` (28px) — Títulos de páginas
- `--headline-md: 1.5rem` (24px) — Valores em stats cards
- `--title-lg: 1.25rem` (20px) — Modais
- `--body-md: 1rem` (16px) — Texto geral
- `--body-sm: 0.875rem` (14px) — Células de tabela
- `--label-lg: 0.875rem` (14px, weight: 600/700) — Botões
- `--label-md: 0.75rem` (12px, text-transform: uppercase) — Headers de tabelas, labels de stats.

---

## 4. Componentes

### Botões
**Primário:** Fundo em gradiente suave `linear-gradient(135deg, var(--primary) 0%, #661f22 100%)`. Texto branco. Efeito hover de subida (`translateY(-1px)`) com brilho.  
**Secundário (Light Mode):** Fundo `#c5c5d4`, texto grafite. Hover escurece para `#c5c5d4`. Borda de 1px apenas para bounding box invisível e suporte de contraste.

### Tabelas (Data Grids)
- Sem grids internos rígidos; usa-se apenas divisórias horizontais inferiores super finas (`#c5c5d4`).
- Cabeçalhos (`th`) uppercase, fonte menorez, cor esmaecida (`#000000`), sem bg blocky. Fundo cinza gelo (`#ffffff`).
- Hover highlights inteiros da linha (row-level focus).

### Modais (Glassmorphism + Elevation)
- Fundo `rgba(0, 0, 0, 0.5)` com `backdrop-filter: blur(8px)`.
- Caixa do modal: Fundo sólido com shadow difusa `box-shadow: var(--shadow-lg), 0 0 80px rgba(173, 40, 47, 0.06)` garantindo elevação dramática, mas natural.

### Loading States (Shimmer)
O sistema evita loaders em loop ou spinners onde possível, preferindo **Skeleton Shimmers** que bloqueiam layout (evita reflow) com um gradiente linear animado indo de 25% a 75% infinito.

---

## 5. Aplicação no CSS

Use sempre os design tokens mapeados no `:root` do `index.css`.  
Espaçamentos (margens/paddings) são estritos:
- `--space-xs: 0.25rem` (4px)
- `--space-sm: 0.5rem` (8px)
- `--space-md: 1rem` (16px)
- `--space-lg: 1.5rem` (24px)
- `--space-xl: 2rem` (32px)

Exemplo de uso:
```css
.card {
  padding: var(--space-lg);
  background: var(--surface-container);
  border-radius: var(--radius-md);
  transition: all var(--transition-normal);
}
```
