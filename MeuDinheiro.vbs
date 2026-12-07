Option Explicit

Dim shell, arquivos, pastaRaiz, pastaBackend, pastaFrontend, perfilApp
Dim cmdBackend, cmdFrontend, comandoApp, tentativas, prontoBackend, prontoFrontend
Dim codigoSaida

Set shell = CreateObject("WScript.Shell")
Set arquivos = CreateObject("Scripting.FileSystemObject")
pastaRaiz = arquivos.GetParentFolderName(WScript.ScriptFullName)
pastaBackend = pastaRaiz & "\backend"
pastaFrontend = pastaRaiz & "\frontend"
perfilApp = pastaRaiz & "\.perfil_app_janela"

If Not arquivos.FolderExists(pastaBackend) Or Not arquivos.FolderExists(pastaFrontend) Then
    MsgBox "As pastas backend e frontend precisam ficar ao lado deste arquivo.", vbCritical, "Meu Dinheiro"
    WScript.Quit 1
End If

' Execute os servidores em segundo plano. Erros de inicializacao sao
' redirecionados para arquivos locais ignorados pelo Git.
cmdBackend = "cmd /c cd /d """ & pastaBackend & """ && npm start > """ & pastaRaiz & "\backend-inicializacao.log"" 2>&1"
cmdFrontend = "cmd /c cd /d """ & pastaFrontend & """ && npm run dev > """ & pastaRaiz & "\frontend-inicializacao.log"" 2>&1"
shell.Run cmdBackend, 0, False
shell.Run cmdFrontend, 0, False

' Aguarda no maximo 30 segundos a API e o site ficarem acessiveis.
prontoBackend = False
prontoFrontend = False
For tentativas = 1 To 30
    If Not prontoBackend Then
        codigoSaida = shell.Run("powershell -NoProfile -Command ""try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:3000/api/saude; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }""", 0, True)
        prontoBackend = (codigoSaida = 0)
    End If
    If Not prontoFrontend Then
        codigoSaida = shell.Run("powershell -NoProfile -Command ""try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:8080; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }""", 0, True)
        prontoFrontend = (codigoSaida = 0)
    End If
    If prontoBackend And prontoFrontend Then Exit For
    WScript.Sleep 1000
Next

If Not prontoBackend Or Not prontoFrontend Then
    MsgBox "Falha ao iniciar Meu Dinheiro." & vbCrLf & _
           "Veja backend-inicializacao.log e frontend-inicializacao.log na pasta do projeto.", vbCritical, "Meu Dinheiro"
    WScript.Quit 1
End If

' Use um perfil separado para que o Edge abra como aplicativo.
comandoApp = "msedge --start-fullscreen --app=http://meusistema.local:8080 --user-data-dir=""" & perfilApp & """"
shell.Run comandoApp, 1, True

' Nao executar taskkill /IM node.exe: isso encerraria outros projetos.
' Para desligar, feche os terminais correspondentes ou encerre os PIDs
' do Meu Dinheiro manualmente. Nenhum outro processo Node sera afetado.
