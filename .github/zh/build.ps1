$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$engine = Join-Path $root 'launcher/src-tauri/resources/engine'
$metadata = Get-Content -LiteralPath (Join-Path $engine 'engine.txt')
$engineFile = Join-Path $engine 'leila.exe'
if ($metadata.Count -lt 3 -or (Get-FileHash -LiteralPath $engineFile).Hash -ne $metadata[1]) {
    throw 'Engine metadata or checksum mismatch'
}
Push-Location (Join-Path $root 'launcher')
try {
    npm.cmd ci --ignore-scripts --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }
    npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed' }
    cargo test --locked --release --lib --manifest-path src-tauri/Cargo.toml -j 4 -- --test-threads=4
    if ($LASTEXITCODE -ne 0) { throw 'Launcher tests failed' }
    npm.cmd run release -- -- --locked
    if ($LASTEXITCODE -ne 0) { throw 'Tauri packaging failed' }
    $exe = Get-Item -LiteralPath 'src-tauri/target/release/leila.exe'
    if ($exe.Length -le (Get-Item -LiteralPath $engineFile).Length -or
        $exe.VersionInfo.ProductVersion -ne (Get-Content -LiteralPath package.json -Raw | ConvertFrom-Json).version) {
        throw 'Launcher size or version mismatch'
    }
    python -c "import pathlib,sys; sys.exit(0 if pathlib.Path(sys.argv[1]).read_bytes() in pathlib.Path(sys.argv[2]).read_bytes() else 1)" $engineFile $exe.FullName
    if ($LASTEXITCODE -ne 0) { throw 'The verified engine is missing from the EXE' }
    git diff --exit-code --quiet -- package-lock.json src-tauri/Cargo.lock
    if ($LASTEXITCODE -ne 0) { throw 'Unexpected lockfile changes' }
    Get-FileHash -LiteralPath $exe.FullName -Algorithm SHA256
} finally {
    Pop-Location
}
