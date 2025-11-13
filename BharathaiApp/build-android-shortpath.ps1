# PowerShell script to build Android app using Windows short paths
# This fixes the CMake/ninja path issue with spaces

$ErrorActionPreference = "Stop"

# Get the current directory
$currentDir = Get-Location

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Android Build Script (Short Path Fix)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Function to get short path (8.3 format)
function Get-ShortPath {
    param([string]$Path)
    try {
        $fso = New-Object -ComObject Scripting.FileSystemObject
        $folder = $fso.GetFolder($Path)
        return $folder.ShortPath
    } catch {
        return $Path
    }
}

Write-Host "Current directory: $currentDir" -ForegroundColor Yellow

# Get short path
try {
    $shortPath = Get-ShortPath -Path $currentDir.Path
    Write-Host "Short path: $shortPath" -ForegroundColor Green
    
    if ($shortPath -ne $currentDir.Path) {
        Write-Host "Changing to short path directory..." -ForegroundColor Yellow
        Set-Location $shortPath
    } else {
        Write-Host "Short path same as current path, continuing..." -ForegroundColor Yellow
    }
    
    Write-Host ""
    Write-Host "Building Android app..." -ForegroundColor Cyan
    Write-Host "Command: npx expo run:android -- --no-build-cache" -ForegroundColor Gray
    Write-Host ""
    
    # Run the build command with only x86_64 architecture to avoid path issues
    # You can change this to arm64-v8a if building for a physical device
    $env:EXPO_ANDROID_ARCHITECTURES = "x86_64"
    npx expo run:android -- --no-build-cache
    
} catch {
    Write-Host ""
    Write-Host "Error occurred: $_" -ForegroundColor Red
    Write-Host ""
    Write-Host "Trying alternative: Build only x86_64 architecture..." -ForegroundColor Yellow
    $env:EXPO_ANDROID_ARCHITECTURES = "x86_64"
    npx expo run:android -- --no-build-cache
} finally {
    # Return to original directory
    Set-Location $currentDir
    Write-Host ""
    Write-Host "Build process completed." -ForegroundColor Cyan
}


