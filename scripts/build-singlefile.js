import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const distDir = path.join(rootDir, 'dist');
const assetsDir = path.join(distDir, 'assets');

if (!fs.existsSync(distDir)) {
  console.error('[build-singlefile] dist directory not found!');
  process.exit(1);
}

const cssContent = fs.readFileSync(path.join(assetsDir, 'app.css'), 'utf-8');
const jsContent = fs.readFileSync(path.join(assetsDir, 'app.js'), 'utf-8');

// Load base64 png icon
const iconPngPath = path.join(rootDir, 'public', 'pwa-192x192.png');
let iconPngBase64 = '';
if (fs.existsSync(iconPngPath)) {
  iconPngBase64 = fs.readFileSync(iconPngPath).toString('base64');
}

// Escape any closing script tag inside JS
const safeJsContent = jsContent.replace(/<\/script>/gi, '<\\/script>');

const singleHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>ScholarDesk Offline Desktop School ERP</title>
    <meta name="description" content="Offline-first school ERP. 100% functional without internet." />
    ${iconPngBase64 ? `
    <link rel="icon" type="image/png" sizes="192x192" href="data:image/png;base64,${iconPngBase64}" />
    <link rel="icon" type="image/png" sizes="512x512" href="data:image/png;base64,${iconPngBase64}" />
    <link rel="shortcut icon" type="image/png" href="data:image/png;base64,${iconPngBase64}" />
    <link rel="apple-touch-icon" href="data:image/png;base64,${iconPngBase64}" />` : ''}
    <style>
      ${cssContent}
    </style>
  </head>
  <body class="bg-slate-900 text-slate-100 antialiased selection:bg-blue-600 selection:text-white" style="background-color: #0f172a; margin: 0;">
    <div id="root">
      <div id="offline-splash-loader" style="min-height: 100vh; background-color: #0f172a; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; text-align: center; box-sizing: border-box;">
        <div style="width: 56px; height: 56px; border-radius: 16px; background: linear-gradient(135deg, #2563eb, #d97706); display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 20px; margin-bottom: 16px; box-shadow: 0 10px 25px rgba(37,99,235,0.3); color: white;">
          SPA
        </div>
        <h1 style="font-size: 20px; font-weight: 700; margin: 0 0 6px 0; color: #ffffff;">ScholarDesk Offline Desktop</h1>
        <p style="font-size: 13px; color: #94a3b8; margin: 0 0 24px 0; max-width: 320px; line-height: 1.5;">Starting local school ERP database...</p>
        <div style="width: 28px; height: 28px; border: 3px solid rgba(255,255,255,0.1); border-top-color: #3b82f6; border-radius: 50%; animation: scholardesk-spin 0.8s linear infinite;"></div>
        <style>@keyframes scholardesk-spin{to{transform:rotate(360deg)}}</style>
      </div>
    </div>
    <script type="module">
      ${safeJsContent}
    </script>
  </body>
</html>`;

fs.writeFileSync(path.join(distDir, 'ScholarDesk-Offline-Desktop.html'), singleHtml);
fs.writeFileSync(path.join(rootDir, 'public', 'ScholarDesk-Offline-Desktop.html'), singleHtml);

console.log('[build-singlefile] Successfully generated standalone ScholarDesk-Offline-Desktop.html (' + Math.round(singleHtml.length / 1024) + ' KB)');
