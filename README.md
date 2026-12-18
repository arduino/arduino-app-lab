# Arduino App Lab

This is the Arduino App Lab desktop application. It's a cross-platform application built with [Wails](https://wails.io)

<img src="docs/app-lab-screenshot.png" alt="Arduino App Lab" width="600">

## Issues

GitHub issue reports for both user and contributor facing bugs of App Lab are welcome. 

## Setup

Required: Node, Yarn, Go and the Wails CLI, at the versions in [`mise.toml`](mise.toml). [mise](https://mise.jdx.dev) is the recommended way to install them. To set them up without mise, see [Without mise](#without-mise).

### mise

mise installs each version in `mise.toml` once per machine and uses it in every checkout of this repo.

1. Install mise: https://mise.jdx.dev/getting-started.html
2. Hook it into your shell. Pick one:
   - `eval "$(mise activate zsh)"` (or `bash`) in your shell rc file. This works in interactive shells.
   - `eval "$(mise activate zsh --shims)"` in `~/.zprofile` (or `~/.bash_profile`). This also works in shells that IDEs and git hooks start.
3. Run `mise install` in the repo root.

Check the result: `node -v` prints `v26.1.0`, `yarn -v` prints `4.18.0`, `go version` prints `go1.27.4`, `wails version` prints `v2.17.0`.

On Windows, see step 2 of [docs/windows-setup.md](docs/windows-setup.md).

### Without mise

Install the tools another way (nvm, fnm, Homebrew, the official installers):

- **Node**: 26.1.0 or a newer 26.x.
- **Yarn**: 4.18.0. Corepack runs the version in `packageManager` in `package.json`: `npm install -g corepack && corepack enable`. Node 26 does not include corepack.
- **Go**: 1.27.4. An older Go downloads the version in `go.mod` itself.
- **Wails CLI**: `go install github.com/wailsapp/wails/v2/cmd/wails@v2.17.0`.

Nothing checks these versions when you run `yarn`.

If `yarn` stops with `This project's package.json defines "packageManager": "yarn@4.18.0". However the current global version of Yarn is 1.22.22`, a global Yarn 1 runs before the pinned one. Use mise, or enable corepack as above.


## Building (local machine)

To build a redistributable, production mode package:

1. Run `mise install` in the repo root (or see [Without mise](#without-mise)), then set up npm packages with `yarn`.
1. Install `wget`, `jq`, `zip` and `unzip` globally on your machine, using the right procedure for your operating system. 
    
    E.g. on macOS, you could use `brew install wget jq zip unzip`.    
    On a Debian based machine you could use `apt-get install wget jq zip unzip -y`.

1. On Linux, install WebKitGTK 4.1. On Ubuntu 24.04 the package is `libwebkit2gtk-4.1-dev`. The build command always passes `-tags webkit2_41` to `wails build`, so other WebKitGTK versions do not work with it. To build against WebKitGTK 4.0, run `./frontend/scripts/download.sh` from `standalone-apps/app-lab-desktop`, then run `wails build` there without the tag.
1. Run `yarn build:arduino-app-lab-desktop` in the repo root. The build runs bash scripts, so on Windows run it from Git Bash.

## Live Development

To run in live development mode, run `yarn start-app-lab-desktop` from the root of the project. This will run a Vite development server that will provide very fast hot reload of your frontend changes. If you want to develop in a browser
and have access to your Go methods, there is also a dev server that runs on `http://localhost:34115`. Connect
to this in your browser, and you can call your Go code from devtools.

### Logs and debugging

The terminal shows Info and above from the app and Warning and above from the Wails runtime. Set `APPLAB_LOG_LEVEL`
to `trace`, `debug`, `info`, `warn` or `error` to change both, for example `APPLAB_LOG_LEVEL=debug yarn start-app-lab-desktop`.
In a production build `APPLAB_LOG_LEVEL` changes the app logs only; the Wails runtime logs stay at `error`.

In dev builds the Arduino language server writes its output to `inols-err.log` instead of the terminal. The file is in
`<temp dir>/arduino_applab_workspace/logs/`, where `<temp dir>` is `$TMPDIR` (or `/tmp` when it is not set) on macOS and Linux,
and `%TEMP%` on Windows.

To see LSP messages and language server output in the dev-tools console, open an app's detail page and run
`arduinoLspDebug(true)` in the console. `arduinoLspDebug` exists only while an app's detail page is open. The setting
persists across reloads. Run `arduinoLspDebug(false)` to turn it off.

## A note for Linux users
Some users have reported issues selecting the Arduino Q board in App Lab on Linux. A solution can be found in this [post on the Arduino forum](https://forum.arduino.cc/t/solution-arduino-app-lab-ubuntu-does-nothing-when-selecting-the-board/1411373)

