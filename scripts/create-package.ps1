$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$dist = Join-Path $root 'dist'
$package = Get-Content -Raw -LiteralPath (Join-Path $root 'package.json') | ConvertFrom-Json
$version = $package.version
$zipName = "n8n-cobrancas-inteligentes-$version.zip"
$zipPath = Join-Path $dist $zipName

New-Item -ItemType Directory -Force -Path $dist | Out-Null
if (Test-Path $zipPath) { Remove-Item -Force $zipPath }

$items = @(
  'README.md',
  'SKILL.md',
  'package.json',
  '.gitignore',
  'Dockerfile',
  'docker-compose.yml',
  '.env.example',
  'workflow-cobrancas-inteligentes.json',
  'n8n-cobrancas-inteligentes.pdf',
  'scripts',
  'backend',
  'tests',
  'docs'
)

$gif = Get-ChildItem -LiteralPath $root -File -Filter 'Storyboard Neon de *Cobran*.gif' | Select-Object -First 1
if (-not $gif) {
  throw 'Arquivo visual obrigatorio ausente: GIF do produto'
}
$items += $gif.Name

$stage = Join-Path ([IO.Path]::GetTempPath()) ("n8n-cobrancas-$([Guid]::NewGuid().ToString('N'))")
$stageRoot = Join-Path $stage "n8n-cobrancas-inteligentes-$version"
New-Item -ItemType Directory -Force -Path $stageRoot | Out-Null

foreach ($item in $items) {
  $source = Join-Path $root $item
  if (-not (Test-Path $source)) {
    throw "Arquivo obrigatorio ausente: $item"
  }
  $destination = Join-Path $stageRoot $item
  if (Test-Path $source -PathType Container) {
    Copy-Item -Recurse -Force $source $destination
  } else {
    Copy-Item -Force $source $destination
  }
}

$manifest = @(
  "Versao=$version",
  'Conteudo=n8n workflow, testes, scripts, Skill e documentacao',
  'Credenciais=Nenhuma credencial real inclusa',
  'Homologacao=Integracoes reais pendentes',
  'Backend=SQLite transacional com API HTTP local'
)
Set-Content -Encoding UTF8 -LiteralPath (Join-Path $stageRoot 'MANIFEST.txt') -Value $manifest

try {
  Compress-Archive -Path (Join-Path $stageRoot '*') -DestinationPath $zipPath
  $hash = (Get-FileHash -Algorithm SHA256 $zipPath).Hash.ToLowerInvariant()
  [IO.File]::WriteAllText(
    (Join-Path $dist 'SHA256SUMS.txt'),
    "$hash  $zipName`n",
    [Text.UTF8Encoding]::new($false)
  )
} finally {
  if (Test-Path $stage) {
    Remove-Item -Recurse -Force $stage
  }
}

Write-Output "ZIP=$zipPath"
Write-Output "SHA256=$hash"
