; NSIS-Hooks des Tauri-Installers (Windows).
;
; Die Startmenü-Verknüpfung legt der Tauri-Installer immer an. Die
; Desktop-Verknüpfung hängt dagegen am Häkchen der Abschlussseite; hier legen
; wir sie deterministisch an, damit nach der Installation garantiert ein
; startbarer Eintrag existiert. Mit dem Flag /NS („keine Verknüpfungen")
; bleibt sie aus – wie beim Startmenü-Eintrag.
!macro NSIS_HOOK_POSTINSTALL
  ${If} $NoShortcutMode = 0
    CreateShortcut "$DESKTOP\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
  ${EndIf}
!macroend
