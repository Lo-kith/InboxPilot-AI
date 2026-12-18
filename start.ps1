param(
  [switch]$Local,
  [switch]$Docker,
  [switch]$Stop,
  [switch]$Logs,
  [switch]$Help
)

$ErrorActionPreference = 'Stop'
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $RootDir

if ($Help) {
  Write-Host @"
InboxPilot AI - Single-command runner

Usage:
  .\start.ps1           Start the whole project (uses Docker if running, else local Node.js)
  .\start.ps1 -Docker   Start using Docker Compose (backend + frontend + Ollama)
  .\start.ps1 -Local    Start locally with Node.js (npm run dev)
  .\start.ps1 -Stop     Stop Docker Compose services
  .\start.ps1 -Logs     Follow Docker Compose logs
"@
  exit 0
}

function Ensure-EnvFile {
  $backendEnv = Join-Path $RootDir 'backend\.env'
  $envExample = Join-Path $RootDir '.env.example'
  if (-not (Test-Path $backendEnv) -and (Test-Path $envExample)) {
    Copy-Item $envExample $backendEnv
    Write-Host '[setup] Created backend/.env from .env.example'
  }
}

function Get-ComposeCommand {
  if (Get-Command docker -ErrorAction SilentlyContinue) {
    $null = & docker compose version 2>$null
    if ($LASTEXITCODE -eq 0) {
      return @('docker', 'compose')
    }
  }
  if (Get-Command docker-compose -ErrorAction SilentlyContinue) {
    return @('docker-compose')
  }
  return $null
}

function Test-DockerReady {
  if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { return $false }
  $null = & docker info 2>$null
  if ($LASTEXITCODE -ne 0) { return $false }
  return ($null -ne (Get-ComposeCommand))
}

function Invoke-Compose {
  param([string[]]$Args)
  $compose = Get-ComposeCommand
  if ($null -eq $compose) {
    throw 'Docker Compose was not found.'
  }
  if ($compose.Length -eq 2) {
    & $compose[0] $compose[1] @Args
  } else {
    & $compose[0] @Args
  }
  if ($LASTEXITCODE -ne 0) {
    throw "Docker Compose exited with code $LASTEXITCODE"
  }
}

function Test-HostOllama {
  try {
    $null = Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 2
    return $true
  } catch {
    return $false
  }
}

function Wait-ForHealth {
  param([string]$Url)
  for ($i = 0; $i -lt 30; $i++) {
    try {
      $resp = Invoke-WebRequest -Uri $Url -TimeoutSec 2 -UseBasicParsing
      if ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 300) {
        return $true
      }
    } catch {
      Start-Sleep -Seconds 1
    }
  }
  return $false
}

if ($Stop) {
  Invoke-Compose @('down')
  Write-Host '[docker] Stopped all InboxPilot AI containers.'
  exit 0
}

if ($Logs) {
  Invoke-Compose @('logs', '-f')
  exit 0
}

Ensure-EnvFile

$useDocker = $Docker -or (-not $Local -and (Test-DockerReady))

if ($useDocker) {
  if (-not (Test-DockerReady)) {
    Write-Error 'Docker is not running or Docker Compose is unavailable. Start Docker Desktop or run .\start.ps1 -Local.'
    exit 1
  }

  if (Test-HostOllama) {
    Write-Host '[docker] Detected running host Ollama on http://localhost:11434; reusing host Ollama.'
    $env:DOCKER_OLLAMA_BASE_URL = 'http://host.docker.internal:11434'
    try {
      Invoke-Compose @('up', '--build', '-d', 'backend', 'frontend')
    } finally {
      Remove-Item Env:DOCKER_OLLAMA_BASE_URL -ErrorAction SilentlyContinue
    }
  } else {
    Write-Host '[docker] Starting full Docker stack (ollama, ollama-init, backend, frontend)...'
    Invoke-Compose @('up', '--build', '-d')
  }

  Write-Host '[docker] Waiting for backend health check...'
  if (Wait-ForHealth 'http://127.0.0.1:3001/api/health') {
    Write-Host ''
    Write-Host 'InboxPilot AI is running!'
    Write-Host '  Frontend: http://localhost:5173'
    Write-Host '  Backend:  http://localhost:3001/api/health'
    Write-Host '  Stop:     .\start.ps1 -Stop'
    Write-Host '  Logs:     .\start.ps1 -Logs'
  } else {
    Write-Error '[docker] Containers started, but health check timed out. Inspect logs with: .\start.ps1 -Logs'
    exit 1
  }
  exit 0
}

Write-Host '[local] Docker daemon not active; starting locally with Node.js...'
if (-not (Get-Command node -ErrorAction SilentlyContinue) -or -not (Get-Command npm -ErrorAction SilentlyContinue)) {
  Write-Error 'Neither Docker nor Node.js/npm is available. Install Docker Desktop or Node.js 20+.'
  exit 1
}

$needInstall = -not (Test-Path (Join-Path $RootDir 'node_modules')) -or
               -not (Test-Path (Join-Path $RootDir 'backend\node_modules')) -or
               -not (Test-Path (Join-Path $RootDir 'frontend\node_modules'))

if ($needInstall) {
  Write-Host '[local] Installing dependencies...'
  npm install
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Write-Host '[local] Starting frontend (http://localhost:5173) and backend (http://localhost:3001)...'
npm run dev
