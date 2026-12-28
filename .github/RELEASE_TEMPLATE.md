# solvane Desktop (__TAG__)

**solvane** is a cross-platform desktop companion (Windows, macOS, and Linux) that connects with your personal Solvane Application Key (`solv_app_...`), loads queued websites silently inside an isolated muted background window (including sites that block browser iframes), runs automated scrolling and safe clicks over a 20-second timer, tracks your Oranges balance and Pages Surfed live, displays your public IP and country flag, and enforces a single active surf session per IP address.

---

## Downloads — Pick Your Operating System

### Windows
| Windows Version | Architecture | Edition | File |
| --- | --- | --- | --- |
| **Windows 10 / Windows 11** *(Recommended)* | 64-bit (`x64`) | **Installer** (shortcuts & uninstall) | `solvane-__VERSION__-win10-11-x64-setup.exe` |
| **Windows 10 / Windows 11** *(Recommended)* | 64-bit (`x64`) | **Portable** (run directly, no install) | `solvane-__VERSION__-win10-11-x64-portable.exe` |
| **Windows 11 ARM** | `ARM64` | **Portable** (run directly, no install) | `solvane-__VERSION__-win10-11-arm64-portable.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy Electron 22)* | 64-bit (`x64`) | **Installer** | `solvane-__VERSION__-win7-8-x64-setup.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy Electron 22)* | 64-bit (`x64`) | **Portable** | `solvane-__VERSION__-win7-8-x64-portable.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy Electron 22)* | 32-bit (`ia32`) | **Installer** | `solvane-__VERSION__-win7-8-ia32-setup.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy Electron 22)* | 32-bit (`ia32`) | **Portable** | `solvane-__VERSION__-win7-8-ia32-portable.exe` |

### macOS
| Mac Type | Architecture | Edition | File |
| --- | --- | --- | --- |
| **Apple Silicon (M1 / M2 / M3 / M4)** | `arm64` | **Disk Image** (`.dmg`) | `solvane-__VERSION__-mac-arm64.dmg` |
| **Apple Silicon (M1 / M2 / M3 / M4)** | `arm64` | **ZIP Archive** | `solvane-__VERSION__-mac-arm64.zip` |
| **Intel Mac** | `x64` | **Disk Image** (`.dmg`) | `solvane-__VERSION__-mac-x64.dmg` |
| **Intel Mac** | `x64` | **ZIP Archive** | `solvane-__VERSION__-mac-x64.zip` |

### Linux
| Linux Distribution | Architecture | Edition | File |
| --- | --- | --- | --- |
| **Any Linux** | `x64` | **AppImage** (universal, no install) | `solvane-__VERSION__-linux-x64.AppImage` |
| **Ubuntu / Debian** | `x64` | **DEB Package** | `solvane-__VERSION__-linux-x64.deb` |
| **Any Linux (ARM64)** | `arm64` | **AppImage** (universal, no install) | `solvane-__VERSION__-linux-arm64.AppImage` |
| **Ubuntu / Debian (ARM64)** | `arm64` | **DEB Package** | `solvane-__VERSION__-linux-arm64.deb` |

### Integrity Verification
- `SHA256SUMS.txt` — SHA-256 checksums for every Windows, macOS, and Linux release file.

> **Note on Windows 7 / 8 / 8.1:** Modern Electron 23+ dropped Windows 7/8 support, so the legacy Windows build is packaged separately with **Electron 22.3.27** (Chromium 108). Windows 10/11, macOS, and Linux builds run on **Electron 33**.

---

## Installation & Setup Process

### Windows
1. Download the `.exe` matching your Windows version and architecture (**Settings → System → About** or **Control Panel → System**).
2. If Windows SmartScreen says *"Windows protected your PC"*, click **More info → Run anyway**.
3. Run `-setup.exe` to install with shortcuts, or double-click `-portable.exe` to launch directly.

### macOS
1. Download the `.dmg` for **Apple Silicon (`arm64`)** or **Intel (`x64`)**, open it, and drag **solvane** into **Applications**.
2. Since GitHub builds are unsigned, on first launch **Control-click (Right-click) solvane.app → Open → Open**, or run in Terminal:
   ```bash
   xattr -cr /Applications/solvane.app
   ```

### Linux
- **AppImage (recommended for any distro):**
  ```bash
  chmod +x solvane-__VERSION__-linux-x64.AppImage
  ./solvane-__VERSION__-linux-x64.AppImage
  ```
- **Debian / Ubuntu (`.deb`):**
  ```bash
  sudo apt install ./solvane-__VERSION__-linux-x64.deb
  ```

### Connect & Surf (All Platforms)
1. Open your Solvane web dashboard and copy your Application Key from the **Key** tab (starts with `solv_app_`).
2. Paste the key into **solvane** and click **Continue**.
3. solvane loads each queued site silently in a muted isolated background window, waits for the page to finish loading, performs automated scrolling and safe clicks while updating **Activity**, and runs a 20-second timer per site.
4. Use **View Page / Hide Page** to inspect the background window, **Pause / Resume** to control surfing, and the top-right user menu to **Sync Balance** or **Change Application Key**. Only one active surf session is allowed per IP address.
