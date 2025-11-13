# Path Issue Fix for React Native Reanimated

## Problem
CMake/ninja cannot handle paths with spaces and parentheses: `bharathaimain-main (1)`

## Solutions

### Solution 1: Build Only x86_64 Architecture (Quick Fix) ✅
For emulator builds, you only need x86_64 architecture. This avoids the arm64-v8a build that's failing:

```powershell
# Set environment variable to build only x86_64
$env:EXPO_ANDROID_ARCHITECTURES = "x86_64"
npx expo run:android
```

Or use the provided script:
```powershell
.\build-android-shortpath.ps1
```

### Solution 2: Use Windows Short Path (8.3 Format)
The script `build-android-shortpath.ps1` automatically converts the path to Windows short format (8.3) which doesn't have spaces.

### Solution 3: Move Project (Permanent Fix) ⭐ RECOMMENDED
Move your project to a path without spaces:

```powershell
# Create a new directory without spaces
New-Item -ItemType Directory -Path "C:\Projects\BharathaiApp" -Force

# Copy or move your project
Copy-Item -Path "C:\Users\rambh\Downloads\bharathaimain-main (1)\bharathaimain-main\BharathaiApp\*" -Destination "C:\Projects\BharathaiApp" -Recurse -Force

# Then build from the new location
cd C:\Projects\BharathaiApp
npx expo run:android
```

### Solution 4: Create Symbolic Link
Create a symbolic link with a shorter path:

```powershell
# Run PowerShell as Administrator
New-Item -ItemType SymbolicLink -Path "C:\Projects\BharathaiApp" -Target "C:\Users\rambh\Downloads\bharathaimain-main (1)\bharathaimain-main\BharathaiApp"

# Build from the symbolic link
cd C:\Projects\BharathaiApp
npx expo run:android
```

## Quick Test
Try building with only x86_64 first (fastest solution):

```powershell
cd "C:\Users\rambh\Downloads\bharathaimain-main (1)\bharathaimain-main\BharathaiApp"
$env:EXPO_ANDROID_ARCHITECTURES = "x86_64"
npx expo run:android
```

This should work for emulator builds. If you need to build for a physical device (arm64-v8a), use Solution 3 or 4.





