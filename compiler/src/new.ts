// Starter projects for `velith new` (v0.26).
// Three templates: cli (default), lib and web. Every project builds and runs
// with no extra files, and each one prints the exact next commands.

import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync, copyFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { err } from "./diagnostics.ts";

export type NewTemplate = "cli" | "lib" | "web";

export interface NewTemplateInfo {
  name: NewTemplate;
  summary: string;
}

export const NEW_TEMPLATES: NewTemplateInfo[] = [
  { name: "cli", summary: "A command-line program that greets you (default)" },
  { name: "lib", summary: "A reusable library with greet(), a runnable main and a test" },
  { name: "web", summary: "A browser app: index.html loads the built Wasm and shows its output" },
];

export function isNewTemplate(value: string): value is NewTemplate {
  return value === "cli" || value === "lib" || value === "web";
}

export function templateListText(): string {
  const lines = ["Templates for `velith new`:"];
  for (const t of NEW_TEMPLATES) lines.push(`  ${t.name.padEnd(4)} ${t.summary}`);
  return lines.join("\n") + "\n";
}

function cliSource(name: string): string {
  return `import std::io as io

fn main() {
    let args = io::args
    let who = if len(args) > 0 { args[0] } else { "world" }
    print("Hello, {who}! This is ${name}.")
}
`;
}

function libSource(name: string): string {
  return `// ${name}: a small reusable Velith library with a runnable main and a test.
fn greet(who: String) -> String {
    return "Hello, {who}! This is ${name}."
}

fn main() {
    print(greet("Velith"))
}

#[test]
fn greets() {
    assert(greet("Ada") == "Hello, Ada! This is ${name}.", "greets Ada")
}
`;
}

function webSource(name: string): string {
  return `// ${name}: this program runs natively with \`velith run\` and in the browser
// after \`velith build --target wasm\`.
fn main() {
    print("Hello from ${name}!")
}
`;
}

function cliReadme(name: string): string {
  return `# ${name}

A Velith command-line program made with \`velith new ${name}\`.

## Files

- \`velith.toml\` is the project manifest.
- \`src/main.vel\` is the program. \`main\` prints a greeting.

## Run it

\`\`\`sh
velith run
velith run -- Velith
velith build
./dist/${name}
\`\`\`

\`velith run\` builds the program for your computer and runs it. \`velith build\`
writes \`dist/${name}\` (or \`dist/${name}.exe\` on Windows). Edit \`src/main.vel\`
and run the same commands again.
`;
}

function libReadme(name: string): string {
  return `# ${name}

A reusable Velith library made with \`velith new ${name} --template lib\`.

## Files

- \`velith.toml\` is the project manifest; the entry is \`src/lib.vel\`.
- \`src/lib.vel\` exports \`greet(who: String) -> String\` and has a small \`main\`
  so the project runs right away.
- The \`#[test]\` function runs with \`velith test\`.

## Run it

\`\`\`sh
velith run
velith test
velith build
\`\`\`

Other projects can import this folder as a path dependency in their
\`velith.toml\`:

\`\`\`toml
[dependencies]
${name} = { path = "../${name}" }
\`\`\`
`;
}

function webReadme(name: string): string {
  return `# ${name}

A Velith browser app made with \`velith new ${name} --template web\`.

## Files

- \`velith.toml\` is the project manifest.
- \`src/main.vel\` prints a greeting.
- \`index.html\` loads the built Wasm and shows the printed output.
- \`velith.js\` is the browser loader (no dependencies, no build step).
- \`serve.mjs\` is a small static server for trying the page locally.

## Run it in a terminal

\`\`\`sh
velith run
\`\`\`

## Build it for the browser

\`\`\`sh
velith build --target wasm
node serve.mjs
\`\`\`

Open http://localhost:8080/ in a browser. \`index.html\` fetches
\`dist/${name}.wasm\`, so serve the folder with \`serve.mjs\` instead of
double-clicking the file. Use \`PORT=9000 node serve.mjs\` for another port. The page shows the program output after the module
runs. Edit \`src/main.vel\`, run \`velith build --target wasm\` again, and
reload the page.
`;
}

