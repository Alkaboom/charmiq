# Regenerates every PWA asset at the exact pixel dimensions declared in the manifest.
# Source: assets/images/charmiq-logo.png (CharmIQ logo). Output: public/icons/* and public/screenshots/*.

Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root "assets\images\charmiq-logo.png"
$bg = [System.Drawing.Color]::FromArgb(10, 10, 15)  # #0A0A0F — matches theme
$green = [System.Drawing.Color]::FromArgb(0, 255, 127)

if (-not (Test-Path $source)) {
  Write-Error "Source logo not found at $source"
  exit 1
}

$logo = [System.Drawing.Image]::FromFile($source)
$logoRatio = $logo.Width / $logo.Height

function Make-IconPng {
  param(
    [int]$size,
    [string]$outPath,
    [double]$logoFillRatio = 0.75  # how much of the canvas the logo takes up
  )

  $bmp = New-Object System.Drawing.Bitmap($size, $size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear($bg)

  # Preserve the original logo's aspect ratio inside the square canvas.
  $maxEdge = [int]($size * $logoFillRatio)
  if ($script:logoRatio -ge 1) {
    $w = $maxEdge
    $h = [int]($maxEdge / $script:logoRatio)
  } else {
    $h = $maxEdge
    $w = [int]($maxEdge * $script:logoRatio)
  }
  $x = [int](($size - $w) / 2)
  $y = [int](($size - $h) / 2)
  $g.DrawImage($script:logo, $x, $y, $w, $h)

  $g.Dispose()
  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Host "  [$size x $size] -> $outPath"
}

function Make-ScreenshotPng {
  param(
    [int]$width,
    [int]$height,
    [string]$title,
    [string]$subtitle,
    [string]$outPath
  )

  $bmp = New-Object System.Drawing.Bitmap($width, $height)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.Clear($bg)

  # Logo in upper third, preserving aspect
  $logoW = [int]($width * 0.45)
  $logoH = [int]($logoW / $script:logoRatio)
  $logoX = [int](($width - $logoW) / 2)
  $logoY = [int]($height * 0.22)
  $g.DrawImage($script:logo, $logoX, $logoY, $logoW, $logoH)

  # Title
  $titleFont = New-Object System.Drawing.Font("Segoe UI", [single]([math]::Floor($width / 14)), [System.Drawing.FontStyle]::Bold)
  $titleBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
  $titleSize = $g.MeasureString($title, $titleFont)
  $titleX = ($width - $titleSize.Width) / 2
  $titleY = $logoY + $logoH + ($height * 0.05)
  $g.DrawString($title, $titleFont, $titleBrush, $titleX, $titleY)

  # Subtitle
  $subFont = New-Object System.Drawing.Font("Segoe UI", [single]([math]::Floor($width / 28)))
  $subBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(180, 180, 180))
  $subSize = $g.MeasureString($subtitle, $subFont)
  $subX = ($width - $subSize.Width) / 2
  $subY = $titleY + $titleSize.Height + ($height * 0.015)
  $g.DrawString($subtitle, $subFont, $subBrush, $subX, $subY)

  # Accent line
  $accentPen = New-Object System.Drawing.Pen($green, [single]6)
  $lineW = [int]($width * 0.25)
  $g.DrawLine($accentPen, [int](($width - $lineW) / 2), [int]($height * 0.77), [int](($width + $lineW) / 2), [int]($height * 0.77))

  $titleFont.Dispose()
  $subFont.Dispose()
  $titleBrush.Dispose()
  $subBrush.Dispose()
  $accentPen.Dispose()
  $g.Dispose()
  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Host "  [$width x $height] -> $outPath"
}

# --- Icons ---
$iconDir = Join-Path $root "public\icons"
New-Item -ItemType Directory -Force -Path $iconDir | Out-Null

Write-Host "Generating icons..."
Make-IconPng -size 192 -outPath (Join-Path $iconDir "icon-192.png") -logoFillRatio 0.78
Make-IconPng -size 512 -outPath (Join-Path $iconDir "icon-512.png") -logoFillRatio 0.78
# Maskable versions leave ~20% safe-zone padding on every edge (logo fills ~60% of canvas)
Make-IconPng -size 192 -outPath (Join-Path $iconDir "icon-maskable-192.png") -logoFillRatio 0.58
Make-IconPng -size 512 -outPath (Join-Path $iconDir "icon-maskable-512.png") -logoFillRatio 0.58

# --- Screenshots ---
$shotDir = Join-Path $root "public\screenshots"
New-Item -ItemType Directory -Force -Path $shotDir | Out-Null

Write-Host "Generating screenshots..."
Make-ScreenshotPng -width 1080 -height 1920 `
  -title "CharmIQ" `
  -subtitle "Pick your style. Get 3 perfect replies." `
  -outPath (Join-Path $shotDir "screen1.png")

Make-ScreenshotPng -width 1080 -height 1920 `
  -title "AI Coach" `
  -subtitle "Charmer . Romantic . Smooth . Freak" `
  -outPath (Join-Path $shotDir "screen2.png")

$logo.Dispose()
Write-Host "Done."
