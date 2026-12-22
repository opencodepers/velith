// A small browser script served by `velith serve`.
fetch("/tiny.wasm")
  .then((res) => {
    if (!res.ok) throw new Error("HTTP " + res.status);
    return res.arrayBuffer();
  })
  .then((bytes) => {
    const ok = WebAssembly.validate(bytes);
    document.getElementById("status").textContent = ok
      ? "tiny.wasm loaded (" + bytes.byteLength + " bytes) and is valid WebAssembly"
      : "tiny.wasm loaded but did not validate";
  })
  .catch((err) => {
    document.getElementById("status").textContent = "tiny.wasm failed: " + err.message;
  });
