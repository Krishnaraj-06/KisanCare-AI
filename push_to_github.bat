@echo off
echo Pushing KisanCare AI to GitHub...
echo.

cd /d "%~dp0"

echo Step 1: Removing old git history...
if exist .git rmdir /s /q .git

echo Step 2: Initializing new repository...
git init

echo Step 3: Adding all files...
git add .

echo Step 4: Creating initial commit...
git commit -m "KisanCare AI - Complete Project with Weather and Crop Health Features"

echo Step 5: Setting main branch...
git branch -M main

echo Step 6: Adding remote repository...
git remote add origin https://github.com/Krishnaraj-06/KisanCare-AI.git

echo Step 7: Pushing to GitHub...
git push -u origin main --force

echo.
echo Done! Your project has been pushed to GitHub.
pause
