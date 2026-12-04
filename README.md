# ILMUplay

Learn programming by playing games, finding bugs, and fixing real code.
Built for young coders aged 9–15.

This repository holds the two halves of the ILMUplay product:

| Folder | App | Runs on |
|---|---|---|
| [`ilmu-play-friend/`](./ilmu-play-friend) | **ILMUplay Go + Connected Studio** | Go runs on the physical console (Android/iOS via Capacitor); Studio runs on the student's laptop (Next.js, port 3100) |
| [`ilmuplay/`](./ilmuplay) | **ILMUplay landing / learning platform** | Marketing site and web learning platform (Next.js) |

## ILMUplay Go + Connected Studio (`ilmu-play-friend/`)

The student flies the game on the console, hits a bug, then fixes the code in
Studio on the laptop. The fix is validated on the console and applied live.

- **Six-digit pairing**: Studio shows a code, the console types it in — no
  URLs or IP addresses.
- **Trusted device pairing** survives restarts of the laptop, the console and
  Wi-Fi drops; the console reconnects automatically.
- See `ilmu-play-friend/README.md` and `ilmu-play-friend/studio/CONNECTED_STUDIO.md`
  for setup and the connection protocol.

## ILMUplay platform (`ilmuplay/`)

The public landing page and web learning platform (Blockly/Monaco editors).
See `ilmuplay/README.md`.
