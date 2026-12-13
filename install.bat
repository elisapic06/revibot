@echo off
chcp 65001 >nul
echo ======================================
echo  Installation de ReviBot (une seule fois)
echo ======================================
echo.
echo Verification de Node.js...
where node >nul 2>nul
if errorlevel 1 (
  echo ERREUR : Node.js n'est pas installe.
  echo Telechargez la version LTS sur https://nodejs.org puis relancez ce fichier.
  pause
  exit /b 1
)
node -v
npm -v
echo.
echo Installation des dependances (peut prendre quelques minutes)...
call npm --prefix server install
if errorlevel 1 ( echo ERREUR installation serveur & pause & exit /b 1 )
call npm --prefix client install
if errorlevel 1 ( echo ERREUR installation client & pause & exit /b 1 )
echo.
echo ======================================
echo  Installation terminee !
echo  Pensez a remplir server\.env avec votre cle Mistral.
echo  Puis double-cliquez sur start.bat
 echo ======================================
pause
