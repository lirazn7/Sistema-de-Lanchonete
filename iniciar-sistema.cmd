@echo off
chcp 65001 >nul
if not defined JAVA_HOME (
    if exist "%LOCALAPPDATA%\Programs\jdk-21\bin\java.exe" (
        set "JAVA_HOME=%LOCALAPPDATA%\Programs\jdk-21"
        set "PATH=%LOCALAPPDATA%\Programs\jdk-21\bin;%PATH%"
    )
)
if exist "%LOCALAPPDATA%\Programs\apache-maven-3.9.9\bin\mvn.cmd" (
    set "PATH=%LOCALAPPDATA%\Programs\apache-maven-3.9.9\bin;%PATH%"
)
echo ==========================================================
echo   Lanchonete Lira - Interface Angular + API Spring Boot
echo   Abra no navegador: http://localhost:8080
echo   Swagger UI:        http://localhost:8080/swagger-ui.html
echo ==========================================================
cd /d "%~dp0backend"
del /q "data\*.lock.db" 2>nul
mvn.cmd spring-boot:run
