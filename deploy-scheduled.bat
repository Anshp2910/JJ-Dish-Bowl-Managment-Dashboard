@echo off
REM Scheduled Vercel Deployment Batch Script
REM Run this when Vercel's free tier limit resets (typically midnight UTC / ~5:30 AM IST)
REM Run via Windows Task Scheduler or manually

cd /d "C:\Jay Jalaram Dashboard"

echo [%date% %time%] Starting scheduled Vercel deployment...

vercel deploy --prod -y

if %errorlevel% equ 0 (
    echo [%date% %time%] Deployment completed successfully!
) else (
    echo [%date% %time%] Deployment FAILED with error code %errorlevel%
    exit /b 1
)