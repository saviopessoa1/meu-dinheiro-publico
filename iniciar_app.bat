@echo off
title Meu Dinheiro - Servidor Local

:: 1. Inicia o Backend (Node.js na porta 3000) minimizado
start "Meu Dinheiro - API" /min cmd /c "cd /d "%~dp0backend" && npm start"

:: 2. Inicia o Frontend (Vite na porta 8080) minimizado
start "Meu Dinheiro - Web" /min cmd /c "cd /d "%~dp0frontend" && npm run dev"

:: 3. Aguarda 3 segundos para os servidores subirem
timeout /t 3 /nobreak >nul

:: 4. Abre o navegador no Modo Aplicativo (janela exclusiva, sem barra de endereco)
start msedge --app=http://meusistema.local:8080