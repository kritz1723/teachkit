; ChalkLab for Windows: puts ChalkLab in the Start menu and on the desktop, in its own window.
; It opens the website in the Chrome or Edge already on the PC, so boards saved there are the same
; ones, updates arrive by themselves, and it works offline after the first time it is opened.
; For this user only: no administrator needed. Silent: /S, and /BROWSER=chrome or /BROWSER=edge.
Unicode true
!include MUI2.nsh
!include nsDialogs.nsh
!include LogicLib.nsh
!include FileFunc.nsh

!define URL "https://kritz1723.github.io/teachkit/"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\ChalkLab"
!define PATHS "Software\Microsoft\Windows\CurrentVersion\App Paths"
!ifndef VERSION
  !define VERSION "1.0.0"
!endif

Name "ChalkLab"
!ifndef OUT
  !define OUT "ChalkLab-Setup.exe"
!endif
OutFile "${OUT}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\ChalkLab"
SetCompressor /SOLID lzma
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "ChalkLab"
VIAddVersionKey "FileDescription" "ChalkLab Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "MIT licence"

Var Chrome
Var Edge
Var Browser
Var Radio

!define MUI_ICON "chalklab.ico"
!define MUI_UNICON "chalklab.ico"
!define MUI_WELCOMEPAGE_TITLE "Install ChalkLab"
!define MUI_WELCOMEPAGE_TEXT "This adds ChalkLab to your Start menu and desktop, in its own window.$\r$\n$\r$\nOpen it once while you are online. After that it also works without internet.$\r$\n$\r$\nBoards you already saved on this PC are still there."
!insertmacro MUI_PAGE_WELCOME
Page custom BrowserPage BrowserLeave
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "Open ChalkLab now"
!define MUI_FINISHPAGE_RUN_FUNCTION OpenIt
!insertmacro MUI_PAGE_FINISH
!define MUI_UNCONFIRMPAGE_TEXT_TOP "This removes ChalkLab from the Start menu and desktop. Your boards and books stay in your browser."
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

; Full path of a browser, or empty: per user first, then for everyone (64 and 32 bit).
!macro Find EXE OUTVAR
  ReadRegStr ${OUTVAR} HKCU "${PATHS}\${EXE}" ""
  ${If} ${OUTVAR} == ""
    SetRegView 64
    ReadRegStr ${OUTVAR} HKLM "${PATHS}\${EXE}" ""
    SetRegView lastused
  ${EndIf}
  ${If} ${OUTVAR} == ""
    SetRegView 32
    ReadRegStr ${OUTVAR} HKLM "${PATHS}\${EXE}" ""
    SetRegView lastused
  ${EndIf}
  ${If} ${OUTVAR} != ""
  ${AndIfNot} ${FileExists} "${OUTVAR}"
    StrCpy ${OUTVAR} ""
  ${EndIf}
!macroend

Function .onInit
  !insertmacro Find "chrome.exe" $Chrome
  !insertmacro Find "msedge.exe" $Edge
  ${If} $Chrome == ""
  ${AndIf} $Edge == ""
    MessageBox MB_OK|MB_ICONEXCLAMATION "ChalkLab needs Google Chrome or Microsoft Edge. Install one of them, then run this again." /SD IDOK
    SetErrorLevel 2
    Quit
  ${EndIf}
  StrCpy $Browser $Chrome
  ${If} $Chrome == ""
    StrCpy $Browser $Edge
  ${EndIf}
  ${GetParameters} $R0
  ${GetOptions} $R0 "/BROWSER=" $R1
  ${If} $R1 == "edge"
  ${AndIf} $Edge != ""
    StrCpy $Browser $Edge
  ${EndIf}
FunctionEnd

; Only asked when both browsers are there.
Function BrowserPage
  ${If} $Chrome == ""
  ${OrIf} $Edge == ""
    Abort
  ${EndIf}
  !insertmacro MUI_HEADER_TEXT "Which browser do you use?" "ChalkLab keeps your boards in the browser."
  nsDialogs::Create 1018
  Pop $0
  ${NSD_CreateLabel} 0 0 100% 30u "Pick the one you already use for ChalkLab, so your boards are there. If you are new to ChalkLab, either is fine."
  Pop $0
  ${NSD_CreateRadioButton} 10u 38u 100% 12u "Google Chrome"
  Pop $Radio
  ${NSD_CreateRadioButton} 10u 56u 100% 12u "Microsoft Edge"
  Pop $1
  ${If} $Browser == $Edge
    ${NSD_Check} $1
  ${Else}
    ${NSD_Check} $Radio
  ${EndIf}
  nsDialogs::Show
FunctionEnd
Function BrowserLeave
  ${NSD_GetState} $Radio $0
  ${If} $0 == ${BST_CHECKED}
    StrCpy $Browser $Chrome
  ${Else}
    StrCpy $Browser $Edge
  ${EndIf}
FunctionEnd

Function OpenIt
  Exec '"$Browser" --app=${URL}'
FunctionEnd

Section
  SetOutPath "$INSTDIR"
  File "chalklab.ico"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\ChalkLab.lnk" "$Browser" "--app=${URL}" "$INSTDIR\chalklab.ico" 0 SW_SHOWNORMAL "" "Teaching board"
  CreateShortcut "$DESKTOP\ChalkLab.lnk" "$Browser" "--app=${URL}" "$INSTDIR\chalklab.ico" 0 SW_SHOWNORMAL "" "Teaching board"
  WriteRegStr HKCU "${KEY}" "DisplayName" "ChalkLab"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\chalklab.ico"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${KEY}" "Publisher" "ChalkLab"
  WriteRegStr HKCU "${KEY}" "URLInfoAbout" "${URL}"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${KEY}" "QuietUninstallString" '"$INSTDIR\Uninstall.exe" /S'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$SMPROGRAMS\ChalkLab.lnk"
  Delete "$DESKTOP\ChalkLab.lnk"
  Delete "$INSTDIR\chalklab.ico"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
