# solvane Desktop

**solvane** is a cross-platform desktop application for **Windows**, **macOS**, and **Linux** built with Electron, React, TypeScript, and Tailwind CSS. It connects directly with your Solvane Application Key (`solv_app_...`) to load queued websites inside a muted, isolated background Chromium window (bypassing browser iframe restrictions), run automated scrolling and safe clicks with live **Activity** status updates, enforce a single active surf session per IP address, display your public IP and country flag, and sync your Oranges balance and Pages Surfed.

---

## Download the App (GitHub Releases)

Every push to `main` / `master` or version tag (`v*`) automatically builds and publishes ready-to-download packages for **Windows**, **macOS**, and **Linux** into the dedicated **`desktop-releases`** GitHub Environment and **Releases** page:

1. Open the repository's **Releases** tab on GitHub (or **Actions → Build & Publish solvane Desktop Releases → `desktop-releases`**).
2. Download the file matching your operating system:

### Windows
| Windows Version | Architecture | Edition | File |
| --- | --- | --- | --- |
| **Windows 10 / Windows 11** *(Recommended)* | 64-bit (`x64`) | Installer | `solvane-<version>-win10-11-x64-setup.exe` |
| **Windows 10 / Windows 11** *(Recommended)* | 64-bit (`x64`) | Portable | `solvane-<version>-win10-11-x64-portable.exe` |
| **Windows 11 ARM** | `ARM64` | Portable | `solvane-<version>-win10-11-arm64-portable.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy)* | 64-bit (`x64`) | Installer | `solvane-<version>-win7-8-x64-setup.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy)* | 64-bit (`x64`) | Portable | `solvane-<version>-win7-8-x64-portable.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy)* | 32-bit (`ia32`) | Installer | `solvane-<version>-win7-8-ia32-setup.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy)* | 32-bit (`ia32`) | Portable | `solvane-<version>-win7-8-ia32-portable.exe` |

### macOS
| Mac Type | Architecture | Edition | File |
| --- | --- | --- | --- |
| **Apple Silicon (M1–M4)** | `arm64` | Disk Image (`.dmg`) | `solvane-<version>-mac-arm64.dmg` |
| **Apple Silicon (M1–M4)** | `arm64` | ZIP Archive | `solvane-<version>-mac-arm64.zip` |
| **Intel Mac** | `x64` | Disk Image (`.dmg`) | `solvane-<version>-mac-x64.dmg` |
| **Intel Mac** | `x64` | ZIP Archive | `solvane-<version>-mac-x64.zip` |

### Linux
| Distribution | Architecture | Edition | File |
| --- | --- | --- | --- |
| **Any Linux** | `x64` | AppImage (no install) | `solvane-<version>-linux-x64.AppImage` |
| **Ubuntu / Debian** | `x64` | DEB Package | `solvane-<version>-linux-x64.deb` |
| **Any Linux (ARM64)** | `arm64` | AppImage (no install) | `solvane-<version>-linux-arm64.AppImage` |
| **Ubuntu / Debian (ARM64)** | `arm64` | DEB Package | `solvane-<version>-linux-arm64.deb` |

> **Why two Windows Electron runtimes?**
> - **Windows 10/11, macOS, and Linux** use **Electron 33** for modern Chromium support and security updates.
> - **Windows 7, 8, & 8.1** use **Electron 22.3.27** (Chromium 108), which is the final Electron line supporting legacy Windows versions.

---

## How to Install & Use

1. **Install or launch for your OS:**
   - **Windows:** Run `-setup.exe` (or `-portable.exe`). If Windows SmartScreen warns about an unsigned build, click **More info → Run anyway**.
   - **macOS:** Open the `.dmg`, drag **solvane** to **Applications**, then Right-click → **Open** on first launch (or run `xattr -cr /Applications/solvane.app`).
   - **Linux:** Run `chmod +x solvane-*.AppImage && ./solvane-*.AppImage` or install the `.deb` with `sudo apt install ./solvane-*.deb`.
2. **Connect your Solvane account:**
   - In your Solvane web dashboard, open the **Key** tab and copy your `solv_app_...` Application Key.
   - Paste it into **solvane** and sign in.
3. **Monitor surfing:**
   - Websites open in a muted, hidden top-level Electron browser window so sites that block `<iframe>` embedding still load cleanly.
   - The **Activity** card streams real-time progress (`Page loading...`, `Page loaded`, `Scrolling`, `Clicking`), and the 20-second countdown begins once each page finishes loading.
   - Click **View Page / Hide Page** on the Activity card to inspect the hidden window, or **Pause / Resume** from the top banner.
   - The bottom network card displays your public IP address, country flag, and session status (only one active surf session runs per IP; duplicates are automatically suspended).
   - Use the top-right user menu to **Sync Balance** or **Change Application Key**.

---

## Automated GitHub Actions Build Process

The workflow lives at `.github/workflows/build-windows-exe.yml` and runs automatically whenever you:

- Push to `main` or `master` (updates the latest `v<package.json version>` release).
- Push a git tag like `v1.0.1` (creates a new versioned release).
- Manually click **Actions → Build & Publish solvane Desktop Releases → Run workflow** (with an optional custom `release_tag`).

### What the workflow builds
1. **`build-win10-11` (`windows-latest`):** Windows 10/11 `x64` installer + `x64`/`arm64` portable EXEs (Electron 33).
2. **`build-win7-8` (`windows-latest`):** Windows 7/8/8.1 `x64` & `ia32` installer + portable EXEs (Electron 22.3.27).
3. **`build-macos` (`macos-latest`):** macOS `arm64` & `x64` `.dmg` and `.zip` packages (Electron 33).
4. **`build-linux` (`ubuntu-latest`):** Linux `x64` & `arm64` `.AppImage` and `.deb` packages (Electron 33).
5. **`publish-release` (`ubuntu-latest`, environment: `desktop-releases`):** Combines `SHA256SUMS.txt`, writes the release notes, deploys to **`desktop-releases`**, and publishes all installers on **GitHub Releases**.

### One-time GitHub setting check
Ensure GitHub Actions has write permission for releases:
- Go to **Repository → Settings → Actions → General → Workflow permissions** and select **Read and write permissions**, then click **Save**.

---

## Building Locally (Optional)

**macOS (Apple Silicon & Intel):**
```bash
npm install
npm install --no-save electron@33 electron-builder@25
ELECTRON_BUILD=true CSC_IDENTITY_AUTO_DISCOVERY=false npm run build:mac
```

**Linux (`AppImage` & `.deb`):**
```bash
npm install
npm install --no-save electron@33 electron-builder@25
ELECTRON_BUILD=true npm run build:linux
```

**Windows 10 / 11 (PowerShell):**
```powershell
npm install
npm install --no-save electron@33 electron-builder@25
$env:ELECTRON_BUILD="true"; npm run build
npx electron-builder --win --config electron-builder.json
```

**Windows 7 / 8 / 8.1 Legacy (PowerShell):**
```powershell
npm install
npm install --no-save electron@22.3.27 electron-builder@24
$env:ELECTRON_BUILD="true"; npm run build
npx electron-builder --win --config electron-builder.win7.json
```
