$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$toolRoot = Join-Path $projectRoot 'tools/vendor/pixelod'
$skillRoot = Join-Path $projectRoot 'skills/pixelart'
$archive = Join-Path $projectRoot 'tools/pixelod-download.zip'
$staging = Join-Path $projectRoot 'tools/pixelod-download'

if (-not (Test-Path -LiteralPath $toolRoot)) {
    if ((Test-Path -LiteralPath $archive) -or (Test-Path -LiteralPath $staging)) {
        throw 'Previous download files exist in tools/pixelod-download*. Inspect or rename them before retrying.'
    }
    Invoke-WebRequest -Uri 'https://codeload.github.com/fatkovik/Pixelod-skill/zip/refs/heads/master' -OutFile $archive
    Expand-Archive -LiteralPath $archive -DestinationPath $staging
    $downloadedRoot = Join-Path $staging 'Pixelod-skill-master'
    if (-not (Test-Path -LiteralPath (Join-Path $downloadedRoot 'pixelart.js'))) {
        throw 'Downloaded repository is missing pixelart.js.'
    }
    New-Item -ItemType Directory -Force -Path (Split-Path $toolRoot -Parent) | Out-Null
    Move-Item -LiteralPath $downloadedRoot -Destination $toolRoot
}

Push-Location $toolRoot
try {
    # Keep third-party lifecycle scripts disabled; prebuilt canvas packages are optional dependencies.
    & npm.cmd install --ignore-scripts --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'Pixelod dependency installation failed.' }
    & node pixelart.js --help
    if ($LASTEXITCODE -ne 0) { throw 'Pixelod CLI smoke check failed.' }
} finally {
    Pop-Location
}

$upstreamSkill = Join-Path $toolRoot 'skill/pixelart'
if (-not (Test-Path -LiteralPath (Join-Path $upstreamSkill 'SKILL.md'))) {
    throw 'Upstream skill/pixelart/SKILL.md was not found.'
}
if (-not (Test-Path -LiteralPath $skillRoot)) {
    Copy-Item -LiteralPath $upstreamSkill -Destination $skillRoot -Recurse
}
Write-Host 'Pixelod CLI and upstream skill installed locally. Return to Codex for instruction review, adaptation and the in-game trial.'
