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
  'CHANGELOG.md',
  'package.json',
  '.gitignore',
  'Dockerfile',
  'docker-compose.yml',
  '.env.example',
  'workflows',
  'scripts',
  'backend',
  'tests',
  'docs'
)

$requiredAssets = @(
  (Join-Path $root 'docs/assets/n8n-cobrancas-inteligentes.pdf'),
  (Join-Path $root 'docs/assets/storyboard-cobrancas-inteligentes.gif')
)
foreach ($asset in $requiredAssets) {
  if (-not (Test-Path -LiteralPath $asset -PathType Leaf)) {
    throw "Asset obrigatorio ausente: $asset"
  }
}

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
  'Conteudo=workflow em workflows/, backend, Docker Compose, testes, scripts, Skill, changelog, documentacao e assets em docs/',
  'Credenciais=Nenhuma credencial real inclusa',
  'Homologacao=Execucao operacional 2.3.2 confirmada pelo responsavel em 2026-12-26; detalhes em docs/registro-execucao-n8n.md',
  'Backend=SQLite transacional com API HTTP autenticada em producao',
  'Seguranca=Arquivo .env real, tokens e dados pessoais excluidos'
)
Set-Content -Encoding UTF8 -LiteralPath (Join-Path $stageRoot 'MANIFEST.txt') -Value $manifest

try {
  Compress-Archive -Path (Join-Path $stageRoot '*') -DestinationPath $zipPath
  $hash = (Get-FileHash -Algorithm SHA256 $zipPath).Hash.ToLowerInvariant()
  [IO.File]::WriteAllText(
    (Join-Path $dist 'SHA256SUMS.txt'),
    "$hash  $zipName" + [Environment]::NewLine,
    [Text.UTF8Encoding]::new($false)
  )
} finally {
  if (Test-Path $stage) {
    Remove-Item -Recurse -Force $stage
  }
}

Write-Output "ZIP=$zipPath"
Write-Output "SHA256=$hash"