function serveMjs(): string {
  return `// Small static server for this project: node serve.mjs (PORT=9000 to change).
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";

const root = process.cwd();
const port = Number(process.env.PORT || 8080);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
};

createServer(function (req, res) {
  let pathname = decodeURIComponent((req.url || "/").split("?")[0]);
  if (pathname === "/") pathname = "/index.html";
  const file = normalize(join(root, pathname));
  const inside = file === root || file.startsWith(root.endsWith(sep) ? root : root + sep);
  if (!inside || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }
  res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
}).listen(port, "127.0.0.1", function () {
  console.log("Serving " + root + " at http://localhost:" + port + "/");
});
`;
}

function webIndexHtml(name: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${name}</title>
  <style>
    body { margin: 0; padding: 2rem; background: #08080a; color: #f2efe7; font: 16px/1.6 system-ui, sans-serif; }
    main { max-width: 42rem; }
    h1 { margin: 0 0 .5rem; font-size: 1.5rem; }
    #app { color: #9c9a93; }
    pre { margin: 1.25rem 0 0; padding: 1rem; border: 1px solid #26262e; border-radius: 10px; background: #0e0e11; color: #f2efe7; white-space: pre-wrap; }
  </style>
</head>
<body>
  <main>
    <h1>${name}</h1>
    <p id="app">Loading...</p>
    <pre id="output" aria-live="polite"></pre>
  </main>
  <script src="velith.js"></script>
  <script>
    (function () {
      var output = document.getElementById("output");
      var app = document.getElementById("app");
      function show(line) {
        output.textContent = output.textContent ? output.textContent + "\\n" + line : line;
        if (app) app.textContent = line;
      }
      Velith.load("dist/${name}.wasm", show)
        .then(function (program) {
          if (program.has("main")) program.run("main");
        })
        .catch(function (err) {
          show("Error: " + err.message);
        });
    })();
  </script>
</body>
</html>
`;
}

export interface NewProjectResult {
  dir: string;
  name: string;
  template: NewTemplate;
  files: string[];
  nextCommands: string[];
  webUrl: string | null;
}

function cliError(code: string, message: string, length: number, help: string) {
  return err(code, message, { file: "<cli>", line: 1, col: 1, offset: 0 }, Math.max(1, length), help);
}

/** Create a starter project in a new or empty folder. Throws CompileError on refusal. */
export function createProject(raw: string, template: NewTemplate, cwd: string = process.cwd()): NewProjectResult {
  const dir = resolve(cwd, raw);
  const name = basename(dir);
  if (!/^[A-Za-z0-9_-]+$/.test(name) || name === "." || name === "..") {
    throw cliError("E0405", `bad project name \`${raw}\``, raw.length, "use letters, digits, `_` or `-`");
  }
  if (existsSync(dir)) {
    if (!statSync(dir).isDirectory()) {
      throw cliError("E0407", `\`${raw}\` already exists and is not a folder`, raw.length, "choose a new folder name");
    }
    if (readdirSync(dir).length > 0) {
      throw cliError("E0407", `folder \`${raw}\` already exists and is not empty`, raw.length, "choose a new folder name or remove its files");
    }
  }
  const srcDir = join(dir, "src");
  mkdirSync(srcDir, { recursive: true });
  const entryFile = template === "lib" ? "src/lib.vel" : "src/main.vel";
  const manifest = `name = "${name}"\nversion = "0.1.0"\nentry = "${entryFile}"\n\n[dependencies]\n`;
  const source = template === "cli" ? cliSource(name) : template === "lib" ? libSource(name) : webSource(name);
  const readme = template === "cli" ? cliReadme(name) : template === "lib" ? libReadme(name) : webReadme(name);

  const files: string[] = [];
  const write = (rel: string, text: string) => {
    const path = join(dir, rel);
    writeFileSync(path, text, "utf8");
    files.push(rel);
  };
  write("velith.toml", manifest);
  write(entryFile, source);
  write("README.md", readme);
  if (template === "web") {
    write("index.html", webIndexHtml(name));
    write("serve.mjs", serveMjs());
    const loader = fileURLToPath(new URL("../../demos/velith.js", import.meta.url));
    const loaderPath = join(dir, "velith.js");
    copyFileSync(loader, loaderPath);
    files.push("velith.js");
  }

  const nextCommands = template === "web"
    ? [`cd ${raw}`, "velith run", "velith build --target wasm", "node serve.mjs"]
    : template === "lib"
      ? [`cd ${raw}`, "velith run", "velith test", "velith build"]
      : [`cd ${raw}`, "velith run", "velith build"];
  return {
    dir,
    name,
    template,
    files,
    nextCommands,
    webUrl: template === "web" ? "http://localhost:8080/" : null,
  };
}
