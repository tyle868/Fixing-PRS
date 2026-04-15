@echo off
setlocal EnableExtensions
title PRS System - Automatic Setup
color 0B

echo.
echo =========================================================
echo             PRS App - New PC Setup Wizard
echo =========================================================
echo.
echo Make sure you have already installed Node.js and MySQL on this PC!
echo If you haven't installed them yet, close this window and do so first.
echo.

:: Check if Node is installed before continuing
where node >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed or not recognized.
    echo Please install the LTS version of Node.js from https://nodejs.org
    echo.
    pause
    exit /b
)

:: Create a temporary Javascript file to handle password encoding safely
> ".setup-temp.cjs" echo const fs = require('fs');
>> ".setup-temp.cjs" echo const readline = require('readline').createInterface({ input: process.stdin, output: process.stdout });
>> ".setup-temp.cjs" echo console.log('Please grant the app access by entering your MySQL credentials:');
>> ".setup-temp.cjs" echo readline.question('MySQL Username [press Enter for root]: ', u =^> {
>> ".setup-temp.cjs" echo   const user = u.trim() ^|^| 'root';
>> ".setup-temp.cjs" echo   readline.question('MySQL Password: ', p =^> {
>> ".setup-temp.cjs" echo     const pass = encodeURIComponent(p.trim());
>> ".setup-temp.cjs" echo     const content = 'DATABASE_URL="mysql://' + user + ':' + pass + '@127.0.0.1:3306/prs_db"\nPRISMA_DB_PUSH_ON_START=true\n';
>> ".setup-temp.cjs" echo     fs.writeFileSync('.env', content, 'utf8');
>> ".setup-temp.cjs" echo     console.log('\n=========================================================');
>> ".setup-temp.cjs" echo     console.log(' SUCCESS! The .env configuration file was safely generated.');
>> ".setup-temp.cjs" echo     console.log(' The app will automatically create your database tables on boot.');
>> ".setup-temp.cjs" echo     console.log('=========================================================');
>> ".setup-temp.cjs" echo     console.log('\nYou can now literally just double-click "Start-PRS-System.bat"!!');
>> ".setup-temp.cjs" echo     readline.close();
>> ".setup-temp.cjs" echo   });
>> ".setup-temp.cjs" echo });

:: Run the script to generate .env file
node .setup-temp.cjs

:: Clean up
del .setup-temp.cjs
echo.
pause
