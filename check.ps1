# Checagem completa antes de subir na main (backend + app).
#
# Uso, na pasta raiz do projeto:
#   powershell -ExecutionPolicy Bypass -File .\check.ps1
#
# Precisa de (uma vez só):
#   - backend\.venv com as ferramentas:  backend\.venv\Scripts\python -m pip install -r backend\requirements-dev.txt
#   - mobile\node_modules:               cd mobile; npm ci
# Opcional: $env:MIGRATIONS_POSTGRES_URL apontando para um Postgres VAZIO e descartável,
# para testar as migrações também em Postgres (o CI do GitHub sempre testa).
#
# Ruff (lint e formato) e mypy olham o backend inteiro: qualquer erro reprova.
# Formato fora do padrão se corrige com: backend\.venv\Scripts\python -m ruff format backend

# Continue: os comandos externos (pytest, ruff, npx) sao julgados pelo codigo de saida
$ErrorActionPreference = "Continue"
$root = $PSScriptRoot
$failures = New-Object System.Collections.Generic.List[string]

function Write-Step([string]$text) { Write-Host "`n=== $text ===" -ForegroundColor Cyan }

$python = Join-Path $root "backend\.venv\Scripts\python.exe"
if (-not (Test-Path $python)) { $python = "python" }

Push-Location (Join-Path $root "backend")
try {
    $env:SECRET_KEY = "test"
    $env:DATABASE_URL = "sqlite+aiosqlite:///:memory:"

    Write-Step "Backend: testes, migracoes e cobertura"
    if (-not $env:MIGRATIONS_POSTGRES_URL) {
        Write-Host "Aviso: MIGRATIONS_POSTGRES_URL nao definida. Migracoes testadas so em SQLite (o CI testa em Postgres)." -ForegroundColor Yellow
    }
    & $python -m pytest -q -p no:cacheprovider --cov --cov-report=term
    if ($LASTEXITCODE -ne 0) { $failures.Add("testes do backend") }

    Write-Step "Ruff (lint)"
    & $python -m ruff check --no-cache .
    if ($LASTEXITCODE -ne 0) { $failures.Add("ruff") }

    Write-Step "Ruff (formato)"
    & $python -m ruff format --check --no-cache .
    if ($LASTEXITCODE -ne 0) { $failures.Add("formato (rode: ruff format backend)") }

    Write-Step "mypy (tipos)"
    & $python -m mypy app main.py
    if ($LASTEXITCODE -ne 0) { $failures.Add("mypy") }
} finally {
    Pop-Location
}

Write-Step "App: checagem de TypeScript e testes (Jest)"
Push-Location (Join-Path $root "mobile")
try {
    if (-not (Test-Path "node_modules")) {
        Write-Host "mobile\node_modules nao existe: rode 'npm ci' na pasta mobile." -ForegroundColor Red
        $failures.Add("tsc (sem node_modules)")
    } else {
        npx tsc --noEmit
        if ($LASTEXITCODE -ne 0) { $failures.Add("tsc") }
        npx jest --ci
        if ($LASTEXITCODE -ne 0) { $failures.Add("testes do app") }
    }
} finally {
    Pop-Location
}

if ($failures.Count -gt 0) {
    Write-Host "`nFALHOU: $($failures -join ', '). Nao suba na main." -ForegroundColor Red
    exit 1
}
Write-Host "`nTUDO CERTO: pode subir na main." -ForegroundColor Green
