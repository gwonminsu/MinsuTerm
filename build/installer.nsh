; MinsuTerm installer customisation (electron-builder NSIS, assisted installer)
;
; From 1.34.3 MinsuTerm installs for the current user only, in %LOCALAPPDATA%\Programs\MinsuTerm: the update button
; can then install a new version without asking for administrator rights. Until 1.34.2 it was installed for all
; users, in Program Files (every update asked, and 1.34.1 / 1.34.2 could not start the installer at all).
;
; - customInit: always this user, also when an install for all users is found (electron-builder would follow that
;   one and ask for administrator rights again) and in a silent update (the page below is not shown then)
; - customInstallMode: the "for whom" page is skipped (this user)
; - customInstall: an earlier install for all users is removed once, after the new files are in and before the app
;   starts (its uninstaller closes every MinsuTerm.exe it finds). Removing it asks the Windows prompt once; its
;   settings and sessions stay (they live in %APPDATA%, which the uninstaller leaves). Answered no, the old copy
;   stays and the new one works all the same.

!macro customInit
  StrCpy $hasPerMachineInstallation "0"
  StrCpy $hasPerUserInstallation "1"
  !insertmacro setInstallModePerUser
!macroend

!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend

!macro customInstall
  ${if} $installMode == "CurrentUser"
    Var /GLOBAL mtOldDir
    Var /GLOBAL mtWait
    Var /GLOBAL mtLeft
    ClearErrors
    ReadRegStr $mtOldDir HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation
    ${if} $mtOldDir != ""
    ${andIf} $mtOldDir != $INSTDIR
    ${andIf} ${FileExists} "$mtOldDir\${UNINSTALL_FILENAME}"
      DetailPrint "Removing the earlier install for all users: $mtOldDir"
      ClearErrors
      ExecShellWait "runas" "$mtOldDir\${UNINSTALL_FILENAME}" "/allusers /S" SW_HIDE
      ${ifNot} ${Errors}
        ; the uninstaller goes on from a copy of itself: wait until it has taken the install's record out (a minute)
        StrCpy $mtWait 0
        ${Do}
          Sleep 500
          IntOp $mtWait $mtWait + 1
          ClearErrors
          ReadRegStr $mtLeft HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation
          ${If} $mtLeft == ""
            ${ExitDo}
          ${EndIf}
        ${LoopUntil} $mtWait >= 120
      ${endIf}
    ${endIf}
  ${endIf}
!macroend
