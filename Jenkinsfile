pipeline {
    agent {
        kubernetes {
            yaml """
apiVersion: v1
kind: Pod
spec:
  containers:
  - name: node
    image: node:24
    command: ["cat"]
    tty: true
    resources:
      limits:
        memory: "8Gi" # Updating Memory for SonarCube 
        cpu: "1"
  - name: playwright
    # Updated from v1.40.0 to v1.58.2
    image: mcr.microsoft.com/playwright:v1.58.2-jammy
    command: ["cat"]
    tty: true
    resources:
      limits:
        memory: "4Gi"   # Browsers need more RAM
        cpu: "1"
"""
        }
    }

    environment {
        HOME = '/tmp'
        npm_config_cache = '/tmp/.npm'
        CI = 'true'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install & Build') {
            steps {
                container('node') {
                    sh '''
                    # Clean previous attempts to avoid binary conflicts
                    # rm -rf node_modules
                    npm install
                    
                    # Force a rebuild of native modules for safety
                    npm rebuild better-sqlite3
                    '''
                }
            }
        }

        stage('Code Style Check (ESLint)') {
            steps {
                container('node') {
                    sh '''
                    # Install ESLint and initialize with default config
                    npm install --save-dev eslint @eslint/js

                    # Run ESLint on source files (console output)
                    npx eslint . --format stylish || true

                    # Generate HTML report for Jenkins (like Playwright)
                    mkdir -p eslint-report
                    npx eslint . --format html -o eslint-report/index.html || true

                    # Generate checkstyle XML report for Jenkins
                    npx eslint . --format checkstyle -o eslint-report.xml || true
                    '''
                }
            }
        }

        stage('SonarCloud Analysis') {
            steps {
                container('node') {
                    withSonarQubeEnv('SonarCloud') {
                        withCredentials([string(credentialsId: 'sonar-token', variable: 'SONAR_TOKEN')]) {
                            sh '''
                            npm install -g sonarqube-scanner
                            sonar-scanner \
                              -Dsonar.projectKey=stv707_taskflow \
                              -Dsonar.organization=stv707 \
                              -Dsonar.sources=. \
                              -Dsonar.host.url=https://sonarcloud.io \
                              -Dsonar.token=$SONAR_TOKEN
                            '''
                        }
                    }
                }
            }
        }

        stage('Unit Tests') {
            steps {
                container('node') {
                    sh 'npm run test:unit -- --forceExit --detectOpenHandles'
                }
            }
        }

        stage('Integration Tests') {
            steps {
                container('node') {
                    sh 'npm run test:integration -- --forceExit --detectOpenHandles'
                }
            }
        }

        stage('Functional Tests') {
            steps {
                container('playwright') {
                    sh '''
                    # We do NOT start the server here because playwright.config.js 
                    # is already configured to start it automatically.
                    npm install
                    npx playwright test
                    '''
                }
            }
        }

        /* stage('Build & Push') {
            // Add your buildah commands here
        }
        */
    }

    post {
        always {
            container('node') {
                publishHTML(target: [
                    allowMissing: true,
                    alwaysLinkToLastBuild: true,
                    keepAll: true,
                    reportDir: 'eslint-report',
                    reportFiles: 'index.html',
                    reportName: 'ESLint Report'
                ])

                archiveArtifacts artifacts: 'eslint-report.xml', allowEmptyArchive: true
            }

            container('playwright') {
                publishHTML(target: [
                    allowMissing: false,
                    alwaysLinkToLastBuild: true,
                    keepAll: true,
                    reportDir: 'playwright-report',
                    reportFiles: 'index.html',
                    reportName: 'Playwright Report'
                ])

                archiveArtifacts artifacts: 'test-results/**', allowEmptyArchive: true
            }
        }
    }
}
