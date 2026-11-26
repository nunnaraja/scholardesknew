import React, { useState } from 'react';
import {
  Download,
  ExternalLink,
  HelpCircle,
  Laptop,
  MonitorDown,
  ShieldAlert,
  ShieldCheck,
  X,
  FileCode,
  CheckCircle2,
  HardDrive,
  FolderArchive,
  ArrowRight,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { triggerBrowserDownload } from '../utils/fileDownload';

interface DesktopInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DesktopInstallModal: React.FC<DesktopInstallModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [activeTab, setActiveTab] = useState<'usb' | 'html' | 'unblock' | 'browser'>('usb');
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const handleDownloadZip = async () => {
    setDownloadNotice('Starting download of ScholarDesk Offline Package (.ZIP)...');
    const success = await triggerBrowserDownload(
      '/ScholarDesk-Desktop-Offline-Package.zip',
      'ScholarDesk-Desktop-Offline-Package.zip',
      [
        '/download/offline-package',
        '/ScholarDesk-Desktop-Setup.zip',
        '/ScholarDesk-USB-Portable.zip',
        '/download/offline-package.zip',
      ]
    );
    if (success) {
      setDownloadNotice('✅ Complete Offline Package downloaded! Check your Downloads folder.');
    } else {
      setDownloadNotice('Download initiated. If not prompted, please check browser pop-up permissions.');
    }
    setTimeout(() => setDownloadNotice(null), 6000);
  };

  const handleDownloadHtml = async () => {
    setDownloadNotice('Starting download of Standalone Portable HTML App...');
    const success = await triggerBrowserDownload(
      '/ScholarDesk-Offline-Desktop.html',
      'ScholarDesk-Offline-Desktop.html',
      ['/download/offline-html']
    );
    if (success) {
      setDownloadNotice('✅ Standalone App downloaded! Double-click the .html file anytime to run offline.');
    } else {
      setDownloadNotice('Download initiated. Please check your browser downloads.');
    }
    setTimeout(() => setDownloadNotice(null), 6000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-slate-900 border border-slate-750 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-850 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <HardDrive className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">ScholarDesk Offline Package (.ZIP / .HTML)</h3>
              <p className="text-xs text-slate-400">100% Offline • No Internet Required • WhatsApp Auto-Sender Included</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selectors */}
        <div className="flex border-b border-slate-800 bg-slate-900/60 px-4 pt-2 gap-2 text-xs overflow-x-auto">
          <button
            onClick={() => setActiveTab('usb')}
            className={`pb-2.5 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'usb'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FolderArchive className="w-4 h-4" />
            Offline Package (.ZIP)
          </button>
          <button
            onClick={() => setActiveTab('html')}
            className={`pb-2.5 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'html'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileCode className="w-4 h-4" />
            Standalone App (.HTML)
          </button>
          <button
            onClick={() => setActiveTab('unblock')}
            className={`pb-2.5 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'unblock'
                ? 'border-amber-500 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            Windows Unblock Guide
          </button>
          <button
            onClick={() => setActiveTab('browser')}
            className={`pb-2.5 px-3 font-semibold transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'browser'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <MonitorDown className="w-4 h-4" />
            1-Click Browser App
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs">
          {downloadNotice && (
            <div className="p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 font-semibold flex items-center gap-2.5 shadow-lg shadow-emerald-950/40">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>{downloadNotice}</span>
            </div>
          )}

          {/* OFFLINE PACKAGE TAB */}
          {activeTab === 'usb' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-slate-200 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  Complete Offline Package (.ZIP)
                </div>
                <p className="text-slate-300 leading-relaxed text-xs">
                  Everything you need to run ScholarDesk on any Windows computer or carry on a USB drive.
                  Includes permanent desktop shortcut installer, unblock scripts, and the <strong>updated WhatsApp multi-pulse auto-send engine (which automatically sends messages and never leaves them as drafts)</strong>.
                </p>
              </div>

              <div className="space-y-2.5">
                <h4 className="font-bold text-white text-xs uppercase tracking-wider text-slate-300">
                  What's Inside the Offline Package:
                </h4>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-850 border border-slate-800">
                  <span className="w-5 h-5 rounded-full bg-emerald-600/30 text-emerald-400 flex items-center justify-center font-bold shrink-0">1</span>
                  <div className="space-y-0.5">
                    <p className="font-semibold text-white">Install-ScholarDesk-Desktop.bat & Install-From-USB.vbs</p>
                    <p className="text-slate-400">Installs the app permanently on your PC and adds the ScholarDesk icon to your Desktop.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-850 border border-slate-800">
                  <span className="w-5 h-5 rounded-full bg-emerald-600/30 text-emerald-400 flex items-center justify-center font-bold shrink-0">2</span>
                  <div className="space-y-0.5">
                    <p className="font-semibold text-white">Unblock-All-Files.bat (Fixes Internet Security Blocks)</p>
                    <p className="text-slate-400">Double-click once to instantly remove all Windows security / Zone.Identifier flags from the app and Downloads folder.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-850 border border-slate-800">
                  <span className="w-5 h-5 rounded-full bg-emerald-600/30 text-emerald-400 flex items-center justify-center font-bold shrink-0">3</span>
                  <div className="space-y-0.5">
                    <p className="font-semibold text-white">ScholarDesk-Offline-Desktop.html (Standalone Portable App)</p>
                    <p className="text-slate-400">Can be double-clicked anytime to open the full ERP without installing anything.</p>
                  </div>
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-sm shadow-xl shadow-emerald-950/50 flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer border border-emerald-400/30"
                >
                  <Download className="w-5 h-5" />
                  <span>Download Complete Offline Package (.ZIP)</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadHtml}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white font-semibold text-xs border border-slate-700 flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
                >
                  <FileCode className="w-4 h-4 text-indigo-400" />
                  <span>Download Standalone Portable App (.HTML)</span>
                </button>
              </div>
            </div>
          )}

          {/* BROWSER INSTALL TAB */}
          {activeTab === 'browser' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-500/30 text-slate-200 space-y-2">
                <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
                  <ShieldCheck className="w-5 h-5 text-blue-400" />
                  Install Directly via Chrome / Edge (Recommended)
                </div>
                <p className="text-slate-300 leading-relaxed text-xs">
                  This installs ScholarDesk as a native Windows desktop app using Microsoft Edge or Google Chrome. 
                  <strong> It bypasses all Windows Defender / .bat blocking completely</strong> because it is 100% digitally secured by your browser!
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-850 border border-slate-800">
                  <span className="w-5 h-5 rounded-full bg-blue-600/30 text-blue-400 flex items-center justify-center font-bold shrink-0">1</span>
                  <div className="space-y-1">
                    <p className="font-semibold text-white">Click "Install App" Below</p>
                    <p className="text-slate-400">Or look in your browser address bar on the top-right for the small <strong>Install Icon</strong> (computer monitor with a down arrow).</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-850 border border-slate-800">
                  <span className="w-5 h-5 rounded-full bg-blue-600/30 text-blue-400 flex items-center justify-center font-bold shrink-0">2</span>
                  <div className="space-y-1">
                    <p className="font-semibold text-white">Click "Install" in the Browser Prompt</p>
                    <p className="text-slate-400">Windows will automatically create your Desktop shortcut and pin the app to your taskbar.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-850 border border-slate-800">
                  <span className="w-5 h-5 rounded-full bg-blue-600/30 text-blue-400 flex items-center justify-center font-bold shrink-0">3</span>
                  <div className="space-y-1">
                    <p className="font-semibold text-white">Works Permanently & Offline</p>
                    <p className="text-slate-400">The icon stays permanently on your desktop. Double-clicking it opens ScholarDesk directly in its own app window anytime.</p>
                  </div>
                </div>
              </div>

              {isInstallable ? (
                <button
                  onClick={async () => {
                    const res = await install();
                    if (res) onClose();
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-blue-900/40 flex items-center justify-center gap-2 transition active:scale-95"
                >
                  <MonitorDown className="w-5 h-5" />
                  <span>Install ScholarDesk on This PC Now</span>
                </button>
              ) : isInstalled ? (
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-center text-emerald-400 font-semibold flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>ScholarDesk is already installed as a desktop app! Check your Desktop or Start Menu.</span>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-slate-850 border border-slate-750 text-slate-300 text-center space-y-1">
                  <p className="font-semibold text-white">To install via browser:</p>
                  <p className="text-slate-400">In Chrome/Edge, click the <strong>three dots (⋮)</strong> menu in the top-right corner ➔ select <strong>"Install ScholarDesk"</strong>.</p>
                </div>
              )}
            </div>
          )}

          {/* UNBLOCK TAB */}
          {activeTab === 'unblock' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/30 text-slate-200 space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                  <ShieldAlert className="w-5 h-5 text-amber-400" />
                  Why Windows Shows "Windows protected your PC"
                </div>
                <p className="text-slate-300 leading-relaxed text-xs">
                  Windows SmartScreen automatically shows a warning whenever you download and run any setup script (like <code className="bg-slate-900 px-1 py-0.5 rounded text-amber-300">.bat</code>) from the internet because it has not seen it before. <strong>This is completely normal.</strong>
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-850 border border-slate-800 space-y-3">
                <h4 className="font-bold text-white text-xs uppercase tracking-wider text-amber-400">
                  How to Run It (Takes 2 Seconds):
                </h4>
                <ol className="space-y-2.5 list-decimal list-inside text-slate-300">
                  <li className="leading-relaxed">
                    Double-click <strong>Install-ScholarDesk-Desktop.bat</strong> (or <strong>Install-From-USB.vbs</strong>)
                  </li>
                  <li className="leading-relaxed">
                    When the blue screen appears, click: <br />
                    👉 <strong className="text-blue-400 underline cursor-pointer">"More info"</strong> (small text below the warning)
                  </li>
                  <li className="leading-relaxed">
                    A new button will appear at the bottom: <br />
                    👉 Click <strong className="text-emerald-400">"Run anyway"</strong>
                  </li>
                  <li className="leading-relaxed text-slate-400">
                    The installation will immediately complete and create your permanent Desktop shortcut!
                  </li>
                </ol>
              </div>

              <div className="p-4 rounded-xl bg-slate-850 border border-slate-800 space-y-2">
                <h4 className="font-bold text-white text-xs">If Chrome / Edge blocked the download itself:</h4>
                <p className="text-slate-400 leading-relaxed">
                  1. Press <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 font-mono text-[10px]">Ctrl + J</kbd> on your keyboard to open Downloads.<br />
                  2. Next to the file, click <strong>"Keep"</strong> (or <strong>"Keep anyway"</strong>).
                </p>
              </div>
            </div>
          )}

          {/* DIRECT HTML TAB */}
          {activeTab === 'html' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-slate-200 space-y-2">
                <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-indigo-400" />
                  Zero-Install Direct Offline HTML (Never Blocked)
                </div>
                <p className="text-slate-300 leading-relaxed text-xs">
                  Windows Defender and browsers <strong>NEVER block .html files</strong>! 
                  You can download this single file, save it directly on your USB stick, and double-click to launch the complete system 100% offline.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-850 border border-slate-800 space-y-2">
                <h4 className="font-bold text-white text-xs">How It Works:</h4>
                <ul className="space-y-1.5 list-disc list-inside text-slate-300">
                  <li>Contains the full ScholarDesk ERP (CSS, JavaScript, Student Database).</li>
                  <li>No installer, no command line, and no administrator permissions needed.</li>
                  <li>Double-click to open in any web browser anytime without internet.</li>
                  <li>All your student data, fees, and exams are automatically saved locally on that PC.</li>
                </ul>
              </div>

              <button
                type="button"
                onClick={handleDownloadHtml}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-bold text-sm shadow-lg shadow-indigo-950/40 flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
              >
                <Download className="w-5 h-5" />
                <span>Download Standalone ScholarDesk-Offline-Desktop.html (Portable)</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-850 flex items-center justify-between text-xs text-slate-400">
          <span>Need help? Contact School Admin Support</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-white font-medium transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
