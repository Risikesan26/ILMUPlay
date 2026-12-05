# ILMUplay

**Play. Debug. Learn. Repeat.** Fly a Malaysian wau bulan over Kelantan, discover intentional bugs in the game, and repair the game code yourself. Go runs the mission tests and applies passing fixes to the playable game.

The game runs **only on ILMUplay Go on a phone**. The laptop Studio is the coding workspace: it never plays the game — it edits the code and sends it to the connected phone. Learning is contextual, not a course: when a bug appears, a small interactive tip sits beside the editor (change a number, watch the score update; toggle a condition, watch the decision flip), with one optional quick question and — after the fix — a single mini-challenge on the same idea, graded on the phone.

| Component | Source | Local URL |
| --- | --- | --- |
| ILMUplay Go · Wau Adventure game (phone console, touch controls) | `src/`, `public/`, `ios/`, `android/` | `http://localhost:5173` |
| Connected Studio · laptop coding environment (Blocks/Text, Mentor) | `studio/` | `http://localhost:3100/connect` |
| ILMU Mentor · contextual hints | `studio/ilmu-mentor/` | `http://127.0.0.1:8008/api/health` |

## Set up on a teammate’s laptop

Install Git, Node.js 24 LTS with npm, and Python 3.12. The browser setup works on macOS, Windows, and Linux. If GitHub asks you to sign in, use an account with access to this repository.

```sh
git clone https://github.com/Risikesan26/ILMUPlay.git
cd ILMUPlay
npm ci
npm --prefix studio ci
```

Keep three terminals open. Start each command from the cloned repository root.

### Terminal 1 · ILMU Mentor

macOS or Linux:

```sh
cd studio/ilmu-mentor
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8008
```

Windows PowerShell:

```powershell
cd studio/ilmu-mentor
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8008
```

Mentor can retrieve hints from its bundled knowledge base without an API key. See [Mentor configuration](docs/studio/ilmu-mentor/README.md) for optional model-generated hints.

### Terminal 2 · Connected Studio

macOS or Linux:

```sh
ILMU_MENTOR_URL=http://127.0.0.1:8008 npm --prefix studio run dev -- --hostname 0.0.0.0 --port 3100
```

Windows PowerShell:

```powershell
$env:ILMU_MENTOR_URL = 'http://127.0.0.1:8008'
npm --prefix studio run dev -- --hostname 0.0.0.0 --port 3100
```

Open [Connected Studio](http://localhost:3100/connect). For a production-mode local run, run `npm --prefix studio run build` and use `start` in place of `dev` above.

### Terminal 3 · Go on the phone

```sh
npm run dev -- --host 0.0.0.0 --port 5173 --strictPort
```

ILMUplay Go is the phone console — the game is played with its touch controls. For quick testing, open [ILMUplay Go](http://localhost:5173) in a desktop browser set to a mobile viewport; for real play, open it on a phone via `http://<laptop-ip>:5173` while connected to the same Wi-Fi network. Gameplay is touch-driven (joystick + A/B); there are no keyboard gameplay controls. Find the laptop’s IPv4 address in its Wi-Fi network details. The phone can enter `http://<laptop-ip>:3100` in Go’s **Connect Studio** dialog. If the site is unreachable, check that the firewall allows Node on the private network and that the Wi-Fi permits devices to talk to each other.

### Pair and play

1. In Studio, select **Create connection code**.
2. In Go, open **Connect Studio** and enter the code. If it asks for a Studio address, use `http://localhost:3100` for the browser on the laptop or `http://<laptop-ip>:3100` for a physical phone.
3. Start **Wau Adventure** on the phone. When a bug stops the flight, its mission opens in Studio: the code editor with a small interactive concept playground beside it. Tap the toy (collect coins, fly the kite, open the gate), then follow the "this line is in your code →" link, fix the code, and select **Run Code** — Go executes the updated logic, runs the mission tests, and applies passing fixes.

A code works once and expires after ten minutes. Restarting Studio ends the active pairing. Completed missions and accepted fixes are stored on Go.

## Android app

For a quick install, open a completed [Android Actions run](https://github.com/Risikesan26/ILMUPlay/actions/workflows/android.yml) and download the `ilmuplay-go-debug` artifact. Extract `app-debug.apk` and install it on your Android phone. GitHub requires sign-in to download Actions artifacts. Start Studio on your laptop using the steps above.

Use Android Studio with JDK 21 and Android SDK Platform 37.0, as required by the Capacitor 9 Android project. Enable USB debugging to run on a real phone, or create an emulator in Android Studio. The app supports Android 8.0 or newer with an up-to-date Android System WebView and runs in landscape.

```sh
npm run android:sync
npm run android:open
```

In Android Studio, let Gradle sync, select a device, and press **Run**. To build a debug APK from the repository root on macOS or Linux, run `cd android && ./gradlew assembleDebug`. On Windows PowerShell, run `cd android` followed by `./gradlew.bat assembleDebug`. The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

For the Android emulator, enter `http://10.0.2.2:3100` as the Studio address. For a USB-connected physical phone on Wi-Fi, use `http://<laptop-ip>:3100`. The debug build supports local HTTP for the demo. Use an HTTPS Studio address for a release build.

## iPhone app

Use Xcode on a Mac. Run `npm run cap:sync` and `npm run cap:open` from the repository root. Select your development team under **Signing & Capabilities**, pick your iPhone, and press **Run**. Use a distinct bundle identifier if signing requires it. On the iPhone, allow local network access when prompted. Enter the laptop’s address in **Connect Studio**. See [iOS deployment notes](docs/IOS_DEPLOYMENT.md) for Xcode and device setup details.

## Verification commands

```sh
npm run lint
npm test
npm run build
npm --prefix studio run build
```

[Connected Studio notes](docs/studio/CONNECTED_STUDIO.md) explain the pairing protocol and local Mentor integration. [Studio integration contracts](docs/studio/INTEGRATION_CONTRACTS.md) describe the web adapters. Additional architecture, mission authoring, and test reports live in `docs/`.
