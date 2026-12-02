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
# Ruff e mypy olham só os arquivos alterados em relação à origin/main: o código antigo
# ainda tem erros que serão zerados num lote próprio.

# Continue: os comandos externos (pytest, git, npx) sao julgados pelo codigo de saida
$ErrorActionPreference = "Continue"
$root = $PSScriptRoot
$failures = New-Object System.Collections.Generic.List[string]

function Write-Step([string]$text) { Write-Host "`n=== $text ===" -ForegroundColor Cyan }

$python = Join-Path $root "backend\.venv\Scripts\python.exe"
if (-not (Test-Path $python)) { $python = "python" }

# Arquivos Python alterados (commits ainda não enviados + mudanças não commitadas)
Push-Location $root
git fetch -q origin main
$changed = @(git diff --name-only --diff-filter=d origin/main -- "backend/*.py") +
           @(git ls-files --others --exclude-standard -- "backend/*.py") |
           Where-Object { $_ } | Sort-Object -Unique
Pop-Location
$changedInBackend = @($changed | ForEach-Object { $_ -replace "^backend/", "" })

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

    $pyChanged = @($changedInBackend | Where-Object { $_ -like "*.py" })
    if ($pyChanged.Count -eq 0) {
        Write-Step "Ruff e mypy: nenhum arquivo Python alterado"
    } else {
        Write-Step "Ruff nos arquivos alterados"
        & $python -m ruff check --no-cache @pyChanged
        if ($LASTEXITCODE -ne 0) { $failures.Add("ruff") }

        Write-Step "mypy nos arquivos alterados"
        # mypy roda no projeto todo (precisa dos imports), mas so os erros dos arquivos alterados contam
        $patterns = $pyChanged | ForEach-Object { [regex]::Escape(($_ -replace "/", "\")) + ":" }
        $mypyOut = & $python -m mypy app main.py | Out-String
        $ours = @($mypyOut -split "`r?`n" | Where-Object {
            $line = $_ -replace "/", "\"
            $patterns | Where-Object { $line -match "^$_" }
        })
        if ($ours.Count -gt 0) { $ours | ForEach-Object { Write-Host $_ }; $failures.Add("mypy") }
        else { Write-Host "Nenhum erro de tipo nos arquivos alterados." }
    }
} finally {
    Pop-Location
}

Write-Step "App: checagem de TypeScript"
Push-Location (Join-Path $root "mobile")
try {
    if (-not (Test-Path "node_modules")) {
        Write-Host "mobile\node_modules nao existe: rode 'npm ci' na pasta mobile." -ForegroundColor Red
        $failures.Add("tsc (sem node_modules)")
    } else {
        npx tsc --noEmit
        if ($LASTEXITCODE -ne 0) { $failures.Add("tsc") }
    }
} finally {
    Pop-Location
}

if ($failures.Count -gt 0) {
    Write-Host "`nFALHOU: $($failures -join ', '). Nao suba na main." -ForegroundColor Red
    exit 1
}
Write-Host "`nTUDO CERTO: pode subir na main." -ForegroundColor Green
