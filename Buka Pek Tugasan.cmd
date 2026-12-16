@echo off
setlocal
title Pek Tugasan SK Sri Aman 2027
cd /d "%~dp0"
echo Buka pek di http://127.0.0.1:2027/pek/
echo Biarkan tetingkap ini terbuka semasa menggunakan aplikasi.
echo Tekan Ctrl+C untuk berhenti.
python "pek\pelayan.py" --buka
if errorlevel 1 pause
