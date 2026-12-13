Unicode true
Name "Tome"
OutFile "..\dist\Tome-Setup.exe"
InstallDir "$LOCALAPPDATA\Tome"
RequestExecutionLevel user
SetCompressor /SOLID lzma
ShowInstDetails show
DirText "Choose a dedicated writable Tome folder. Close Tome before installing or updating. Existing data and reports will be kept."
Page directory
Page instfiles

Section "Tome"
  SetOverwrite on
  ClearErrors
  SetOutPath "$INSTDIR"
  IfErrors fail
  File "..\dist\Tome.exe"
  IfErrors fail
  File "..\LICENSE"
  File "..\THIRD-PARTY-NOTICES.md"
  IfErrors fail
  CreateDirectory "$INSTDIR\data"
  IfErrors fail
  CreateDirectory "$INSTDIR\reports"
  IfErrors fail
  DetailPrint "Open Tome.exe in the selected folder. Existing user data was not removed."
  Goto done
  fail:
    SetErrorLevel 1
    MessageBox MB_OK|MB_ICONSTOP "Tome could not be installed. Close Tome and select a writable folder." /SD IDOK
    Abort
  done:
SectionEnd
