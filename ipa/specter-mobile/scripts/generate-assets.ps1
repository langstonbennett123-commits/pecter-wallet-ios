# Generates the Specter Wallet iOS app icon and launch splash PNGs.
# Source mark: specter-simulator/icons/specter.svg (ghost path, eyes, smile).
# Output: 1024x1024 opaque RGB icon + 2732x2732 opaque RGB splash (Apple rejects alpha in app icons).
# Usage: powershell -ExecutionPolicy Bypass -File scripts/generate-assets.ps1
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$scriptDir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$mobileDir  = Split-Path -Parent $scriptDir
$assetsDir  = Join-Path $mobileDir 'ios\App\App\Assets.xcassets'
$iconOut    = Join-Path $assetsDir 'AppIcon.appiconset\AppIcon-512@2x.png'
$splashDir  = Join-Path $assetsDir 'Splash.imageset'
$splashOuts = @(
    (Join-Path $splashDir 'splash-2732x2732.png'),
    (Join-Path $splashDir 'splash-2732x2732-1.png'),
    (Join-Path $splashDir 'splash-2732x2732-2.png')
)

foreach ($dir in @((Split-Path -Parent $iconOut), $splashDir)) {
    if (-not (Test-Path $dir)) { throw "Missing asset directory: $dir" }
}

function New-GhostPath {
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $p.StartFigure()
    $p.AddBezier(256, 96, 184, 96, 132, 150, 132, 220)
    $p.AddLine(132, 220, 132, 320)
    $p.AddBezier(132, 320, 132, 344, 160, 358, 179, 342)
    $p.AddLine(179, 342, 195, 327)
    $p.AddBezier(195, 327, 204, 319, 216, 319, 225, 327)
    $p.AddLine(225, 327, 236, 337)
    $p.AddBezier(236, 337, 247, 347, 264, 347, 275, 337)
    $p.AddLine(275, 337, 286, 327)
    $p.AddBezier(286, 327, 295, 319, 307, 319, 316, 327)
    $p.AddLine(316, 327, 332, 342)
    $p.AddBezier(332, 342, 351, 358, 379, 344, 379, 320)
    $p.AddLine(379, 320, 379, 220)
    $p.AddBezier(379, 220, 380, 150, 328, 96, 256, 96)
    $p.CloseFigure()
    return $p
}

function New-GhostSmile {
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $p.AddBezier(222, 262, 243, 276, 269, 276, 290, 262)
    return $p
}

function Initialize-Graphics {
    param([System.Drawing.Bitmap]$Bitmap)
    $g = [System.Drawing.Graphics]::FromImage($Bitmap)
    $g.SmoothingMode      = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.PixelOffsetMode    = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.InterpolationMode  = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    return $g
}

function Draw-Ghost {
    param(
        [System.Drawing.Graphics]$Graphics,
        [single]$Scale,
        [single]$CenterX,
        [single]$CenterY,
        [System.Drawing.Color]$GlyphColor,
        [System.Drawing.Color]$InkColor
    )
    $state = $Graphics.Save()
    # SVG glyph box is centred on (256, 221). Prepend order: last call applies first.
    $Graphics.TranslateTransform($CenterX, $CenterY)
    $Graphics.ScaleTransform($Scale, $Scale)
    $Graphics.TranslateTransform(-256, -221)

    $glyphBrush = New-Object System.Drawing.SolidBrush $GlyphColor
    $inkBrush   = New-Object System.Drawing.SolidBrush $InkColor
    $ghost      = New-GhostPath
    $smile      = New-GhostSmile
    $smilePen   = New-Object System.Drawing.Pen $InkColor, ([single]20)
    $smilePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $smilePen.EndCap   = [System.Drawing.Drawing2D.LineCap]::Round
    $smilePen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round

    $Graphics.FillPath($glyphBrush, $ghost)
    $Graphics.FillEllipse($inkBrush, [single](212 - 22), [single](208 - 22), [single]44, [single]44)
    $Graphics.FillEllipse($inkBrush, [single](300 - 22), [single](208 - 22), [single]44, [single]44)
    $Graphics.DrawPath($smilePen, $smile)

    $smilePen.Dispose(); $smile.Dispose(); $ghost.Dispose(); $inkBrush.Dispose(); $glyphBrush.Dispose()
    $Graphics.Restore($state)
}

function New-Icon {
    param([string]$Path, [int]$Size = 1024)
    $bmp = New-Object System.Drawing.Bitmap $Size, $Size, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $g = Initialize-Graphics $bmp
    $rect = New-Object System.Drawing.Rectangle 0, 0, $Size, $Size

    # Full-bleed diagonal night gradient (#1f1a38 -> #0a0911).
    $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        (New-Object System.Drawing.Point 0, 0),
        (New-Object System.Drawing.Point $Size, $Size),
        [System.Drawing.Color]::FromArgb(0x1F, 0x1A, 0x38),
        [System.Drawing.Color]::FromArgb(0x0A, 0x09, 0x11))
    $g.FillRectangle($bg, $rect)
    $bg.Dispose()

    # Soft brand-purple aura behind the mark so the icon reads as lit, not flat.
    $glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $glowPath.AddEllipse(52, 40, 920, 920)
    $glow = New-Object System.Drawing.Drawing2D.PathGradientBrush $glowPath
    $glow.CenterPoint   = New-Object System.Drawing.PointF 512, 490
    $glow.CenterColor   = [System.Drawing.Color]::FromArgb(56, 0xAB, 0x9F, 0xF2)
    $glow.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 0xAB, 0x9F, 0xF2))
    $g.FillPath($glow, $glowPath)
    $glow.Dispose(); $glowPath.Dispose()

    # Glyph: 248 SVG units wide, scaled to ~779 px (76% of the canvas).
    Draw-Ghost -Graphics $g -Scale ([single]3.14) -CenterX 512 -CenterY 512 `
        -GlyphColor ([System.Drawing.Color]::FromArgb(0xAB, 0x9F, 0xF2)) `
        -InkColor ([System.Drawing.Color]::FromArgb(0x12, 0x11, 0x16))

    $g.Dispose()
    $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

function New-Splash {
    param([string]$Path, [int]$Size = 2732)
    $bmp = New-Object System.Drawing.Bitmap $Size, $Size, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $g = Initialize-Graphics $bmp
    $g.Clear([System.Drawing.Color]::FromArgb(0x12, 0x12, 0x12))

    # Ghost mark centred at ~146 pt wide on a 3x phone screen.
    Draw-Ghost -Graphics $g -Scale ([single]1.895) -CenterX 1366 -CenterY 1366 `
        -GlyphColor ([System.Drawing.Color]::FromArgb(0xAB, 0x9F, 0xF2)) `
        -InkColor ([System.Drawing.Color]::FromArgb(0x12, 0x12, 0x12))

    $g.Dispose()
    $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

New-Icon -Path $iconOut
Write-Host "icon   -> $iconOut"
foreach ($out in $splashOuts) {
    New-Splash -Path $out
    Write-Host "splash -> $out"
}
