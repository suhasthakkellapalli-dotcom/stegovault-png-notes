"use strict";
const $ = (id) => document.getElementById(id);
const show = (message) => ($("status").textContent = message);
function element(tag, text, cls = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  return node;
}
function bind(id, fn) {
  const node = $(id);
  node.addEventListener(
    node.tagName === "FORM" ? "submit" : "click",
    async (event) => {
      event.preventDefault();
      const button = event.submitter || node;
      button.disabled = true;
      show("Working…");
      try {
        await fn();
        if ($("status").textContent === "Working…") show("");
      } catch (error) {
        show(error.message);
      } finally {
        button.disabled = false;
      }
    },
  );
}

const canvas = $("art"),
  ctx = canvas.getContext("2d", { willReadFrequently: true });
const encoder = new TextEncoder();
const capacity = () => Math.floor((canvas.width * canvas.height * 3) / 8) - 52;
function measure() {
  $("usage").textContent =
    encoder.encode($("message").value).length + " / " + capacity() + " bytes";
}
$("message").oninput = measure;
bind("clear", () => {
  $("message").value = "";
  $("password").value = "";
  measure();
});
function update() {
  measure();
  $("capacity").textContent = capacity() + " bytes available · opaque PNG only";
  $("save").hidden = true;
}
const sky = ctx.createLinearGradient(0, 0, 0, 400);
sky.addColorStop(0, "#442369");
sky.addColorStop(1, "#ffae79");
ctx.fillStyle = sky;
ctx.fillRect(0, 0, 640, 400);
ctx.fillStyle = "#ffda90";
ctx.beginPath();
ctx.arc(400, 177, 79, 0, Math.PI * 2);
ctx.fill();
for (let j = 0; j < 4; j++) {
  ctx.fillStyle = ["#94558b", "#633a79", "#36235e", "#1b163a"][j];
  for (let x = 0; x < 640; x++)
    ctx.fillRect(
      x,
      210 + j * 49 + 35 * Math.sin(x / 80 + j * 2) + 8 * Math.cos(x / 26),
      1,
      400,
    );
}
update();
$("file").onchange = async () => {
  try {
    const file = $("file").files[0];
    if (!file || file.type !== "image/png" || file.size > 8000000)
      throw Error();
    const img = await createImageBitmap(file);
    if (img.width * img.height > 4000000 || img.width * img.height < 200)
      throw Error();
    const temp = document.createElement("canvas");
    temp.width = img.width;
    temp.height = img.height;
    const c = temp.getContext("2d");
    c.drawImage(img, 0, 0);
    if (
      c
        .getImageData(0, 0, img.width, img.height)
        .data.some((x, i) => i % 4 === 3 && x !== 255)
    )
      throw Error();
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.drawImage(img, 0, 0);
    update();
    show("");
  } catch {
    show(
      "Previous image retained. Choose an opaque PNG, 200–4M pixels, up to 8 MB.",
    );
  }
};
async function key(salt) {
  const pass = $("password").value;
  if (pass.length < 12) throw Error("Use at least 12 characters.");
  const raw = await crypto.subtle.importKey(
    "raw",
    encoder.encode(pass),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
// Use one low bit per RGB channel. Skip alpha to preserve opacity.
const channel = (i) => i + Math.floor(i / 3);
const pixels = () => ctx.getImageData(0, 0, canvas.width, canvas.height);
bind("hide", async () => {
  const message = encoder.encode($("message").value);
  if (!message.length || message.length > capacity())
    throw Error("Enter a note within the byte limit.");
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await key(salt),
    message,
  );
  const payload = new Uint8Array(36 + cipher.byteLength);
  payload.set(encoder.encode("SV01"));
  new DataView(payload.buffer).setUint32(4, cipher.byteLength);
  payload.set(salt, 8);
  payload.set(iv, 24);
  payload.set(new Uint8Array(cipher), 36);
  const frame = pixels();
  if (payload.length * 8 > frame.width * frame.height * 3)
    throw Error("Image changed. Retry.");
  for (let i = 0; i < payload.length * 8; i++) {
    const j = channel(i);
    frame.data[j] = (frame.data[j] & 254) | ((payload[i >> 3] >> (i % 8)) & 1);
  }
  ctx.putImageData(frame, 0, 0);
  $("save").href = canvas.toDataURL();
  $("save").hidden = false;
  $("message").value = "";
  measure();
  show("Note sealed. Save the PNG.");
});
bind("read", async () => {
  const frame = pixels();
  function unpack(n) {
    const bytes = new Uint8Array(n);
    for (let i = 0; i < n * 8; i++)
      bytes[i >> 3] |= (frame.data[channel(i)] & 1) << (i % 8);
    return bytes;
  }
  const header = unpack(36),
    length = new DataView(header.buffer).getUint32(4);
  if (
    new TextDecoder().decode(header.slice(0, 4)) !== "SV01" ||
    length < 17 ||
    length > capacity() + 16
  )
    throw Error("No supported note found.");
  const secret = await key(header.slice(8, 24));
  try {
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: header.slice(24) },
      secret,
      unpack(36 + length).slice(36),
    );
    $("message").value = new TextDecoder().decode(plain);
    measure();
    show("Note recovered.");
  } catch {
    throw Error("Incorrect passphrase or modified image.");
  }
});
