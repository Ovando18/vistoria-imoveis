# Vistoria de Imóveis (PWA)

Painel de vistoria de imóveis para locação, com **vistoria de entrada** e **vistoria de saída comparada item por item**, laudo em PDF com o logotipo da imobiliária, e funcionamento offline no celular.

> **Fase 1 (atual):** tudo roda no navegador, sem servidor. Os dados ficam no próprio aparelho (IndexedDB).
> Fase 2: sugestão da IA na comparação · Fase 3: servidor, login e e-mail · Fase 4: app Android/iOS.

## Requisitos

- [Node.js](https://nodejs.org/) 20 ou mais recente (testado com o 22)

## Como rodar

```bash
npm install
npm run dev
```

Abra o endereço que aparecer (ex.: `http://localhost:5173`).

### Testar no celular (mesma rede Wi-Fi)

```bash
HTTPS=1 npm run dev          # no Windows (PowerShell): $env:HTTPS=1; npm run dev
```

1. No terminal aparece um endereço **Network**, por exemplo `https://192.168.0.10:5173`.
2. Abra esse endereço no navegador do celular.
3. O navegador vai avisar que o certificado não é confiável (é um certificado de teste gerado na hora). Toque em **Avançado → Continuar**.
4. Para instalar como app: Chrome (Android) → menu ⋮ → **Instalar app**; Safari (iPhone) → Compartilhar → **Adicionar à Tela de Início**.

**Por que HTTPS?** O navegador só libera **GPS**, **modo offline** e algumas funções de segurança em páginas HTTPS. Sem HTTPS o app funciona, mas as fotos ficam sem localização.

Se o celular não abrir o endereço, verifique se o firewall do computador permite conexões na porta 5173.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Roda em modo desenvolvimento (recarrega ao salvar) |
| `npm test` | Roda os testes da lógica central (`src/core`) |
| `npm run build` | Confere os tipos e gera a versão final em `dist/` |
| `npm run preview` | Abre a versão final localmente (com service worker / offline) |

## Primeiro uso (roteiro de teste)

1. **Ajustes → Criar dados de EXEMPLO** (cria imobiliária, avaliador, locador, locatário, imóvel e contrato marcados como EXEMPLO). Envie um logotipo e salve.
2. **Início →** toque no contrato **→ Iniciar vistoria de entrada**.
3. Em cada ambiente: tire fotos (📷 Câmera ou 🖼️ Galeria), marque ✅ / ❌ / N/A e escreva observações. Tudo é salvo automaticamente.
4. **Revisar e finalizar →** colete as assinaturas → **Finalizar vistoria e gerar laudo**. Baixe ou compartilhe o PDF.
5. Volte ao contrato → **Iniciar vistoria de saída**. Agora cada item mostra a entrada (à esquerda) e a saída (à direita).
6. Finalize a saída: o laudo comparativo lista as **não conformidades novas**.
7. **Ajustes → Exportar backup** para guardar tudo num `.zip`.

## Estrutura

```
src/
├── core/        Lógica pura (sem React): tipos, validações, checklist, regras, fotos, laudo.
├── db/          Banco local (Dexie), ações, backup e dados de exemplo.
├── pdf/         Montagem dos dados e layout do laudo (@react-pdf/renderer).
└── ui/          Telas (paginas/), componentes e hooks.
netlify/functions/   (vazio) — IA e e-mail entram nas Fases 2 e 3.
```

## Publicação no GitHub Pages (Fase 1)

O endereço é **https://ovando18.github.io/vistoria-imoveis/**.

A cada envio (push) para a branch `main`, o GitHub Actions roda os testes, gera o site e publica (arquivo `.github/workflows/pages.yml`). O andamento aparece na aba **Actions** do repositório.

Ativação, feita uma vez só: em **Settings → Pages → Build and deployment → Source**, escolha **GitHub Actions**.

Detalhes técnicos:
- No Pages o app fica dentro da pasta `/vistoria-imoveis/`. A variável `BASE_PATH` avisa isso ao Vite durante o build. No computador ela não é usada.
- O Pages não conhece as rotas do app (ex.: `/vistorias/123`). Por isso o workflow copia o `index.html` para `404.html`, e assim o próprio app abre a tela certa.

Lembrete: nesta fase os dados ficam **no aparelho de quem usa**, não no GitHub.

### Fases 2 e 3

A IA e o e-mail precisam de um servidor que guarde as chaves em segredo, e o GitHub Pages só hospeda arquivos. Nessas fases o app passa para o **Netlify** (Functions). O arquivo `public/_redirects` já está pronto para isso.

## Segurança e privacidade

- Chaves de API (Fases 2 e 3) ficam **somente** em variáveis de ambiente do Netlify. Veja `.env.example`. O arquivo `.env` nunca deve ir para o GitHub.
- Dados pessoais (CPF, RG, fotos) ficam no aparelho; o backup `.zip` também contém esses dados: guarde-o com cuidado.
