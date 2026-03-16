$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing

function ColorFromHex {
  param([Parameter(Mandatory = $true)][string]$Hex, [int]$Alpha = 255)
  $h = $Hex.Trim().TrimStart("#")
  if ($h.Length -ne 6) { throw "Invalid hex color: $Hex" }
  $r = [Convert]::ToInt32($h.Substring(0, 2), 16)
  $g = [Convert]::ToInt32($h.Substring(2, 2), 16)
  $b = [Convert]::ToInt32($h.Substring(4, 2), 16)
  return [System.Drawing.Color]::FromArgb($Alpha, $r, $g, $b)
}

function New-Canvas {
  param([int]$Width, [int]$Height)
  $bmp = New-Object System.Drawing.Bitmap $Width, $Height
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
  return [pscustomobject]@{ Bitmap = $bmp; Graphics = $g; Width = $Width; Height = $Height }
}

function Save-Canvas {
  param($Canvas, [string]$Path)
  $dir = Split-Path -Parent $Path
  New-Item -ItemType Directory -Force $dir | Out-Null
  $Canvas.Bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  $Canvas.Graphics.Dispose()
  $Canvas.Bitmap.Dispose()
}

function Draw-Header {
  param($g, [int]$W, [string]$Title, [string]$Subtitle)

  $bg1 = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.Rectangle 0, 0, $W, 96),
    (ColorFromHex "#0D1022"),
    (ColorFromHex "#10142A"),
    0.0
  )
  $g.FillRectangle($bg1, 0, 0, $W, 96)
  $bg1.Dispose()

  $titleFont = New-Object System.Drawing.Font "Segoe UI", 24, ([System.Drawing.FontStyle]::Bold)
  $subFont = New-Object System.Drawing.Font "Segoe UI", 11, ([System.Drawing.FontStyle]::Regular)
  $white = New-Object System.Drawing.SolidBrush (ColorFromHex "#F5F6FA")
  $muted = New-Object System.Drawing.SolidBrush (ColorFromHex "#C9CEE5")

  # Accent dot
  $accent = New-Object System.Drawing.SolidBrush (ColorFromHex "#3FE6B1")
  $g.FillEllipse($accent, 24, 30, 10, 10)
  $accent.Dispose()

  $g.DrawString($Title, $titleFont, $white, 42, 18)
  $g.DrawString($Subtitle, $subFont, $muted, 42, 54)

  $titleFont.Dispose()
  $subFont.Dispose()
  $white.Dispose()
  $muted.Dispose()
}

function Draw-Card {
  param($g, [int]$X, [int]$Y, [int]$W, [int]$H, [string]$Title)

  $cardBg = New-Object System.Drawing.SolidBrush (ColorFromHex "#FFFFFF" 12)
  $border = New-Object System.Drawing.Pen (ColorFromHex "#FFFFFF" 28), 1
  $g.FillRectangle($cardBg, $X, $Y, $W, $H)
  $g.DrawRectangle($border, $X, $Y, $W, $H)

  $font = New-Object System.Drawing.Font "Segoe UI", 11, ([System.Drawing.FontStyle]::Bold)
  $text = New-Object System.Drawing.SolidBrush (ColorFromHex "#E9EBF5")
  $g.DrawString($Title, $font, $text, $X + 16, $Y + 12)

  $cardBg.Dispose()
  $border.Dispose()
  $font.Dispose()
  $text.Dispose()
}

