
pipeline {
    agent any

    environment {
        IMAGE_NAME = 'student-management'
        NETWORK_NAME = 'student-management-network'
    }

    stages {

        stage('Checkout Source Code') {
            steps {
                echo 'Getting latest source code from GitHub'
                checkout scm
            }
        }

        stage('Build Docker Image') {
            steps {
                echo 'Building Student Management Docker Image'

                bat '''
                docker build -t %IMAGE_NAME%:%BUILD_NUMBER% .
                '''
            }
        }

        stage('Deploy DEV Environment') {
            steps {
                echo 'Deploying Development Environment'

                bat '''
                docker rm -f student-dev >nul 2>&1

                docker run -d ^
                --name student-dev ^
                -e NODE_ENV=development ^
                -p 3001:3000 ^
                %IMAGE_NAME%:%BUILD_NUMBER%
                '''

                bat '''
                powershell -NoProfile -ExecutionPolicy Bypass -Command "$deadline=(Get-Date).AddSeconds(60); do { try { $r=Invoke-RestMethod -Uri 'http://localhost:3001/health' -TimeoutSec 2; if ($r.status -eq 'UP') { exit 0 } } catch {}; Start-Sleep -Seconds 2 } while ((Get-Date) -lt $deadline); exit 1"
                '''

                echo 'DEV deployment successful'
            }
        }

        stage('Prepare TEST Environment') {
            steps {
                echo 'Starting Testing Environment'

                bat '''
                docker network inspect %NETWORK_NAME% >nul 2>&1 || docker network create %NETWORK_NAME%

                if not exist test-results mkdir test-results

                docker rm -f student-test >nul 2>&1

                docker run -d ^
                --name student-test ^
                --network %NETWORK_NAME% ^
                --network-alias student-test ^
                -e NODE_ENV=test ^
                -p 3002:3000 ^
                -v "%WORKSPACE%\\test-results:/app/test-results" ^
                %IMAGE_NAME%:%BUILD_NUMBER%
                '''

                bat '''
                powershell -NoProfile -ExecutionPolicy Bypass -Command "$deadline=(Get-Date).AddSeconds(60); do { try { $r=Invoke-RestMethod -Uri 'http://localhost:3002/health' -TimeoutSec 2; if ($r.status -eq 'UP') { exit 0 } } catch {}; Start-Sleep -Seconds 2 } while ((Get-Date) -lt $deadline); exit 1"
                '''
            }
        }

        
stage('Run Automated API Tests') {
    steps {
        bat '''
            if not exist test-results mkdir test-results

            docker rm -f student-newman >nul 2>&1

            set TEST_EXIT=0

            docker run --name student-newman ^
            --network student-management-network ^
            --entrypoint npx ^
            student-management ^
            newman run tests/Student-API-Tests.json ^
            --env-var "baseUrl=http://student-test:3000" ^
            --reporters cli,json ^
            --reporter-json-export /tmp/newman-report.json

            if errorlevel 1 set TEST_EXIT=1

            docker cp student-newman:/tmp/newman-report.json test-results/newman-report.json

            docker rm -f student-newman

            if %TEST_EXIT% NEQ 0 exit /b 1
        '''
    }
}


        stage('Deploy PROD Environment') {
            steps {
                echo 'All tests passed. Deploying Production.'

                bat '''
                docker rm -f student-prod >nul 2>&1

                docker run -d ^
                --name student-prod ^
                -e NODE_ENV=production ^
                -p 3003:3000 ^
                %IMAGE_NAME%:%BUILD_NUMBER%
                '''

                bat '''
                powershell -NoProfile -ExecutionPolicy Bypass -Command "$deadline=(Get-Date).AddSeconds(60); do { try { $r=Invoke-RestMethod -Uri 'http://localhost:3003/health' -TimeoutSec 2; if ($r.status -eq 'UP') { exit 0 } } catch {}; Start-Sleep -Seconds 2 } while ((Get-Date) -lt $deadline); exit 1"
                '''

                echo 'PRODUCTION DEPLOYMENT SUCCESSFUL'
            }
        }
    }

    post {
        success {
            echo 'PIPELINE SUCCESS: DEV -> TEST -> PROD'
        }

        failure {
            echo 'PIPELINE FAILED: Check the failed stage. PROD will not be deployed if testing fails.'
        }
    }
}
