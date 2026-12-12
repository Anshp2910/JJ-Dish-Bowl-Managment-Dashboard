# Scheduled Vercel Deployment Script
# Run this when Vercel's free tier limit resets (typically midnight UTC / ~5:30 AM IST)
# Save as deploy-scheduled.ps1 and run via Windows Task Scheduler

$ErrorActionPreference = "Stop"

Write-Host "[$(Get-Date)] Starting scheduled Vercel deployment..." -ForegroundColor Green

try {
    # Navigate to project directory
    Set-Location "C:\Jay Jalaram Dashboard"
    
    # Run deployment
    $result = vercel deploy --prod -y 2>&1
    
    Write-Host "[$(Get-Date)] Deployment completed successfully!" -ForegroundColor Green
    Write-Host $result
    
    # Log success
    $logEntry = "[$(Get-Date)] DEPLOY SUCCESS`n$result"
    Add-Content -Path "C:\Jay Jalaram Dashboard\deploy.log" -Value $logEntry
    
    exit 0
}
catch {
    $errorMsg = "[$(Get-Date)] DEPLOY FAILED: $($_.Exception.Message)"
    Write-Host $errorMsg -ForegroundColor Red
    
    # Log failure
    Add-Content -Path "C:\Jay Jalaram Dashboard\deploy.log" -Value $errorMsg
    
    exit 1
}