function Draw-Chart {
  param($g, [int]$X, [int]$Y, [int]$W, [int]$H, [string]$Label)

  $axis = New-Object System.Drawing.Pen (ColorFromHex "#FFFFFF" 22), 1
  $grid = New-Object System.Drawing.Pen (ColorFromHex "#FFFFFF" 10), 1

  # Grid
  for ($i = 1; $i -lt 5; $i++) {
    $yy = $Y + [int](($H - 28) * ($i / 5.0)) + 20
    $g.DrawLine($grid, $X + 16, $yy, $X + $W - 16, $yy)
  }

  # Axes
  $g.DrawLine($axis, $X + 16, $Y + $H - 24, $X + $W - 16, $Y + $H - 24)
  $g.DrawLine($axis, $X + 16, $Y + 24, $X + 16, $Y + $H - 24)

  # Line
  $accent = New-Object System.Drawing.Pen (ColorFromHex "#3FE6B1"), 2
  $fill = New-Object System.Drawing.SolidBrush (ColorFromHex "#3FE6B1" 40)

  $points = New-Object System.Collections.Generic.List[System.Drawing.PointF]
  $n = 18
  for ($i = 0; $i -lt $n; $i++) {
    $px = [single]($X + 20 + ($i * ($W - 56) / ($n - 1)))
    $t = $i / [double]($n - 1)
    $val = [Math]::Sin($t * 6.2) * 0.35 + 0.55 + (Get-Random -Minimum -0.06 -Maximum 0.06)
    $py = [single]($Y + 28 + (1.0 - $val) * ($H - 68))
    $points.Add([System.Drawing.PointF]::new($px, $py)) | Out-Null
  }

  # Fill polygon
  $poly = New-Object System.Collections.Generic.List[System.Drawing.PointF]
  $poly.Add([System.Drawing.PointF]::new($points[0].X, $Y + $H - 24)) | Out-Null
  foreach ($p in $points) { $poly.Add($p) | Out-Null }
  $poly.Add([System.Drawing.PointF]::new($points[$points.Count - 1].X, $Y + $H - 24)) | Out-Null
  $g.FillPolygon($fill, $poly.ToArray())

  $g.DrawLines($accent, $points.ToArray())

  $labelFont = New-Object System.Drawing.Font "Segoe UI", 9, ([System.Drawing.FontStyle]::Regular)
  $muted = New-Object System.Drawing.SolidBrush (ColorFromHex "#AAB2D5")
  $g.DrawString($Label, $labelFont, $muted, $X + 16, $Y + $H - 20)

  $axis.Dispose()
  $grid.Dispose()
  $accent.Dispose()
  $fill.Dispose()
  $labelFont.Dispose()
  $muted.Dispose()
}

function Draw-ListItem {
  param($g, [int]$X, [int]$Y, [int]$W, [string]$Left, [string]$Right, [string]$Tone)

  $bg = New-Object System.Drawing.SolidBrush (ColorFromHex "#10142A" 110)
  $border = New-Object System.Drawing.Pen (ColorFromHex "#FFFFFF" 24), 1
  $g.FillRectangle($bg, $X, $Y, $W, 44)
  $g.DrawRectangle($border, $X, $Y, $W, 44)

  $dotColor = switch ($Tone) {
    "ok" { ColorFromHex "#3FE6B1" }
    "warn" { ColorFromHex "#FBBF24" }
    "bad" { ColorFromHex "#EF4444" }
    default { ColorFromHex "#C9CEE5" }
  }
  $dot = New-Object System.Drawing.SolidBrush $dotColor
  $g.FillEllipse($dot, $X + 14, $Y + 17, 10, 10)
  $dot.Dispose()

  $font = New-Object System.Drawing.Font "Segoe UI", 10, ([System.Drawing.FontStyle]::Regular)
  $bold = New-Object System.Drawing.Font "Segoe UI", 10, ([System.Drawing.FontStyle]::Bold)
  $leftBrush = New-Object System.Drawing.SolidBrush (ColorFromHex "#E9EBF5")
  $rightBrush = New-Object System.Drawing.SolidBrush (ColorFromHex "#C9CEE5")

  $g.DrawString($Left, $bold, $leftBrush, $X + 32, $Y + 12)
  $size = $g.MeasureString($Right, $font)
  $g.DrawString($Right, $font, $rightBrush, $X + $W - [int]$size.Width - 14, $Y + 12)

  $bg.Dispose()
  $border.Dispose()
  $font.Dispose()
  $bold.Dispose()
  $leftBrush.Dispose()
  $rightBrush.Dispose()
}

