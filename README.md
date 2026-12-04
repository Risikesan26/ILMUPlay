# ILMUplay

Learn programming by playing games, finding bugs, and fixing real code.
Built for young coders aged 9–15.

The product lives in [`ilmu-play-friend/`](./ilmu-play-friend):

| Component | Runs on |
|---|---|
| **ILMUplay Go** (the console game) | the student's phone/console (Android/iOS via Capacitor) |
| **Connected Studio** (the coding workspace) | the student's laptop (Next.js, port 3100) |
| Landing page | same Studio server — `http://localhost:3100/` |

## How it works

The student flies the game on the console, hits a bug, then fixes the code in
Studio on the laptop. The fix is validated on the console and applied live.

- **Six-digit pairing**: Studio shows a code, the console types it in — no
  URLs or IP addresses.
- **Trusted device pairing** survives restarts of the laptop, the console and
  Wi-Fi drops; the console reconnects automatically.
- See `ilmu-play-friend/README.md` and `ilmu-play-friend/studio/CONNECTED_STUDIO.md`
  for setup and the connection protocol.
