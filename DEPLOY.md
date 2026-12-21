# Despliegue gratuito: Cloudflare Pages o GitHub Pages

Todo el proyecto usa rutas relativas (`./`), por lo que funciona igual en la raíz de un dominio (`https://impulsocero.pages.dev`) y en una subruta de repositorio (`https://tu-usuario.github.io/impulso-cero/`).

## 1. Subir el proyecto a GitHub

```bash
git init
git add .
git commit -m "Versión inicial PWA ImpulsoCeroApp"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/impulso-cero.git
git push -u origin main
```

## 2. Opción A — Cloudflare Pages (recomendada)

1. Entra al panel de Cloudflare y abre **Workers & Pages -> Create -> Pages -> Connect to Git**.
2. Selecciona tu repositorio `impulso-cero`.
3. Captura estos valores exactos de compilación:
   - **Production branch:** `main`
   - **Framework preset:** `None`
   - **Build command:** `npm run build`
   - **Build output directory:** `public`
4. Pulsa **Save and Deploy**. El archivo `public/_headers` se aplica automáticamente sobre `sw.js` (`Cache-Control: no-cache`) y `manifest.webmanifest`.

Para desplegar directo desde terminal usando `wrangler.toml`:

```bash
npm install
npm run deploy:cf
```

## 3. Opción B — GitHub Pages (automático con GitHub Actions)

1. En tu repositorio de GitHub abre **Settings -> Pages**.
2. En **Build and deployment -> Source**, elige **GitHub Actions**.
3. Ve a la pestaña **Actions**, selecciona **Desplegar PWA en GitHub Pages** y pulsa **Run workflow** (los siguientes `git push` a `main` lo disparan solos).
4. El flujo `.github/workflows/deploy-pages.yml` compila TypeScript hacia `public/dist` y publica `./public` respetando `public/.nojekyll`.

## 4. Verificación rápida al abrir la URL publicada

- **Cambio de tema y logos:** Pulsa **Día / Oscuro** arriba a la derecha y confirma que alternen `logo-claro.png` y `logo-oscuro.png`.
- **Instalación PWA:** Abre la URL en Chrome (Android) o Safari (iOS) y verifica el nombre **ImpulsoCero** y el ícono `icon-512.png`.
- **Actualizaciones futuras:** Cada vez que cambies archivos estáticos de `public/`, sube el número de `CACHE_NAME` en `public/sw.js` (actualmente `"impulso-cero-pwa-v2"`).