function Draw-SeverityPill {
  param($g, [int]$X, [int]$Y, [string]$Severity)
  $s = $Severity.ToUpperInvariant()
  $color = switch ($s) {
    "CRITICAL" { ColorFromHex "#EF4444" }
    "WARNING" { ColorFromHex "#FBBF24" }
    default { ColorFromHex "#38BDF8" }
  }
  $bg = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(46, $color.R, $color.G, $color.B))
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(110, $color.R, $color.G, $color.B)), 1
  $font = New-Object System.Drawing.Font "Segoe UI", 8, ([System.Drawing.FontStyle]::Bold)
  $text = New-Object System.Drawing.SolidBrush (ColorFromHex "#F5F6FA")

  $w = 86
  $h = 22
  $rect = New-Object System.Drawing.Rectangle $X, $Y, $w, $h
  $g.FillRectangle($bg, $rect)
  $g.DrawRectangle($pen, $rect)
  $g.DrawString($s, $font, $text, $X + 10, $Y + 4)

  $bg.Dispose()
  $pen.Dispose()
  $font.Dispose()
  $text.Dispose()
}

function Draw-AlertCard {
  param($g, [int]$X, [int]$Y, [int]$W, [string]$Title, [string]$Body, [string]$Severity)
  $bg = New-Object System.Drawing.SolidBrush (ColorFromHex "#10142A" 110)
  $border = New-Object System.Drawing.Pen (ColorFromHex "#FFFFFF" 24), 1
  $g.FillRectangle($bg, $X, $Y, $W, 92)
  $g.DrawRectangle($border, $X, $Y, $W, 92)

  Draw-SeverityPill $g ($X + $W - 98) ($Y + 12) $Severity

  $titleFont = New-Object System.Drawing.Font "Segoe UI", 10, ([System.Drawing.FontStyle]::Bold)
  $bodyFont = New-Object System.Drawing.Font "Segoe UI", 9, ([System.Drawing.FontStyle]::Regular)
  $titleBrush = New-Object System.Drawing.SolidBrush (ColorFromHex "#F5F6FA")
  $bodyBrush = New-Object System.Drawing.SolidBrush (ColorFromHex "#C9CEE5")

  $g.DrawString($Title, $titleFont, $titleBrush, $X + 16, $Y + 12)
  $g.DrawString($Body, $bodyFont, $bodyBrush, $X + 16, $Y + 38)

  $bg.Dispose()
  $border.Dispose()
  $titleFont.Dispose()
  $bodyFont.Dispose()
  $titleBrush.Dispose()
  $bodyBrush.Dispose()
}

