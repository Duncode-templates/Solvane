# solvane Desktop

**solvane** is a Windows desktop application built with Electron, React, TypeScript, and Tailwind CSS. It connects directly with your Solvane Application Key (`solv_app_...`) to load queued websites inside a muted, isolated background Chromium window (bypassing browser iframe restrictions), run automated scrolling and safe clicks with live **Activity** status updates, enforce a single active surf session per IP address, display your public IP and country flag, and sync your Oranges balance and Pages Surfed.

---

## Download the App (GitHub Releases)

Every push to `main` / `master` or version tag (`v*`) automatically builds and publishes ready-to-download Windows `.exe` files into the dedicated **`windows-releases`** GitHub Environment and **Releases** page:

1. Open the repository's **Releases** tab on GitHub (or **Actions → Build & Publish solvane Windows Releases → `windows-releases`**).
2. Download the file matching your Windows version:

| Windows Version | Architecture | Edition | File |
| --- | --- | --- | --- |
| **Windows 10 / Windows 11** *(Recommended)* | 64-bit (`x64`) | Installer | `solvane-<version>-win10-11-x64-setup.exe` |
| **Windows 10 / Windows 11** *(Recommended)* | 64-bit (`x64`) | Portable | `solvane-<version>-win10-11-x64-portable.exe` |
| **Windows 11 ARM** | `ARM64` | Portable | `solvane-<version>-win10-11-arm64-portable.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy)* | 64-bit (`x64`) | Installer | `solvane-<version>-win7-8-x64-setup.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy)* | 64-bit (`x64`) | Portable | `solvane-<version>-win7-8-x64-portable.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy)* | 32-bit (`ia32`) | Installer | `solvane-<version>-win7-8-ia32-setup.exe` |
| **Windows 7 / 8 / 8.1** *(Legacy)* | 32-bit (`ia32`) | Portable | `solvane-<version>-win7-8-ia32-portable.exe` |

> **Why two Electron runtimes?**
> - **Windows 10 & 11** use **Electron 33** for modern Chromium support and security updates.
> - **Windows 7, 8, & 8.1** use **Electron 22.3.27** (Chromium 108), which is the final Electron line supporting legacy Windows versions.

---

## How to Install & Use

1. **Choose your download:**
   - Not sure whether your PC is 64-bit or 32-bit? Check **Settings → System → About** (Windows 10/11) or **Control Panel → System** (Windows 7).
   - Pick **Installer** (`-setup.exe`) for Start Menu/Desktop shortcuts and easy uninstall, or **Portable** (`-portable.exe`) to run immediately without installing.
2. **Run the `.exe`:**
   - Because GitHub builds are unsigned, Windows SmartScreen may show *"Windows protected your PC"*. Click **More info → Run anyway** to launch.
3. **Connect your Solvane account:**
   - In your Solvane web dashboard, open the **Key** tab and copy your `solv_app_...` Application Key.
   - Paste it into solvane and sign in.
4. **Monitor surfing:**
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
- Manually click **Actions → Build & Publish solvane Windows Releases → Run workflow** (with an optional custom `release_tag`).

### What the workflow does
1. **`build-win10-11` (`windows-latest`):** Builds the Vite Electron bundle and packages Windows 10/11 `x64` installer + `x64`/`arm64` portable EXEs using Electron 33 & `electron-builder` 25.
2. **`build-win7-8` (`windows-latest`):** Builds the Chromium 108-compatible Vite bundle and packages Windows 7/8/8.1 `x64` & `ia32` installer + portable EXEs using Electron 22.3.27 & `electron-builder` 24.
3. **`publish-release` (`ubuntu-latest`, environment: `windows-releases`):** Combines SHA-256 checksums, writes the release notes and download guide, deploys to the dedicated **`windows-releases`** GitHub Environment, and publishes all `.exe` files + `SHA256SUMS.txt` on the **GitHub Releases** page.

### One-time GitHub setting check
Ensure GitHub Actions has write permission for releases:
- Go to **Repository → Settings → Actions → General → Workflow permissions** and select **Read and write permissions**, then click **Save**.

---

## Building Locally on Windows (Optional)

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

Finished installers and portable executables appear in `release/win10-11/` and `release/win7-8/`.

## Verify Downloads (Optional — PowerShell)

```powershell
Get-FileHash -Algorithm SHA256 .\solvane-1.0.0-win10-11-x64-setup.exe
```

Compare the hash against `SHA256SUMS.txt` attached to the release.
