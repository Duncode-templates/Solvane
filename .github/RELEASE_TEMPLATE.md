# solvane Desktop (__TAG__)

**solvane** is a Windows desktop companion that connects with your personal Solvane Application Key (`solv_app_...`), loads queued websites silently inside an isolated muted background window (including sites that block browser iframes), runs automated scrolling and safe clicks over a 20-second timer, tracks your Oranges balance and Pages Surfed live, displays your public IP and country flag, and enforces a single active surf session per IP address.

## Downloads — Pick Your Windows Version

| Windows Version | Architecture | Edition | File |
| --- | --- | --- | --- |
| **Windows 10 / Windows 11** *(Recommended)* | 64-bit (`x64`) | **Installer** (shortcuts & uninstall) | `solvane-__VERSION__-win10-11-x64-setup.exe` |
| **Windows 10 / Windows 11** *(Recommended)* | 64-bit (`x64`) | **Portable** (run directly, no install) | `solvane-__VERSION__-win10-11-x64-portable.exe` |
| **Windows 11 ARM** | `ARM64` | **Portable** (run directly, no install) | `solvane-__VERSION__-win10-11-arm64-portable.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy Electron 22)* | 64-bit (`x64`) | **Installer** | `solvane-__VERSION__-win7-8-x64-setup.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy Electron 22)* | 64-bit (`x64`) | **Portable** | `solvane-__VERSION__-win7-8-x64-portable.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy Electron 22)* | 32-bit (`ia32`) | **Installer** | `solvane-__VERSION__-win7-8-ia32-setup.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy Electron 22)* | 32-bit (`ia32`) | **Portable** | `solvane-__VERSION__-win7-8-ia32-portable.exe` |
| **Integrity Check** | All | SHA-256 Checksums | `SHA256SUMS.txt` |

> **Note on Windows 7 / 8 / 8.1:** Modern Electron 23+ dropped Windows 7/8 support, so the legacy build is packaged separately with **Electron 22.3.27** (Chromium 108) for broad Windows 7/8/8.1 compatibility. Windows 10 and 11 users should always choose the `win10-11` build for the latest Chromium engine and security fixes.

---

## Installation & Setup Process

1. **Download the right `.exe`** from the **Assets** section below.
   - Not sure if Windows is 64-bit or 32-bit? Open **Settings → System → About** (or **Control Panel → System** on Windows 7) and check *System type*.
2. **Run the installer or portable app:**
   - If Windows Defender SmartScreen displays *"Windows protected your PC"* (common for unsigned GitHub builds), click **More info** → **Run anyway**.
   - For **Installer** (`-setup.exe`), follow the wizard to install solvane and create Desktop/Start Menu shortcuts.
   - For **Portable** (`-portable.exe`), move the file anywhere you like and double-click to launch.
3. **Sign in with your Application Key:**
   - Open your Solvane web dashboard and copy your key from the **Key** tab (starts with `solv_app_`).
   - Paste the key into solvane on first launch and click **Continue**.
4. **Start surfing:**
   - solvane automatically fetches active links, loads each site silently in a muted isolated background window, waits for the page to finish loading, performs scrolling and safe clicks while displaying live status under **Activity**, and runs a 20-second timer per site.
   - Use **View Page / Hide Page** on the Activity card anytime you want to inspect the background window.
   - Use **Pause / Resume** to control surfing. Only one active surf session is allowed per IP address.
   - Use the top-right user menu to **Sync Balance** or **Change Application Key**.

---

## Verify File Checksum (Optional — PowerShell)

```powershell
Get-FileHash -Algorithm SHA256 .\solvane-__VERSION__-win10-11-x64-setup.exe
```

Compare the output hash with the matching line in `SHA256SUMS.txt`.
