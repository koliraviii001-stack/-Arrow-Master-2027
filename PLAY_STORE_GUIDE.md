# Complete Android & Google Play Store Launch Guide — Arrow Master 2027

Arrow Master 2027 is fully prepared for **Capacitor Android** packaging into a **signed Android App Bundle (`.aab`)** with **Google AdMob Rewarded Ads** (official test IDs by default), **offline PWA support**, and **Android hardware Back button** handling.

> Because Android Studio, the Android SDK, Gradle, and private signing keystores are not available inside the browser environment, you must run the final Android `.aab` build locally on a computer (Windows, macOS, or Linux).

---

## 1. Exact Files to Download From This Project

Use AI Studio's **Download / Export as ZIP** (or sync to **GitHub** and `git clone`). Keep these exact files and folders:

### Required Root Config Files
- `package.json`
- `tsconfig.json`
- `vite.config.ts`
- `index.html`
- `capacitor.config.ts`
- `.env.example` (copy to `.env.production` later for live AdMob IDs)
- `firebase-applet-config.json` (kept so existing TypeScript imports resolve cleanly)
- `PLAY_STORE_GUIDE.md`

### Required Source Folder (`src/` — keep all files)
- `src/main.tsx`
- `src/App.tsx`
- `src/index.css`
- `src/hooks/useAndroidBackButton.ts`
- `src/hooks/usePWAInstall.ts`
- `src/components/*` (all 14 files: `ArrowBoard.tsx`, `BottomNav.tsx`, `DailyScreen.tsx`, `MeScreen.tsx`, `MeModals.tsx`, `GameModals.tsx`, `AchievementsPage.tsx`, `AchievementBadgeIcon.tsx`, `AchievementToast.tsx`, `RewardedAdModal.tsx`, `PWAInstallButton.tsx`, `OfflineIndicator.tsx`, `Icons.tsx`, `ErrorBoundary.tsx`)
- `src/game/*` (all 12 files: `types.ts`, `storage.ts`, `levelGenerator.ts`, `dailyChallenge.ts`, `achievements.ts`, `awards.ts`, `sound.ts`, `admob.ts`, `bossLevels.ts`, `cloudSave.ts`, `dailyRewards.ts`, `leaderboard.ts`)
- `src/lib/firebase.ts`

### Required Assets Folder (`public/` — keep all 5 icons)
- `public/icon.svg`
- `public/apple-touch-icon.png`
- `public/pwa-192x192.png`
- `public/pwa-512x512.png`
- `public/pwa-maskable-512x512.png`

### Do NOT Need to Copy / Can Skip
- `node_modules/` (recreated automatically by `npm install`)
- `dist/` (recreated automatically by `npm run build`)
- `dev-dist/` (local dev service worker output)

---

## 2. Software to Install on Your Computer
1. **Node.js 20 LTS or newer** — https://nodejs.org/
2. **Android Studio** (latest stable) — https://developer.android.com/studio
   - During setup, make sure **Android SDK**, **Android SDK Platform-Tools**, and **Android SDK API 35+** are installed.
3. **Google Play Console account** — https://play.google.com/console
4. **Google AdMob account** — https://admob.google.com/ (needed only when switching from test ads to real ads).

---

## 3. Build the Capacitor Android Project

**Windows quick start:** Double-click `build-android-windows.bat` inside the extracted folder to run all steps below automatically.

Or open a terminal (PowerShell / Command Prompt) inside your downloaded project folder and run:

```bash
# 1. Install web dependencies and verify production build
npm install
npm run lint
npm run build

# 2. Install Capacitor core, Android platform, App plugin (back button), and AdMob SDK
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/app @capacitor-community/admob

# 3. Create the native Android project folder (first time only)
npx cap add android

# 4. Copy the built web app (dist/) and sync plugins into android/
npx cap sync android
```

---

## 4. Configure Google AdMob in Android

### Official Test IDs (already active by default)
- **Test App ID**: `ca-app-pub-3940256099942544~3347511713`
- **Test Rewarded Ad Unit ID**: `ca-app-pub-3940256099942544/5224354917`

Open `android/app/src/main/AndroidManifest.xml` and add this inside `<application ...>`:

```xml
<meta-data
    android:name="com.google.android.gms.ads.APPLICATION_ID"
    android:value="ca-app-pub-3940256099942544~3347511713" />
```

### Optional: Lock Portrait Orientation on Phones (Recommended)
Inside `<activity android:name=".MainActivity" ...>` in `AndroidManifest.xml`, add only if you want portrait-only on phones (omit for full tablet rotation support):

