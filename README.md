# Relay • Three connected experiments

## Start in one minute

For solo play, open public/index.html directly in a modern browser. The separate Relay-Demo.html is the same offline experience in one file.

For multiplayer, install Node.js 18 or newer. Use a maintained LTS release. Open a terminal in the extracted Relay folder and run

    node server.js

The included dependencies work offline. No npm install, account, API key or AI service is required.

1. Open http://localhost:8080 on the host computer. Keep this tab open. Refreshing the host starts a fresh room.
2. Click **Connect devices**. On phones using the same Wi-Fi, scan the QR code or open the copied link. A second tab with the link also works.
3. Change games on the host. All players follow. Each person gets a temporary ID. The host can play the arcade too. Switching games clears the arcade queue.
4. Stop with Ctrl+C. Sessions, votes and scores are in memory. There is no hosted service or tracking.

If the QR shows the wrong network, find the computer's Wi-Fi IPv4 address. On Linux Mint, run `ip -4 addr`. Replace the example address below with yours.

    BASE_URL=http://192.168.1.24:8080 node server.js

Allow the chosen TCP port only on a trusted network. Guest Wi-Fi may isolate devices. PORT changes the default 8080 port. If using another port, include it in BASE_URL. A device connected through a mobile data network generally cannot reach a private LAN address.

## Digital Domino

Line up phones in portrait from left to right. The computer is the control desk. Three stand-ins appear until a phone joins. Drag the rows or move them with the order buttons. Start the ball. The trajectory loops from the last phone to the first. Tap the phone holding the ball to reverse it. Tilt is optional and needs HTTPS, orientation sensors and permission. Use taps on ordinary LAN HTTP. If a phone leaves, Relay reconnects the remaining route when it detects the disconnect.

The host shows up to five screens around the active ball. Motion is calculated from time and a shared route, with clock correction from round trips. It follows a designed bounce path. It does not measure the physical distance between devices.

## CrowdScreen

Try Aurora with three phones and set Phones per row to 3. Each phone fills one pixel. Tap a phone's color field to hide or reveal the overlay. Use the expand icon for fullscreen when available. Keep screens awake. For logos and text, use as many phones as practical. The virtual grid is 32 by 12. A real grid samples the same design. Simple dark artwork on transparent or white backgrounds works best. The logo is converted locally to a binary mask.

Choose Vote to reset and open a two-option poll. The host can also vote. The last vote for each connected device counts. This is an informal poll. The 1,000-guest software limit has not been load-tested. Pilot with a small group and measure Wi-Fi, latency and server bandwidth before larger shows.

## Claw Arcade

Take a turn, tap a plush near its center or use the pad, then drop. Aim within 45 seconds. A successful simulator grab removes the toy and adds one point. Recordings are silent canvas clips created with browser MediaRecorder when supported. Save the replay locally after the turn, before leaving the arcade. The next clip replaces its download link.

Physical mode is optional. See hardware/README.md. It needs a real controller, suitable mechanism and a camera. No automatic physical prize verification is implemented. Observe the prize chute.

## Remote access

For trusted remote participants, run the server on the controller computer behind an access-controlled HTTPS reverse proxy that supports WebSocket upgrades, preserves Host, and forwards / and all assets. Set BASE_URL to your external HTTPS origin without a path. Keep using localhost on the computer with the claw. The phone link will use the HTTPS origin. For example, after configuring a proxy on the same computer, replace the example hostname below.

    BIND=127.0.0.1 BASE_URL=https://relay.example.org node server.js

Use an authenticated proxy or a private network. Never forward the raw port from a router. The app itself has no account system. Anyone with a valid room link and network access can join and see the camera when enabled. Do not expose a physical machine for unattended operation. Camera frames are low-resolution JPEGs over WebSockets and each viewer increases outbound bandwidth.

## Files and checks

- server.js serves five fixed public files, creates rooms, broadcasts state and relays camera frames.
- public/engine.js contains the room rules shared by browser demo and server.
- public/app.js handles controls, timing, QR display, clips and USB communications.
- public/art.js renders the three Canvas scenes.
- hardware/RelayClaw contains a disabled-by-default Arduino sketch.
- vendor includes ws 8.20.1 and the QRCode implementation from qrcode-terminal, each with its license.

Run `node test.js` for six tests, including real WebSocket framing over in-memory streams. Before a live event, verify two physical phones join, reverse the ball, change a vote, switch to the arcade, complete two turns, save a replay and disconnect one phone. Test physical controls separately with a qualified operator.
