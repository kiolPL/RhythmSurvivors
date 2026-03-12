const { spawn } = require("child_process");
const path = require("path");
const { pathToFileURL } = require("url");

const cwd = __dirname;
const clientPath = path.join(
  process.env.USERPROFILE,
  ".codex",
  "skills",
  "develop-web-game",
  "scripts",
  "web_game_playwright_client.js"
);
const actionFile = process.argv[2] || path.join(cwd, "test-actions-smoke.json");
const screenshotDir = process.argv[3] || path.join(cwd, "output", "web-game");
const iterations = process.argv[4] || "3";
const pauseMs = process.argv[5] || "250";
const resolverPath = pathToFileURL(path.join(cwd, "playwright-resolver.mjs")).href;
const registerSnippet =
  "data:text/javascript," +
  encodeURIComponent(
    "import { register } from 'node:module';" +
      " import { pathToFileURL } from 'node:url';" +
      ` register(${JSON.stringify(resolverPath)}, pathToFileURL('./'));`
  );

function onceReady(server) {
  return new Promise((resolve, reject) => {
    let stderr = "";
    const timer = setTimeout(() => {
      reject(new Error("Timed out waiting for local server to start."));
    }, 5000);

    server.stdout.on("data", (chunk) => {
      const text = chunk.toString();
      process.stdout.write(text);
      if (text.includes("http://127.0.0.1")) {
        clearTimeout(timer);
        resolve();
      }
    });

    server.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      process.stderr.write(chunk.toString());
    });

    server.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Server exited early with code ${code}. ${stderr}`));
    });
  });
}

async function main() {
  const server = spawn(process.execPath, [path.join(cwd, "server.js")], {
    cwd,
    stdio: ["ignore", "pipe", "pipe"],
  });

  try {
    await onceReady(server);
    await new Promise((resolve, reject) => {
      const child = spawn(
        process.execPath,
        [
          "--import",
          registerSnippet,
          clientPath,
          "--url",
          "http://127.0.0.1:4173",
          "--actions-file",
          actionFile,
          "--iterations",
          iterations,
          "--pause-ms",
          pauseMs,
          "--screenshot-dir",
          screenshotDir,
        ],
        { cwd, stdio: "inherit" }
      );
      child.on("exit", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Playwright client exited with code ${code}.`));
      });
      child.on("error", reject);
    });
  } finally {
    server.kill();
  }
}

main().catch((error) => {
  console.error(error.stack || error.message || error);
  process.exit(1);
});
