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
        memory: "1Gi"
        cpu: "500m"
  - name: playwright
    # Updated from v1.40.0 to v1.58.2
    image: mcr.microsoft.com/playwright:v1.58.2-jammy
    command: ["cat"]
    tty: true
    resources:
      limits:
        memory: "2Gi"   # Browsers need more RAM
        cpu: "2"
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
            // We MUST enter the playwright container to see the files
            container('playwright') {
                publishHTML(target: [
                    allowMissing: false, // Set to false so we know if it fails again
                    alwaysLinkToLastBuild: true,
                    keepAll: true,
                    reportDir: 'playwright-report',
                    reportFiles: 'index.html',
                    reportName: 'Playwright Report'
                ])
                
                // Archive raw results while we're at it
                archiveArtifacts artifacts: 'test-results/**', allowEmptyArchive: true
            }
        }
    }