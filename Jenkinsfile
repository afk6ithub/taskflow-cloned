pipeline {
    agent {
        kubernetes {
            yaml """
apiVersion: v1
kind: Pod
spec:
  containers:
  - name: node
    image: node:20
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

        stage('Install & Unit Test') {
            steps {
                container('node') {
                    sh '''
                    npm install
                    # Added --forceExit to prevent Jest from hanging
                    npm run test:unit -- --forceExit --detectOpenHandles
                    '''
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
            // Replaced publishHTML with archiveArtifacts to avoid "No such DSL method" errors
            // This works even if you haven't installed the HTML Publisher plugin yet
            archiveArtifacts artifacts: 'playwright-report/**', allowEmptyArchive: true
            archiveArtifacts artifacts: 'test-results/**', allowEmptyArchive: true
        }
        failure {
            echo "Pipeline failed. Check the archived Playwright reports for screenshots."
        }
    }
}