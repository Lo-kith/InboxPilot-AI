
param(
    [switch]$Local,
    [switch]$Docker,
    [switch]$Stop,
    [switch]$Logs,
    [switch]$Help
)

$ErrorActionPreference = "Stop"

$RepoUrl = "https://github.com/Lo-kith/InboxPilot-AI.git"
$ProjectDir = Join-Path $PSScriptRoot "InboxPilot-AI"
$RuntimeDir = Join-Path $env:TEMP "InboxPilot-AI"
$BackendUrl = "http://127.0.0.1:3001/api/health"
$FrontendUrl = "http://127.0.0.1:5173"

function Write-Step($Message) {
    Write-Host "`n[InboxPilot] $Message" -ForegroundColor Cyan
}

function Stop-Local {
    foreach ($name in @("backend", "frontend")) {
        $pidFile = Join-Path $RuntimeDir "$name.pid"

        if (Test-Path $pidFile) {
            $processId = [int](Get-Content $pidFile)
            if (Get-Process -Id $processId -ErrorAction SilentlyContinue) {
                & taskkill.exe /PID $processId /T /F | Out-Null
            }
            Remove-Item $pidFile -Force
        }
    }
    Write-Host "Local services stopped."
}

function Show-Logs {
    foreach ($name in @("backend", "frontend")) {
        $log = Join-Path $RuntimeDir "$name.log"
        if (Test-Path $log) {
            Write-Host "`n===== $name =====" -ForegroundColor Cyan
            Get-Content $log -Tail 30
        }
    }
}

function Install-Dependencies($Directory) {
    $package = Join-Path $Directory "package.json"

    if (!(Test-Path $package)) {
        throw "Missing package.json in $Directory"
    }

    if (Test-Path (Join-Path $Directory "package-lock.json")) {
        npm ci --prefix $Directory
    }
    else {
        npm install --prefix $Directory
    }

    if ($LASTEXITCODE -ne 0) {
        throw "Dependency installation failed in $Directory"
    }
}

function Start-Service($Name, $Directory) {
    $log = Join-Path $RuntimeDir "$Name.log"
    $pidFile = Join-Path $RuntimeDir "$Name.pid"

    $command = "Set-Location -LiteralPath '$Directory'; npm run dev *>&1 | Tee-Object -FilePath '$log'"

    $process = Start-Process powershell.exe `
        -ArgumentList @(
            "-NoProfile",
            "-ExecutionPolicy", "Bypass",
            "-Command", $command
        ) `
        -WindowStyle Hidden `
        -PassThru

    Set-Content -Path $pidFile -Value $process.Id
    Write-Host "Started $Name (PID: $($process.Id))"
}

if ($Help) {
    Write-Host @"
InboxPilot AI Launcher

.\start-inboxpilot.ps1
.\start-inboxpilot.ps1 -Local
.\start-inboxpilot.ps1 -Docker
.\start-inboxpilot.ps1 -Stop
.\start-inboxpilot.ps1 -Logs
.\start-inboxpilot.ps1 -Help
"@
    exit 0
}

New-Item -ItemType Directory -Path $RuntimeDir -Force | Out-Null

if ($Stop) {
    Stop-Local

    if (Get-Command docker -ErrorAction SilentlyContinue) {
        docker compose -f "$ProjectDir\docker-compose.yml" down
    }
    exit 0
}

if ($Logs) {
    Show-Logs
    exit 0
}

Write-Step "Checking Git..."

if (!(Get-Command git -ErrorAction SilentlyContinue)) {
    throw "Git is missing. Install Git for Windows first."
}

if (!(Test-Path $ProjectDir)) {
    Write-Step "Cloning InboxPilot AI..."
    git clone $RepoUrl $ProjectDir

    if ($LASTEXITCODE -ne 0) {
        throw "Git clone failed."
    }
}
else {
    Write-Step "Repository already exists. Reusing it."
}

Set-Location $ProjectDir

if ($Docker) {
    if (!(Get-Command docker -ErrorAction SilentlyContinue)) {
        throw "Docker is not installed."
    }

    docker compose up --build -d
    if ($LASTEXITCODE -ne 0) {
        throw "Docker startup failed."
    }

    Write-Host "Docker startup requested."
    exit 0
}

if (!(Get-Command node -ErrorAction SilentlyContinue) -or
    !(Get-Command npm -ErrorAction SilentlyContinue)) {
    throw "Node.js and npm are required. Install Node.js 20 or newer."
}

$backend = Join-Path $ProjectDir "backend"
$frontend = Join-Path $ProjectDir "frontend"

if (!(Test-Path $backend) -or !(Test-Path $frontend)) {
    throw "Expected backend and frontend folders. Check the repository structure."
}

Write-Step "Preparing environment..."

$envExample = Join-Path $ProjectDir ".env.example"
$backendEnv = Join-Path $backend ".env"

if (!(Test-Path $backendEnv) -and (Test-Path $envExample)) {
    Copy-Item $envExample $backendEnv
    Write-Host "Created backend/.env. Review its values before using integrations."
}

Write-Step "Checking Ollama..."

try {
    $ollama = Invoke-RestMethod "http://127.0.0.1:11434/api/tags" -TimeoutSec 3
    Write-Host "Ollama is running."

    $ollama.models | ForEach-Object {
        Write-Host "Model: $($_.name)"
    }
}
catch {
    Write-Host "Ollama is not running. Start Ollama separately if AI suggestions require it." -ForegroundColor Yellow
}

Write-Step "Installing backend dependencies..."
Install-Dependencies $backend

Write-Step "Installing frontend dependencies..."
Install-Dependencies $frontend

Stop-Local

Write-Step "Starting backend..."
Start-Service "backend" $backend

Write-Step "Starting frontend..."
Start-Service "frontend" $frontend

Write-Step "Checking backend health..."

$healthy = $false

for ($i = 0; $i -lt 30; $i++) {
    try {
        $response = Invoke-WebRequest $BackendUrl -TimeoutSec 2 -UseBasicParsing
        if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 300) {
            $healthy = $true
            break
        }
    }
    catch {
        Start-Sleep -Seconds 1
    }
}

Write-Host "`n===================================="
if ($healthy) {
    Write-Host "InboxPilot AI backend is healthy!" -ForegroundColor Green
}
else {
    Write-Host "Backend health check timed out." -ForegroundColor Yellow
    Write-Host "Check logs using -Logs"
}

Write-Host "Frontend: $FrontendUrl"
Write-Host "Backend:  $BackendUrl"
Write-Host "Logs:     .\start-inboxpilot.ps1 -Logs"
Write-Host "Stop:     .\start-inboxpilot.ps1 -Stop"
Write-Host "===================================="
