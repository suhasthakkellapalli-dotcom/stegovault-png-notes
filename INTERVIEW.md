# Learning StegoVault

## First walkthrough

1. Enter a long test passphrase and a note, hide it, download the PNG, reload it and reveal the note.
2. Open public/app.js and trace the handler. The app encodes text as UTF-8, encrypts it and writes one bit per color channel. A header stores version, length, salt and IV. Reading reverses that sequence.
3. Follow the data. No database or login. Processing happens in the current browser tab. Downloads are saved by the user.
4. Read test.cjs and change a sample input. Predict the result before running it.

## One-minute pitch

I built StegoVault to help users encrypt a short message in your browser. Share the saved PNG unchanged and send the passphrase separately. Canvas reads RGB values. Web Crypto provides PBKDF2 and AES-GCM. The app encodes text as UTF-8, encrypts it and writes one bit per color channel. A header stores version, length, salt and IV. Reading reverses that sequence. Transparency can change RGB values during decoding. The loader requires opaque pixels and exports lossless PNG. For a quick demo, here is what I would do. Enter a long test passphrase and a note, hide it, download the PNG, reload it and reveal the note. I used browser automation to check the main workflow and a narrow screen. The header is detectable and resizing can destroy the note. This educational prototype has no security audit. I would add interoperability tests across browsers.

## Interview practice

### 1. What problem does it solve?

Encrypt a short message in your browser. Share the saved PNG unchanged and send the passphrase separately.

### 2. Who would use it?

Enter a long test passphrase and a note, hide it, download the PNG, reload it and reveal the note.

### 3. What technologies did you choose?

Canvas reads RGB values. Web Crypto provides PBKDF2 and AES-GCM.

### 4. Where do you start reading?

Start with public/index.html and locate the control for the demo. Find its event handler in public/app.js.

### 5. How does data move?

The app encodes text as UTF-8, encrypts it and writes one bit per color channel. A header stores version, length, salt and IV. Reading reverses that sequence.

### 6. What gets stored?

No database or login. Processing happens in the current browser tab. Downloads are saved by the user.

### 7. How does the UI communicate?

Python serves static files only. The hide and read handlers use browser APIs. No upload endpoint exists.

### 8. What was a tricky part?

Transparency can change RGB values during decoding. The loader requires opaque pixels and exports lossless PNG.

### 9. Why a salt?

Random salt makes each password derivation specific to the file.

### 10. How is capacity computed?

Divide three times the pixel count by eight, round down and subtract 52 bytes of overhead.

### 11. How does a wrong passphrase behave?

AES-GCM authentication fails and the app reports a wrong passphrase or changed file.

### 12. How would you reproduce the demo?

Enter a long test passphrase and a note, hide it, download the PNG, reload it and reveal the note.

### 13. How do you test the interface?

Run node test.cjs. Playwright starts the app, drives Edge, checks for uncaught page errors and checks horizontal overflow at 390 pixels.

### 14. What is a limitation?

The header is detectable and resizing can destroy the note. This educational prototype has no security audit.

### 15. What would you build next?

I would add interoperability tests across browsers.


## Release walkthrough

Check the live UTF-8 byte count against the current image capacity. Clear fields removes the message and passphrase from the visible controls. It cannot erase saved PNGs or browser memory.
