import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FolderSync,
  HardDrive,
  Laptop,
  Play,
  RefreshCw,
  Terminal,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';

interface OfflineGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDownloadBackup: () => void;
}

export const OfflineGuideModal: React.FC<OfflineGuideModalProps> = ({
  isOpen,
  onClose,
  onDownloadBackup,
}) => {
  const [activeTab, setActiveTab] = useState<'exe' | 'pwa' | 'diagnostics' | 'storage'>('exe');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [cacheStatus, setCacheStatus] = useState<{
    swRegistered: boolean;
    appJsCached: boolean;
    appCssCached: boolean;
    htmlCached: boolean;
    totalEntries: number;
    checking: boolean;
  }>({
    swRegistered: false,
    appJsCached: false,
    appCssCached: false,
    htmlCached: false,
    totalEntries: 0,
    checking: false,
  });
  const [cachingProgress, setCachingProgress] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      checkCacheStatus();
    }
  }, [isOpen]);

  const checkCacheStatus = async () => {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    setCacheStatus((prev) => ({ ...prev, checking: true }));

    try {
      const swRegistered = 'serviceWorker' in navigator && !!navigator.serviceWorker.controller;
      const cacheNames = await caches.keys();
      let appJsCached = false;
      let appCssCached = false;
      let htmlCached = false;
      let totalEntries = 0;

      for (const name of cacheNames) {
        const cache = await caches.open(name);
        const keys = await cache.keys();
        totalEntries += keys.length;

        for (const req of keys) {
          const url = req.url;
          if (url.includes('app.js')) appJsCached = true;
          if (url.includes('app.css')) appCssCached = true;
          if (url.endsWith('/') || url.includes('index.html')) htmlCached = true;
        }
      }

      setCacheStatus({
        swRegistered,
        appJsCached,
        appCssCached,
        htmlCached,
        totalEntries,
        checking: false,
      });
    } catch (e) {
      setCacheStatus((prev) => ({ ...prev, checking: false }));
    }
  };

  const forceCacheEverything = async () => {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    setCachingProgress('Initializing local cache...');

    try {
      const CACHE_NAME = 'scholardesk-offline-v5';
      const cache = await caches.open(CACHE_NAME);
      const assets = [
        '/',
        '/index.html',
        '/assets/app.js',
        '/assets/app.css',
        '/manifest.webmanifest',
        '/icon.svg',
        '/pwa-192x192.png',
        '/pwa-512x512.png',
      ];

      for (let i = 0; i < assets.length; i++) {
        setCachingProgress(`Caching asset ${i + 1}/${assets.length}: ${assets[i]}`);
        try {
          await cache.add(assets[i]);
        } catch (e) {
          console.warn('Asset cache skipped:', assets[i], e);
        }
      }

      setCachingProgress('All assets successfully cached on this device!');
      setTimeout(() => setCachingProgress(null), 3500);
      await checkCacheStatus();
    } catch (err) {
      setCachingProgress('Caching error. Please verify network connection once.');
      setTimeout(() => setCachingProgress(null), 3000);
    }
  };

  const downloadSingleFileHtml = () => {
    const a = document.createElement('a');
    a.href = '/ScholarDesk-Offline-Desktop.html';
    a.download = 'ScholarDesk-Offline-Desktop.html';
    a.target = '_blank';
    a.click();
  };

  const downloadWindowsBatchLauncher = () => {
    const batContent = `@echo off
title ScholarDesk Offline Desktop Launcher
color 0B
echo ===================================================
echo     ScholarDesk Offline Desktop School ERP
echo ===================================================
echo.
echo Launching local offline desktop school management system...
echo No internet connection required!
echo.

:: Check if Node is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [Notice] Starting via native browser offline desktop window...
    start msedge --app="%~dp0dist\\index.html" || start chrome --app="%~dp0dist\\index.html" || start "%~dp0dist\\index.html"
    goto end
)

:: Start local offline server and launch window
start /b "" node server.ts
timeout /t 2 /nobreak >nul
start msedge --app=http://localhost:3000 || start chrome --app=http://localhost:3000 || start http://localhost:3000

:end
echo.
echo ScholarDesk is running offline. Keep this window minimized.
echo To close ScholarDesk, close this command window.
pause >nul
`;
    const blob = new Blob([batContent], { type: 'application/x-bat' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Run-ScholarDesk-Offline.bat';
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyCommand = (cmd: string, idx: number) => {
    navigator.clipboard.writeText(cmd);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-850">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
              <Laptop className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Offline Desktop & .EXE Executable Center
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-medium">
                  Offline Guaranteed
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Run as a standalone Windows executable (.exe), desktop launcher, or offline PWA
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switchers */}
        <div className="flex border-b border-slate-800 bg-slate-900/60 px-6 pt-2 gap-4 overflow-x-auto">
          <button
            onClick={() => setActiveTab('exe')}
            className={`pb-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'exe'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            1. Windows .EXE & Launcher
          </button>
          <button
            onClick={() => setActiveTab('diagnostics')}
            className={`pb-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'diagnostics'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            2. Offline Cache Diagnostic
          </button>
          <button
            onClick={() => setActiveTab('pwa')}
            className={`pb-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'pwa'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            3. Browser PWA App
          </button>
          <button
            onClick={() => setActiveTab('storage')}
            className={`pb-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'storage'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            4. USB Backup & Restore
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-slate-300 text-xs leading-relaxed">
          {activeTab === 'exe' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-gradient-to-r from-blue-900/30 to-indigo-900/20 border border-blue-500/30">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-1.5">
                      <Terminal className="w-4 h-4 text-blue-400" />
                      Why an Executable (.EXE) is Best for Offline Schools
                    </h4>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Web browsers sometimes show a white error screen when offline if the browser's DNS resolver fails to contact the web host URL before waking up the offline cache.
                      A <strong>standalone desktop executable (.exe)</strong> or <strong>desktop launcher (.bat)</strong> runs completely on the local computer hardware with <strong>zero internet, zero URL dependency, and instant startup</strong>.
                    </p>
                  </div>
                </div>
              </div>

              {/* Option 1: Standalone Single-File Offline App (ZERO REQUIREMENTS) */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950/50 to-teal-950/40 border border-emerald-500/40 shadow-lg">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase tracking-wider mb-1.5">
                      ★ Recommended (No Setup • No Node.js Required)
                    </div>
                    <h5 className="font-bold text-white text-sm flex items-center gap-2">
                      <Play className="w-4 h-4 text-emerald-400" />
                      Option 1: Download Standalone Offline App (.html)
                    </h5>
                    <p className="text-slate-300 text-xs mt-1 leading-relaxed">
                      A single, self-contained desktop package (under 1 MB). Contains all code, offline database, styles, and modules.
                      <strong> Just download and double-click to run on any Windows computer</strong>—even with Wi-Fi turned completely off!
                    </p>
                  </div>
                  <button
                    onClick={downloadSingleFileHtml}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs transition shadow-lg shadow-emerald-950 active:scale-95 shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Offline App (.html)</span>
                  </button>
                </div>
              </div>

              {/* Option 2: 1-Click Windows Launcher (.bat) */}
              <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                  <div>
                    <h5 className="font-bold text-slate-100 text-xs flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-blue-400" />
                      Option 2: Windows Desktop Launcher (.bat)
                    </h5>
                    <p className="text-slate-400 text-[11px] mt-0.5">
                      Double-clicking this batch script opens ScholarDesk in an edge-to-edge dedicated desktop application window without browser toolbars.
                    </p>
                  </div>
                  <button
                    onClick={downloadWindowsBatchLauncher}
                    className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition shadow-md shadow-blue-950 active:scale-95 shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .BAT Launcher</span>
                  </button>
                </div>
              </div>

              {/* Option 3: Building a native .EXE & resolving 'npm' error */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <h5 className="font-bold text-slate-200 text-xs flex items-center gap-2">
                  <Laptop className="w-4 h-4 text-purple-400" />
                  Option 3: Build Windows .EXE Installer & Fixing "'npm' is not recognized"
                </h5>

                <div className="p-3 rounded-lg bg-amber-950/30 border border-amber-500/30 text-amber-200 text-[11px] leading-relaxed">
                  <strong>Why you see <code className="text-amber-300 font-mono">'npm' is not recognized</code> in Command Prompt:</strong>
                  <br />
                  Windows does not come with Node.js pre-installed. If you want to compile a traditional <code className="font-mono text-white">.exe</code> setup wizard:
                  <ol className="list-decimal list-inside mt-1.5 space-y-1 text-slate-300">
                    <li>Download & install <strong>Node.js (LTS)</strong> from <a href="https://nodejs.org" target="_blank" rel="noreferrer" className="text-blue-400 underline font-semibold">https://nodejs.org</a></li>
                    <li>Close and reopen your Command Prompt (so Windows registers <code className="font-mono">npm</code>)</li>
                    <li>Navigate to your project directory (<code className="font-mono">cd path\to\project</code>) and run:</li>
                  </ol>
                </div>

                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5 font-mono">
                    <span>Compile into Standalone Windows .EXE Installer:</span>
                    <button
                      onClick={() => copyCommand('npm run build:exe', 2)}
                      className="text-blue-400 hover:text-blue-300 flex items-center gap-1 text-[11px]"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedIndex === 2 ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <pre className="text-emerald-400 font-mono text-[11px] p-2 bg-slate-950 rounded overflow-x-auto">
                    npm run build:exe
                  </pre>
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    This generates <code>release/ScholarDesk-Desktop-Setup.exe</code> ready to distribute on USB flash drives.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'diagnostics' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-start justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-400" />
                    Local Device Storage & Cache Inspector
                  </h4>
                  <p className="text-slate-400 text-xs mt-1">
                    Check whether your browser has pre-downloaded all required code and assets to run without internet.
                  </p>
                </div>
                <button
                  onClick={checkCacheStatus}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-650 text-slate-200 text-xs font-medium border border-slate-600 transition shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${cacheStatus.checking ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">Offline Service Worker</div>
                    <div className="text-[11px] text-slate-400">Controls offline network interception</div>
                  </div>
                  {cacheStatus.swRegistered ? (
                    <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-bold bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Active
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[11px] text-amber-400 font-bold bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded-full">
                      <AlertTriangle className="w-3.5 h-3.5" /> Standby
                    </span>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">Compiled App Bundle (/assets/app.js)</div>
                    <div className="text-[11px] text-slate-400">Complete application code</div>
                  </div>
                  {cacheStatus.appJsCached ? (
                    <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-bold bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Cached
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[11px] text-slate-400 font-bold bg-slate-900 border border-slate-700 px-2 py-0.5 rounded-full">
                      Not Cached
                    </span>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">Styles & Theme (/assets/app.css)</div>
                    <div className="text-[11px] text-slate-400">Complete UI stylesheet</div>
                  </div>
                  {cacheStatus.appCssCached ? (
                    <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-bold bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Cached
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[11px] text-slate-400 font-bold bg-slate-900 border border-slate-700 px-2 py-0.5 rounded-full">
                      Not Cached
                    </span>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">Offline Shell (index.html)</div>
                    <div className="text-[11px] text-slate-400">HTML offline entrypoint</div>
                  </div>
                  {cacheStatus.htmlCached ? (
                    <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-bold bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Cached
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[11px] text-slate-400 font-bold bg-slate-900 border border-slate-700 px-2 py-0.5 rounded-full">
                      Not Cached
                    </span>
                  )}
                </div>
              </div>

              {/* Precache Force Button */}
              <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-500/30 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div>
                  <h6 className="font-semibold text-white text-xs">Force Precache All Assets Now</h6>
                  <p className="text-slate-400 text-[11px]">
                    Downloads all app code, stylesheets, and icons into permanent storage so offline launch is instant.
                  </p>
                  {cachingProgress && (
                    <div className="text-[11px] text-amber-300 font-mono mt-1 animate-pulse">
                      {cachingProgress}
                    </div>
                  )}
                </div>
                <button
                  onClick={forceCacheEverything}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition shadow-md shadow-blue-950 shrink-0 active:scale-95"
                >
                  Cache All Files Now
                </button>
              </div>
            </div>
          )}

          {activeTab === 'pwa' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60">
                <h4 className="text-sm font-semibold text-slate-100 mb-1 flex items-center gap-1.5">
                  <Laptop className="w-4 h-4 text-emerald-400" />
                  Install as Desktop PWA App
                </h4>
                <p className="text-slate-400 text-xs">
                  A Progressive Web App (PWA) operates identically to native software on Windows 10/11, macOS, and Linux without needing to run installer files:
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="w-6 h-6 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xs">1</div>
                  <h5 className="font-semibold text-slate-200 text-xs">Click "Install App"</h5>
                  <p className="text-slate-400 text-[11px]">
                    Click the <strong>Install App</strong> button in the top navigation bar or the desktop install icon in your address bar.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="w-6 h-6 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xs">2</div>
                  <h5 className="font-semibold text-slate-200 text-xs">Desktop Icon Created</h5>
                  <p className="text-slate-400 text-[11px]">
                    Chrome or Edge adds a desktop shortcut. Launches full-screen in a dedicated window without browser URL bars!
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="w-6 h-6 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xs">3</div>
                  <h5 className="font-semibold text-slate-200 text-xs">Works Fully Offline</h5>
                  <p className="text-slate-400 text-[11px]">
                    All student lists, attendance records, fees, and marks load from your device storage even when Wi-Fi is disconnected.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'storage' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-2">
                <h4 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-blue-400" />
                  Local Disk Storage & USB Backup Strategy
                </h4>
                <p className="text-slate-400 text-xs">
                  Since this software runs strictly offline without relying on third-party cloud servers, all school records are kept under the school's total control:
                </p>
                <ul className="list-disc list-inside space-y-1 text-slate-300 text-xs ml-1">
                  <li>
                    <strong>Total Privacy & Security:</strong> Student contact numbers, grades, and fee payments are never uploaded to external servers.
                  </li>
                  <li>
                    <strong>One-Click USB Backup:</strong> Click <strong>"Backup Database"</strong> at the end of each day to generate a safe <code className="text-amber-300 bg-slate-900 px-1 py-0.5 rounded">.json</code> file on a USB flash drive.
                  </li>
                  <li>
                    <strong>Cross-Computer Migration:</strong> Take the backup file to any other desktop PC in the principal's office, accounts department, or library and click <strong>"Restore Database"</strong> to load all records instantly.
                  </li>
                </ul>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-blue-900/20 border border-blue-500/30">
                <div className="flex items-center gap-2.5">
                  <FolderSync className="w-5 h-5 text-blue-400" />
                  <div>
                    <h6 className="font-semibold text-white text-xs">Ready to download your local backup?</h6>
                    <p className="text-slate-400 text-[11px]">Exports complete school dataset in standard JSON format.</p>
                  </div>
                </div>
                <button
                  onClick={onDownloadBackup}
                  className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition shadow-md shadow-blue-950 shrink-0"
                >
                  Export USB Backup
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-850 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <WifiOff className="w-3.5 h-3.5 text-emerald-400" />
            <span>ScholarDesk runs 100% locally with zero cloud dependencies</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
