# Building WinDroid Downloads with GitHub Actions

This repository includes automated GitHub Actions workflows that build both:

- **Windows installer & portable app (`.exe`)** — via Electron (`electron-builder`)
- **Android package (`.apk`)** — via Capacitor & Gradle

## Download Your Builds

1. Sync these new files to your GitHub repository.
2. Open your repository on GitHub and click the **Actions** tab.
3. Click the latest run for **Build Windows Installer (.exe)** or **Build Android APK** (you can also trigger either manually with **Run workflow**).
4. Scroll to **Artifacts** and download:
   - `WinDroid-Windows-Installer` (contains the Windows Setup `.exe` and portable `.exe`)
   - `WinDroid-Android-APK` (contains `WinDroid-debug.apk`)

## Create a Permanent Download Page (GitHub Releases)

To publish permanent download links on your repository's **Releases** page, create and push a version tag:

```bash
git tag v1.0.0
git push origin v1.0.0
```

GitHub Actions will automatically build both files and attach them to the `v1.0.0` Release.

## Notes

- **Windows `.exe` vs Android `.apk`:** Windows installs `.exe` files; Android phones and emulators install `.apk` files.
- **SmartScreen / Play Protect:** Unsigned GitHub builds may show a standard "unknown publisher" warning on first install. Click **More info → Run anyway** on Windows or allow installing from unknown sources on Android to test your own build.
