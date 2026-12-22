# Install the Velith compiler from a release archive into $HOME\.velith\bin.
# Windows (PowerShell 5.1 or newer). UNVERIFIED-WINDOWS: this script has not
# been run on Windows yet; see docs/start.html.
# Usage: powershell -ExecutionPolicy Bypass -File scripts\install.ps1 [-Version 0.31.0] [-Archive path.zip]
# Set VELITH_VERSION or VELITH_ARCHIVE to override the defaults.

param(
  [string]$Version = "",
  [string]$Archive = ""
)

$ErrorActionPreference = "Stop"
if (-not $Version) {
  if ($env:VELITH_VERSION) { $Version = $env:VELITH_VERSION } else { $Version = "0.31.0" }
}
if (-not $Archive) { $Archive = $env:VELITH_ARCHIVE }

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
  Write-Error "Velith needs Node.js 24 or newer. Install it from https://nodejs.org/ and run this again."
  exit 1
}
$nodeVersion = (& node --version).Trim()
$nodeMajor = [int](& node -p "parseInt(process.versions.node.split('.')[0], 10)")
if ($nodeMajor -lt 24) {
  Write-Error "Velith needs Node.js 24 or newer (found $nodeVersion). Install a newer Node.js from https://nodejs.org/."
  exit 1
}

$homeDir = $HOME
if (-not $homeDir) { $homeDir = $env:USERPROFILE }
if (-not $homeDir) {
  Write-Error "HOME is not set."
  exit 1
}
$binDir = Join-Path $homeDir ".velith\bin"
$shareDir = Join-Path $homeDir ".velith\share\velith-$Version"

$tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("velith-install-" + [Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tmp -Force | Out-Null
try {
  if (-not $Archive) {
    $url = "https://github.com/opencodepers/velith/releases/download/v$Version/velith-v$Version.zip"
    $Archive = Join-Path $tmp "velith-v$Version.zip"
    Write-Host "Downloading Velith v$Version..."
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri $url -OutFile $Archive -UseBasicParsing
  } else {
    Write-Host "Using local archive $Archive..."
  }

  $extract = Join-Path $tmp "extract"
  New-Item -ItemType Directory -Path $extract -Force | Out-Null
  Expand-Archive -Path $Archive -DestinationPath $extract -Force
  $src = Join-Path $extract "velith-v$Version"
  if (-not (Test-Path (Join-Path $src "compiler\src\cli.ts"))) {
    Write-Error "archive does not contain velith-v$Version/compiler/src/cli.ts"
    exit 1
  }

  New-Item -ItemType Directory -Path $binDir -Force | Out-Null
  New-Item -ItemType Directory -Path (Split-Path $shareDir -Parent) -Force | Out-Null
  if (Test-Path $shareDir) { Remove-Item -Recurse -Force $shareDir }
  Move-Item -Path $src -Destination $shareDir

  $cli = Join-Path $shareDir "compiler\src\cli.ts"
  $shim = Join-Path $binDir "velith.cmd"
  $shimText = "@echo off`r`nnode `"$cli`" %*`r`n"
  Set-Content -Path $shim -Value $shimText -Encoding Ascii -NoNewline

  $installed = (& node $cli --version).Trim()
  Write-Host "Installed $installed to $shim"

  $hasCompiler = $false
  if ($env:CC) {
    $hasCompiler = $true
  } else {
    foreach ($name in @("clang", "gcc", "cc")) {
      if (Get-Command $name -ErrorAction SilentlyContinue) { $hasCompiler = $true; break }
    }
  }
  if (-not $hasCompiler) {
    Write-Warning "no C compiler found (clang or gcc). Native builds need one; velith run --wasm and web builds work without it."
  }

  Write-Host ""
  Write-Host "Add this folder to your user PATH, then open a new terminal:"
  Write-Host "  `$env:Path = `"$binDir;`$env:Path`""
  Write-Host "To save it for your user account (current user, not the whole machine):"
  Write-Host "  [Environment]::SetEnvironmentVariable(`"Path`", `"$binDir;`" + [Environment]::GetEnvironmentVariable(`"Path`", `"User`"), `"User`")"
  Write-Host ""
  Write-Host "Then run:"
  Write-Host "  velith --version"
} finally {
  if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
}
