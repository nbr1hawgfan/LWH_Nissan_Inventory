#Requires -Version 5.1
# ============================================================
# LWH COMPANION - NISSAN PART MAP SYNC (standalone)
#
# Copies birdsEye.dbo.tbl_Nissan_ToKeep into Supabase
# public.nissan_part_map. The Nissan inventory app uses it to
# show Chassis for each unit, matched on item number the same
# way the old Nissan sheet query did (dashes, spaces and dots
# ignored; Part_Number before Part_Number_Dash; lowest ID).
#
# Run it by hand after the ToKeep table changes, or schedule
# it daily. It does NOT touch the hourly inventory pipeline.
#
# Uses the same config.json (supabaseUrl / supabaseSecret)
# and the same Windows-auth SQL connection as the inventory
# export. Replaces the whole map in one transaction; if the
# query returns no rows nothing is replaced.
# ============================================================

$ErrorActionPreference = "Stop"

$SqlServer  = "APP02"
$Database   = "birdsEye"
$ConfigPath = "C:\LWHCompanion\config.json"
$LogFile    = "C:\LWHCompanion\NissanPartMap\nissan_part_map.log"

$Query = @"
SET NOCOUNT ON;
SET TRANSACTION ISOLATION LEVEL READ UNCOMMITTED;
SELECT
    CAST(nk.ID AS bigint)                                AS id,
    NULLIF(LTRIM(RTRIM(nk.Chassis_Number)), '')          AS chassis_number,
    NULLIF(LTRIM(RTRIM(nk.Part_Number)), '')             AS part_number,
    NULLIF(LTRIM(RTRIM(nk.Part_Number_Dash)), '')        AS part_number_dash,
    NULLIF(LTRIM(RTRIM(nk.Part_Description)), '')        AS part_description,
    NULLIF(LTRIM(RTRIM(CAST(nk.ToKeep AS varchar(50)))), '') AS to_keep
FROM birdsEye.dbo.tbl_Nissan_ToKeep AS nk
WHERE nk.ID IS NOT NULL;
"@

function Write-Log {
    param([Parameter(Mandatory = $true)][string]$Message)
    $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') | $Message"
    Write-Host $line
    try { Add-Content -LiteralPath $LogFile -Value $line -Encoding UTF8 } catch { }
}

function Get-Text {
    param([object]$Value)
    if ($null -eq $Value -or $Value -is [System.DBNull]) { return $null }
    $t = ([string]$Value).Trim()
    if ($t -eq "") { return $null }
    return $t
}

try {
    Write-Log "Nissan part map sync started."

    if (-not (Test-Path -LiteralPath $ConfigPath)) { throw "Configuration file not found: $ConfigPath" }
    $config = Get-Content -LiteralPath $ConfigPath -Raw | ConvertFrom-Json
    $supabaseUrl    = ([string]$config.supabaseUrl).Trim().TrimEnd('/')
    $supabaseSecret = ([string]$config.supabaseSecret).Trim()
    if ([string]::IsNullOrWhiteSpace($supabaseUrl))    { throw "supabaseUrl is missing from config.json." }
    if ([string]::IsNullOrWhiteSpace($supabaseSecret)) { throw "supabaseSecret is missing from config.json." }

    # ---------- read from birdseye ----------
    $conn = New-Object System.Data.SqlClient.SqlConnection
    $conn.ConnectionString = "Server=$SqlServer;Database=$Database;Integrated Security=True;TrustServerCertificate=True;Application Name=LWH Companion Nissan Part Map;"
    $cmd = $conn.CreateCommand()
    $cmd.CommandText = $Query
    $cmd.CommandTimeout = 300
    $table = New-Object System.Data.DataTable
    $conn.Open()
    try {
        $reader = $cmd.ExecuteReader()
        $table.Load($reader)
        $reader.Close()
    }
    finally { $conn.Close() }

    if ($table.Rows.Count -eq 0) { throw "tbl_Nissan_ToKeep returned zero rows. Supabase map was not replaced." }
    Write-Log "Rows read from tbl_Nissan_ToKeep: $($table.Rows.Count)"

    $rows = New-Object System.Collections.Generic.List[object]
    foreach ($r in $table.Rows) {
        $rows.Add([ordered]@{
            id               = [long]$r["id"]
            chassis_number   = Get-Text $r["chassis_number"]
            part_number      = Get-Text $r["part_number"]
            part_number_dash = Get-Text $r["part_number_dash"]
            part_description = Get-Text $r["part_description"]
            to_keep          = Get-Text $r["to_keep"]
        })
    }

    # ---------- replace in Supabase (one transaction) ----------
    # Supabase refuses secret keys from browser-like clients; PowerShell's default User-Agent says "Mozilla",
    # so send our own (same as SyncSupabase.ps1). Without this the call fails with 401 Unauthorized.
    $userAgent = "LWHCompanionNissanPartMap/1.0"
    $headers = @{ "apikey" = $supabaseSecret }
    if ($supabaseSecret -like "eyJ*") { $headers["Authorization"] = "Bearer $supabaseSecret" }

    $body = @{ p_rows = $rows } | ConvertTo-Json -Depth 5 -Compress
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($body)

    $result = Invoke-RestMethod `
        -Method Post `
        -Uri "$supabaseUrl/rest/v1/rpc/nissan_part_map_replace" `
        -Headers $headers `
        -UserAgent $userAgent `
        -ContentType "application/json; charset=utf-8" `
        -Body $bytes

    Write-Log "Supabase nissan_part_map replaced. Rows: $result"
    exit 0
}
catch {
    Write-Log "ERROR: $($_.Exception.Message)"
    exit 1
}
