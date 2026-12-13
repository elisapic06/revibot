@echo off
chcp 65001 >nul
echo ======================================
echo  Lancement de ReviBot...
echo ======================================
echo.
if not exist server\.env (
  echo AVERTISSEMENT : server\.env absent - copiez server\.env.example en .env
  echo et renseignez MISTRAL_API_KEY pour utiliser l'IA.
  echo.
)
npm run dev
pause