```xml
android:screenOrientation="portrait"
```

*(The game UI and canvas are responsive on both portrait phones and landscape/portrait tablets.)*

### Switching to Live Production Ads (Right Before Publishing)
1. In **AdMob Console**, register your Android app and create one **Rewarded** ad unit.
2. Create `.env.production` in the project root:
   ```env
   VITE_ADMOB_APP_ID="ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY"
   VITE_ADMOB_REWARDED_UNIT_ID="ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ"
   VITE_ADMOB_TEST_MODE="false"
   ```
3. Replace `android:value` in `AndroidManifest.xml` with your live **App ID**.
4. Update `capacitor.config.ts` → `plugins.AdMob.appId` and set `initializeForTesting: false`.
5. Rebuild and sync:
   ```bash
   npm run build:android
   ```
6. Host your `app-ads.txt` file at the root of your developer website domain linked on Google Play.

> **AdMob Policy Reminder**: Never tap your own live ads. The app keeps rewarded ads 100% opt-in, discloses the exact reward (+2 Hints or +50 Coins), and only grants the reward after full video completion.

---

## 5. Open in Android Studio & Add Icons

```bash
npm run open:android
```

Wait for Gradle sync to finish, then:
1. **Check SDK & Version** (`android/app/build.gradle`):
   - `applicationId "com.arrowmaster2027.app"` (change if you want your own unique package name).
   - `compileSdk` / `targetSdk`: API **35** or higher (matches Google Play's current requirement).
   - `versionCode 1` and `versionName "1.0.0"` (increment `versionCode` for every upload).
2. **Generate Android Launcher Icons**:
   - Right-click `app/res` → **New → Image Asset**.
   - Foreground Layer → Path → select `public/pwa-maskable-512x512.png` (scaling ~100%).
   - Background Layer → Color → `#0B2545`.
   - Click **Next → Finish**.
3. **Test on a Phone or Emulator**:
   - Press **Run ▶** in Android Studio to verify:
     - Arrow puzzle tapping, zooming (pinch + Zoom buttons), **Hint**, and **Lines** buttons.
     - **Daily Challenge**, **43 Achievements**, **Coins** persistence after closing/reopening the app.
     - **Free Hints & Coins** opens a genuine Google AdMob **Test Rewarded Ad**.
     - Hardware **Back button** pauses the game / closes open sheets cleanly.

---

## 6. Build the Signed Android App Bundle (`.aab`)

1. In Android Studio, click **Build → Generate Signed Bundle / APK...**.
2. Select **Android App Bundle** → **Next**.
3. Under *Key store path*, click **Create new...** (first release only):
   - Save `arrow-master-upload.jks` somewhere safe outside the project folder.
   - Store the passwords and key alias securely (losing this keystore complicates updates).
   - Fill in validity (25+ years) and certificate info → **OK**.
4. Enter your keystore password, alias, and key password → **Next**.
5. Select **release** build variant → **Create**.
6. Wait for the build notification and locate your signed bundle:
   ```
   android/app/release/app-release.aab
   ```

---

## 7. Google Play Console Submission Checklist

1. **Create App**: Name `Arrow Master 2027`, Default Language, **Game**, **Free**.
2. **Main Store Listing**:
   - App icon: `public/pwa-512x512.png` (512×512 PNG)
   - Feature graphic: `1024×500` PNG
   - Phone screenshots (at least 2, recommended 4–8) + 7" & 10" tablet screenshots.
   - Short description (≤80 chars) & full description.
3. **App Content Forms**:
   - **Privacy Policy URL**: Public HTTPS link explaining on-device progress saving and Google AdMob rewarded ads.
   - **Ads**: Select **"Yes, my app contains ads"**.
   - **Data Safety**: Declare Google AdMob advertising ID / device diagnostic data when using live AdMob ads.
   - **Content Rating**: Complete the IARC questionnaire (All Ages / Everyone puzzle game).
   - **Target Audience**: Select appropriate ages (avoid under-13 unless configured for Families policy).
   - **GDPR / UMP Consent**: Set up a consent message inside AdMob Console for EEA/UK/Switzerland users (our app automatically calls `requestConsentInfo` / `showConsentForm` when available).
4. **Release Track**:
   - Start with **Internal Testing**, install via Play Store link on a real Android phone and tablet, verify everything works, then advance to **Closed Testing** and **Production**.
