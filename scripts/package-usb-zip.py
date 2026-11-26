import zipfile
import os

dist_dir = os.path.join(os.path.dirname(__file__), '..', 'dist')
public_dir = os.path.join(os.path.dirname(__file__), '..', 'public')
root_dir = os.path.join(os.path.dirname(__file__), '..')

readme_content = """===============================================================================
    SCHOLARDESK OFFLINE DESKTOP SCHOOL ERP (USB DRIVE CARRYING & SETUP PACK)
===============================================================================

No Internet Required * Zero Setup Hassle * Permanent Desktop Icon

HOW TO USE THIS USB DRIVE PACK:
-------------------------------
You can copy this folder to any USB Pendrive and carry it to any Windows PC!

OPTION 1 (RECOMMENDED): INSTALL PERMANENT DESKTOP APP ONTO THIS PC
------------------------------------------------------------------
Double-click:
👉 "Install-From-USB.vbs"   (or "Install-ScholarDesk-Desktop.bat")

1. Click "Yes" on the confirmation prompt.
2. The installer automatically:
   - Copies ScholarDesk into the PC's local storage.
   - Places the "ScholarDesk School ERP" icon permanently on the PC Desktop.
   - Puts ScholarDesk in the Windows Start Menu.
   - Opens the application in a dedicated standalone app window.
3. Once installed, YOU CAN SAFELY UNPLUG AND REMOVE THE USB DRIVE!
   The software will stay permanently on that computer and work 100% offline.


OPTION 2: RUN DIRECTLY FROM USB (WITHOUT INSTALLING ANYTHING)
-------------------------------------------------------------
If you just want to plug in the USB and run ScholarDesk on any computer:
👉 Double-click "ScholarDesk-Portable.html" (or "ScholarDesk.exe")!
- Launches instantly in any web browser.
- No installation or admin permissions required.
- 100% Offline.


LICENSE KEY ACTIVATION (ON FIRST INSTALL):
-------------------------------------------
Enter your software License Key upon initial launch.
Default trial license grants 10 Working Days: LICENSE-10D-TRIAL
(Or click "Use Default (10 Days)" on the License Entry screen)

DEFAULT USER LOGINS:
--------------------
- Administrator: admin / adminpassword123
- Teacher: teacher / teacherpassword123
(Both Admin and Teacher can change/reset their password inside the app or from the login screen)

WHATSAPP AUTOMATED SENDER:
--------------------------
To send WhatsApp messages to parents:
1. Open WhatsApp Desktop or WhatsApp Web on your PC.
2. Run the downloaded WhatsApp .bat bot or use Direct In-App Auto-Pilot in ScholarDesk.
3. The multi-pulse engine delivers each message and never leaves text as a draft.

===============================================================================
"""

files_to_pack = [
    ('Install-From-USB.vbs', os.path.join(public_dir, 'Install-From-USB.vbs')),
    ('Install-ScholarDesk-Desktop.bat', os.path.join(public_dir, 'Install-ScholarDesk-Desktop.bat')),
    ('Unblock-All-Files.bat', os.path.join(public_dir, 'Unblock-All-Files.bat')),
    ('create-shortcut.vbs', os.path.join(public_dir, 'create-shortcut.vbs')),
    ('ScholarDesk-App.vbs', os.path.join(public_dir, 'ScholarDesk-App.vbs')),
    ('Uninstall-ScholarDesk.bat', os.path.join(public_dir, 'Uninstall-ScholarDesk.bat')),
    ('ScholarDesk.exe', os.path.join(dist_dir, 'ScholarDesk.exe')),
    ('ScholarDesk-Portable.html', os.path.join(dist_dir, 'ScholarDesk-Offline-Desktop.html')),
    ('ScholarDesk.html', os.path.join(dist_dir, 'ScholarDesk-Offline-Desktop.html')),
    ('ScholarDesk-Offline-Desktop.html', os.path.join(dist_dir, 'ScholarDesk-Offline-Desktop.html')),
    ('Run-ScholarDesk-Offline.bat', os.path.join(dist_dir, 'Run-ScholarDesk-Offline.bat')),
    ('app.ico', os.path.join(public_dir, 'app.ico')),
]

for out_dir in [dist_dir, public_dir]:
    zip_path = os.path.join(out_dir, 'ScholarDesk-USB-Portable.zip')
    installer_zip_path = os.path.join(out_dir, 'ScholarDesk-Desktop-Setup.zip')
    usb_setup_path = os.path.join(out_dir, 'ScholarDesk-USB-Setup.zip')
    offline_package_path = os.path.join(out_dir, 'ScholarDesk-Desktop-Offline-Package.zip')
    for target_zip in [zip_path, installer_zip_path, usb_setup_path, offline_package_path]:
        with zipfile.ZipFile(target_zip, 'w', zipfile.ZIP_DEFLATED) as zipf:
            for arcname, filepath in files_to_pack:
                if os.path.exists(filepath):
                    zipf.write(filepath, arcname=arcname)
            zipf.writestr('README-INSTALL.txt', readme_content)
            zipf.writestr('README-USB-GUIDE.txt', readme_content)
        print(f"[package-installer] Created {target_zip} ({os.path.getsize(target_zip)} bytes)")