function Make-Placeholder {
  param([string]$Kind, [string]$OutPath)

  $canvas = New-Canvas 1280 720
  $g = $canvas.Graphics
  $g.Clear((ColorFromHex "#0D1022"))

  Draw-Header $g $canvas.Width "DevGuard AI" "Placeholder screenshot ($Kind)"

  switch ($Kind) {
    "dashboard" {
      Draw-Card $g 24 116 820 360 "Error trend"
      Draw-Chart $g 24 156 820 320 "last 24h"

      Draw-Card $g 872 116 384 220 "System health"
      Draw-ListItem $g 892 156 344 "API" "healthy" "ok"
      Draw-ListItem $g 892 206 344 "Database" "connected" "ok"
      Draw-ListItem $g 892 256 344 "CPU (approx)" "12.4%" "warn"

      Draw-Card $g 872 356 384 220 "Alerts queue"
      Draw-AlertCard $g 892 396 344 "Payments: high error rate" "502 spikes from api-3 (p95 latency up)" "CRITICAL"
      Draw-AlertCard $g 892 498 344 "Auth: token validation" "JWT decode failures after deploy" "WARNING"
    }
    "system-health" {
      Draw-Card $g 24 116 1232 560 "System health"
      Draw-ListItem $g 56 176 1168 "API" "/api/v1/healthz OK" "ok"
      Draw-ListItem $g 56 236 1168 "Database" "PostgreSQL connected" "ok"
      Draw-ListItem $g 56 296 1168 "Metrics" "/metrics exposed" "ok"
      Draw-ListItem $g 56 356 1168 "CPU (approx)" "18.6%" "warn"
      Draw-ListItem $g 56 416 1168 "RAM (RSS)" "132.4 MB" "ok"
      Draw-ListItem $g 56 476 1168 "Auth" "JWT required for logs/incidents" "ok"
    }
    "error-trends" {
      Draw-Card $g 24 116 1232 560 "Error trend (ERROR/CRITICAL)"
      Draw-Chart $g 24 156 1232 520 "errors per hour"
    }
    "alerts" {
      Draw-Card $g 24 116 1232 560 "Alerts queue"
      Draw-AlertCard $g 56 176 1168 "Payments: high error rate" "502 spikes from api-3 (p95 latency up)" "CRITICAL"
      Draw-AlertCard $g 56 286 1168 "DB: connection pool saturation" "timeouts for write workload on log_entries" "CRITICAL"
      Draw-AlertCard $g 56 396 1168 "Auth: token validation" "JWT decode failures after deploy" "WARNING"
      Draw-AlertCard $g 56 506 1168 "Cache: eviction storm" "hit rate dropped below 70%" "WARNING"
    }
    "logs" {
      Draw-Card $g 24 116 1232 560 "Recent logs"
      $pen = New-Object System.Drawing.Pen (ColorFromHex "#FFFFFF" 18), 1
      $font = New-Object System.Drawing.Font "Consolas", 10, ([System.Drawing.FontStyle]::Regular)
      $text = New-Object System.Drawing.SolidBrush (ColorFromHex "#E9EBF5")
      for ($i = 0; $i -lt 10; $i++) {
        $y = 170 + ($i * 44)
        $g.DrawLine($pen, 56, $y + 34, 1210, $y + 34)
        $lvl = @("INFO", "INFO", "WARN", "ERROR", "INFO", "DEBUG", "WARN", "ERROR", "INFO", "INFO")[$i]
        $svc = @("api", "worker", "api", "api", "scheduler", "api", "worker", "api", "api", "api")[$i]
        $msg = @(
          "healthcheck OK",
          "processed batch=42 duration=214ms",
          "retrying upstream request id=7d2c",
          "DB connection failed: timeout",
          "cron started job=cleanup",
          "cache miss key=session:abc",
          "queue depth above threshold",
          "HTTP 502 from upstream",
          "login succeeded user=admin@example.com",
          "metrics scraped"
        )[$i]
        $g.DrawString("2026-03-16 13:29:$('{0:D2}' -f $i)  $svc  $lvl  $msg", $font, $text, 56, $y)
      }
      $pen.Dispose(); $font.Dispose(); $text.Dispose()
    }
    "grafana" {
      Draw-Card $g 24 116 1232 560 "Grafana (placeholder)"
      Draw-Card $g 56 176 568 240 "HTTP request rate"
      Draw-Chart $g 56 216 568 200 "rps"
      Draw-Card $g 688 176 568 240 "Latency (p95)"
      Draw-Chart $g 688 216 568 200 "ms"
      Draw-Card $g 56 448 1200 200 "Panel grid"
    }
    default { throw "Unknown kind: $Kind" }
  }

  Save-Canvas $canvas $OutPath
}

