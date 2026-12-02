# Connected Studio review build

The Connected Studio page joins the Wau Adventure game on ILMUplay Go with the Studio web app and the ILMU Mentor backend. It uses the Studio frontend from Risikesan's c898bf1 and the Mentor integration from Kirthiggan's 9e7bfc0. The existing standalone web demo is a separate preview.

## Review the paired flow

1. Run Studio and Mentor on the Mac. Keep the Mac and iPhone on the same trusted Wi-Fi.
2. Open `/connect` in the Mac browser. Create a connection code.
3. Open Go, choose **Connect Studio**, and enter the code. Enter the laptop's Studio address if Go asks for it. If iOS asks, allow local network access.
4. Play until the bug report stops the game. Studio opens the live mission brief. Change the guided blocks or use the text editor, then choose **Test on Go**.
5. Go runs the mission's existing gameplay tests. An unsuccessful edit leaves the game paused. A passing program is applied and saved on Go, and the game offers to replay or move to the next mission.

The code is single use and expires after ten minutes. Pairing sessions live in the Studio server process for up to two hours. A server restart requires a new code. Completed missions and their code are stored on Go.

## Run locally

From this repository, run `npm ci`. Install the Python dependencies in `ilmu-mentor/requirements.txt`, then start Mentor from that directory with:

```sh
python -m uvicorn app.main:app --host 127.0.0.1 --port 8008
```

From the Studio root:

```sh
ILMU_MENTOR_URL=http://127.0.0.1:8008 npm run dev -- --hostname 0.0.0.0 --port 3100
```

Use `http://127.0.0.1:3100/connect` on the Mac. For an iOS review build, set `VITE_STUDIO_URL` when running `npm run cap:sync` in Go, then build and run the Xcode project. For local plain HTTP with an IP address, allow only the specific Studio IP in the iOS development plist. The setup guide uses port 3100 on the laptop.

The Mentor server uses retrieval-grounded hints when no LLM key is configured. Its paired requests use Go's live mission title, objective, expected and observed behaviour, and current Studio code. To enable model-generated hints, configure the backend credentials on the server using `ilmu-mentor/README.md`.

For a hosted version, use HTTPS, move the pairing state to shared storage with expiry, and rate-limit creating and redeeming codes. The same six-character flow can then work off the local Wi-Fi.
