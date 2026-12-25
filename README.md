# StegoVault · Hide a note in a PNG

Encrypt a short message in your browser. Share the saved PNG unchanged and send the passphrase separately.

## Try this feature

Check the live UTF-8 byte count against the current image capacity. Clear fields removes the message and passphrase from the visible controls. It cannot erase saved PNGs or browser memory.

## Quick demonstration

Enter a long test passphrase and a note, hide it, download the PNG, reload it and reveal the note.

![Example session](preview.png)

## Run locally

Open PowerShell in this folder. Use Python 3.13 and Edge. No environment variables required.

```powershell
python -m http.server 4314 --bind 127.0.0.1 --directory public
```

Open http://127.0.0.1:4314 and stop the process with Ctrl+C. Keep this learning application local.

## Architecture and features

Canvas reads RGB values. Web Crypto provides PBKDF2 and AES-GCM.

The app encodes text as UTF-8, encrypts it and writes one bit per color channel. A header stores version, length, salt and IV. Reading reverses that sequence.

- public/index.html defines controls and labels.
- public/style.css handles responsive cards and narrow screens.
- public/app.js handles user events, results and failures.
- test.cjs drives the browser and regenerates preview.png from example data.

### Data model

No database or login. Processing happens in the current browser tab. Downloads are saved by the user.

### API

Python serves static files only. The hide and read handlers use browser APIs. No upload endpoint exists.

### Engineering decisions

Transparency can change RGB values during decoding. The loader requires opaque pixels and exports lossless PNG.

## Tests

Install Node 24 and Microsoft Edge. Stop the app first. Use the same terminal and runtime environment as above.

```powershell
npm install --no-save --package-lock=false playwright-core@1.66.1
node test.cjs
```

## Limitations and next steps

The header is detectable and resizing can destroy the note. This educational prototype has no security audit. I would add interoperability tests across browsers.

See [interview guide](INTERVIEW.md).