function Make-ArchitectureDiagram {
  param([string]$OutPath)

  $canvas = New-Canvas 1400 560
  $g = $canvas.Graphics
  $g.Clear((ColorFromHex "#0D1022"))

  Draw-Header $g $canvas.Width "DevGuard AI" "Architecture diagram (static export)"

  $boxBg = New-Object System.Drawing.SolidBrush (ColorFromHex "#FFFFFF" 12)
  $boxBorder = New-Object System.Drawing.Pen (ColorFromHex "#FFFFFF" 28), 1
  $txt = New-Object System.Drawing.SolidBrush (ColorFromHex "#F5F6FA")
  $muted = New-Object System.Drawing.SolidBrush (ColorFromHex "#C9CEE5")
  $fontH = New-Object System.Drawing.Font "Segoe UI", 12, ([System.Drawing.FontStyle]::Bold)
  $font = New-Object System.Drawing.Font "Segoe UI", 10, ([System.Drawing.FontStyle]::Regular)
  $accentPen = New-Object System.Drawing.Pen (ColorFromHex "#3FE6B1"), 2

  function Box([int]$x, [int]$y, [int]$w, [int]$h, [string]$h1, [string]$h2) {
    $g.FillRectangle($boxBg, $x, $y, $w, $h)
    $g.DrawRectangle($boxBorder, $x, $y, $w, $h)
    $g.DrawString($h1, $fontH, $txt, $x + 14, $y + 12)
    if ($h2) { $g.DrawString($h2, $font, $muted, $x + 14, $y + 36) }
  }

  # Nodes
  Box 60 150 270 90 "Next.js Dashboard" "Browser UI (JWT)"
  Box 400 150 270 90 "FastAPI API" "REST + Swagger"
  Box 740 150 270 90 "PostgreSQL" "logs + incidents"
  Box 400 290 270 90 "Incident detector" "Background analysis"
  Box 60 290 270 90 "Alerting" "Slack + SMTP"
  Box 740 290 270 90 "OpenAI API" "Optional classification"
  Box 1080 150 270 90 "Prometheus" "Scrape /metrics"
  Box 1080 290 270 90 "Grafana" "Dashboards"

  # Arrows
  function Arrow([int]$x1,[int]$y1,[int]$x2,[int]$y2,[string]$label) {
    $g.DrawLine($accentPen, $x1, $y1, $x2, $y2)
    $angle = [Math]::Atan2(($y2 - $y1), ($x2 - $x1))
    $len = 10
    $a1 = $angle + 2.8
    $a2 = $angle - 2.8
    $p1 = [System.Drawing.PointF]::new($x2, $y2)
    $p2 = [System.Drawing.PointF]::new([single]($x2 + $len * [Math]::Cos($a1)), [single]($y2 + $len * [Math]::Sin($a1)))
    $p3 = [System.Drawing.PointF]::new([single]($x2 + $len * [Math]::Cos($a2)), [single]($y2 + $len * [Math]::Sin($a2)))
    $g.FillPolygon((New-Object System.Drawing.SolidBrush (ColorFromHex "#3FE6B1")), @($p1, $p2, $p3))
    if ($label) { $g.DrawString($label, $font, $muted, ($x1 + $x2) / 2 - 30, ($y1 + $y2) / 2 - 18) }
  }

  Arrow 330 195 400 195 "JWT"
  Arrow 670 195 740 195 "SQL"
  Arrow 535 240 535 290 "task"
  Arrow 400 335 330 335 "notify"
  Arrow 670 335 740 335 "AI"
  Arrow 1010 195 1080 195 "/metrics"
  Arrow 1215 240 1215 290 "viz"

  $boxBg.Dispose()
  $boxBorder.Dispose()
  $txt.Dispose()
  $muted.Dispose()
  $fontH.Dispose()
  $font.Dispose()
  $accentPen.Dispose()

  Save-Canvas $canvas $OutPath
}

$root = Split-Path -Parent $PSScriptRoot

Make-Placeholder -Kind "dashboard" -OutPath (Join-Path $root "docs/screenshots/dashboard.png")
Make-Placeholder -Kind "system-health" -OutPath (Join-Path $root "docs/screenshots/system-health.png")
Make-Placeholder -Kind "error-trends" -OutPath (Join-Path $root "docs/screenshots/error-trends.png")
Make-Placeholder -Kind "alerts" -OutPath (Join-Path $root "docs/screenshots/alerts.png")
Make-Placeholder -Kind "logs" -OutPath (Join-Path $root "docs/screenshots/logs.png")
Make-Placeholder -Kind "grafana" -OutPath (Join-Path $root "docs/screenshots/grafana.png")

Make-ArchitectureDiagram -OutPath (Join-Path $root "docs/diagrams/architecture.png")

Write-Host "Generated placeholder screenshots and diagrams under docs/." -ForegroundColor Green

