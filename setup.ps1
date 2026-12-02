# MedInsight MERN — Local Setup Script
# Run this ONCE before starting the project:
#   powershell -ExecutionPolicy Bypass -File setup.ps1

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  MedInsight MERN — Local Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# ── 1. Generate stub model ────────────────────────────────────────────────────
Write-Host "[1/4] Checking stub model..." -ForegroundColor Yellow
$stubModel = Join-Path $root "..\models\stub\model.keras"
if (Test-Path $stubModel) {
    Write-Host "  ✓ Stub model already exists." -ForegroundColor Green
} else {
    Write-Host "  Generating stub model..." -ForegroundColor Gray
    $scriptPath = Join-Path $root "..\scripts\create_stub_model.py"
    python $scriptPath
    if ($LASTEXITCODE -ne 0) {
        Write-Host "  ✗ Failed to generate stub model. Make sure tensorflow is installed." -ForegroundColor Red
        Write-Host "    Run: pip install tensorflow" -ForegroundColor Gray
        exit 1
    }
    Write-Host "  ✓ Stub model created." -ForegroundColor Green
}

# ── 2. Install Python ML dependencies ────────────────────────────────────────
Write-Host ""
Write-Host "[2/4] Installing Python ML dependencies..." -ForegroundColor Yellow
Write-Host "  (tensorflow, numpy, pillow, huggingface_hub)" -ForegroundColor Gray

$reqFile = Join-Path $root "server\requirements.txt"
pip install -r $reqFile
if ($LASTEXITCODE -ne 0) {
    Write-Host "  ✗ pip install failed. Try running manually:" -ForegroundColor Red
    Write-Host "    pip install tensorflow numpy pillow huggingface_hub" -ForegroundColor Gray
    exit 1
}
Write-Host "  ✓ Python dependencies installed." -ForegroundColor Green

# ── 3. Install Node dependencies ──────────────────────────────────────────────
Write-Host ""
Write-Host "[3/4] Installing Node.js dependencies..." -ForegroundColor Yellow

Write-Host "  Installing server packages..." -ForegroundColor Gray
Set-Location (Join-Path $root "server")
npm install
if ($LASTEXITCODE -ne 0) { Write-Host "  ✗ npm install failed in server/" -ForegroundColor Red; exit 1 }

Write-Host "  Installing client packages..." -ForegroundColor Gray
Set-Location (Join-Path $root "client")
npm install
if ($LASTEXITCODE -ne 0) { Write-Host "  ✗ npm install failed in client/" -ForegroundColor Red; exit 1 }

Set-Location $root
Write-Host "  ✓ Node dependencies installed." -ForegroundColor Green

# ── 4. Start MongoDB ──────────────────────────────────────────────────────────
Write-Host ""
Write-Host "[4/4] Starting MongoDB..." -ForegroundColor Yellow

$mongoRunning = Test-NetConnection -ComputerName 127.0.0.1 -Port 27017 -WarningAction SilentlyContinue -InformationLevel Quiet -ErrorAction SilentlyContinue
if ($mongoRunning) {
    Write-Host "  ✓ MongoDB already running on port 27017." -ForegroundColor Green
} else {
    # Try starting the service (requires admin)
    try {
        Start-Service MongoDB -ErrorAction Stop
        Write-Host "  ✓ MongoDB service started." -ForegroundColor Green
    } catch {
        # Try starting mongod directly
        $mongodPath = "C:\Program Files\MongoDB\Server\8.0\bin\mongod.exe"
        if (-not (Test-Path $mongodPath)) {
            # Try other versions
            $mongodPath = Get-ChildItem "C:\Program Files\MongoDB" -Filter "mongod.exe" -Recurse -ErrorAction SilentlyContinue |
                          Select-Object -First 1 -ExpandProperty FullName
        }
        if ($mongodPath) {
            $dbPath = "C:\data\db"
            if (-not (Test-Path $dbPath)) { New-Item -ItemType Directory -Force $dbPath | Out-Null }
            Start-Process -FilePath $mongodPath -ArgumentList "--dbpath", $dbPath, "--port", "27017" -NoNewWindow
            Start-Sleep -Seconds 3
            Write-Host "  ✓ mongod started (dbpath: $dbPath)" -ForegroundColor Green
        } else {
            Write-Host "  ⚠ Could not start MongoDB automatically." -ForegroundColor Yellow
            Write-Host "    Start it manually: mongod --dbpath C:\data\db" -ForegroundColor Gray
            Write-Host "    Or use MongoDB Atlas and update MONGODB_URI in server/.env" -ForegroundColor Gray
        }
    }
}

# ── Done ──────────────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Setup complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "To start the app, open TWO terminals:" -ForegroundColor White
Write-Host ""
Write-Host "  Terminal 1 — Backend:" -ForegroundColor Yellow
Write-Host "    cd medinsightmern\server" -ForegroundColor Gray
Write-Host "    npm run dev" -ForegroundColor Gray
Write-Host "    -> http://localhost:5000/api/health" -ForegroundColor Gray
Write-Host ""
Write-Host "  Terminal 2 — Frontend:" -ForegroundColor Yellow
Write-Host "    cd medinsightmern\client" -ForegroundColor Gray
Write-Host "    npm run dev" -ForegroundColor Gray
Write-Host "    -> http://localhost:5173" -ForegroundColor Gray
Write-Host ""
