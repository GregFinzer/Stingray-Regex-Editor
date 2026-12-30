#define AppName "Stingray Regex Editor"

[Setup]
AppId=io.github.GregFinzer.StingrayRegexEditor
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher=Greg Finzer
AppPublisherURL=https://gregfinzer.github.io/Stingray-Regex-Editor/
VersionInfoVersion={#AppVersion}.0
MinVersion=10.0
ArchitecturesAllowed={#Architecture}
ArchitecturesInstallIn64BitMode={#Architecture}
PrivilegesRequired=lowest
DefaultDirName={userpf}\{#AppName}
DisableProgramGroupPage=yes
SetupIconFile=portableapps\appicon.ico
UninstallDisplayIcon={app}\appicon.ico
OutputBaseFilename=Stingray-Regex-Editor-Windows-{#Cpu}-Installer

[Files]
Source: "{#Stage}\{#AppName}.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "portableapps\appicon.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\LICENSE"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{userprograms}\{#AppName}"; Filename: "{app}\{#AppName}.exe"; IconFilename: "{app}\appicon.ico"
