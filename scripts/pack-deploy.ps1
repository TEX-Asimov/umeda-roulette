$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$Root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$ZipPath = Join-Path $Root "umeda-roulette-deploy.zip"

if (Test-Path $ZipPath) {
  Remove-Item $ZipPath -Force
}

$FilesToPack = New-Object System.Collections.Generic.List[string]
foreach ($single in @("package.json", "package-lock.json", "server.js", "Dockerfile", ".dockerignore")) {
  $p = Join-Path $Root $single
  if (Test-Path $p) {
    $FilesToPack.Add($p)
  }
}

foreach ($dir in @("data", "public")) {
  $dirPath = Join-Path $Root $dir
  if (Test-Path $dirPath) {
    Get-ChildItem -Path $dirPath -File -Recurse | ForEach-Object {
      $FilesToPack.Add($_.FullName)
    }
  }
}

$setupScript = Join-Path $Root "scripts\cloudshell-setup.sh"
if (Test-Path $setupScript) {
  $FilesToPack.Add($setupScript)
}

$zip = [System.IO.Compression.ZipFile]::Open($ZipPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  foreach ($fullPath in $FilesToPack) {
    $relative = $fullPath.Substring($Root.Length).TrimStart('\', '/').Replace('\', '/')
    if ($relative -match '^(node_modules/|\.env|\.git/)') {
      continue
    }
    $entry = $zip.CreateEntry($relative, [System.IO.Compression.CompressionLevel]::Optimal)
    $entryStream = $entry.Open()
    try {
      if ($relative.EndsWith(".sh")) {
        $text = [System.IO.File]::ReadAllText($fullPath, [System.Text.Encoding]::UTF8)
        $lfText = $text -replace "`r`n", "`n"
        $bytes = [System.Text.Encoding]::UTF8.GetBytes($lfText)
        $entryStream.Write($bytes, 0, $bytes.Length)
      } else {
        $fileStream = [System.IO.File]::OpenRead($fullPath)
        try {
          $fileStream.CopyTo($entryStream)
        } finally {
          $fileStream.Dispose()
        }
      }
    } finally {
      $entryStream.Dispose()
    }
  }
} finally {
  $zip.Dispose()
}

$sizeKB = [Math]::Round((Get-Item $ZipPath).Length / 1KB, 1)
Write-Output "Created: $ZipPath ($sizeKB KB)"
Write-Output ""
Write-Output "Next step — upload umeda-roulette-deploy.zip to Google Cloud Shell, then run:"
Write-Output "  unzip -o umeda-roulette-deploy.zip -d umeda-roulette && cd umeda-roulette && bash scripts/cloudshell-setup.sh"
