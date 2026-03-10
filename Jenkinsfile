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
        memory: "8Gi"
        cpu: "1"
  - name: playwright
    image: mcr.microsoft.com/playwright:v1.58.2-jammy
    command: ["cat"]
    tty: true
    resources:
      limits:
        memory: "4Gi"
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
                    npm install
                    npm rebuild better-sqlite3
                    '''
                }
            }
        }

        stage('Code Style Check (ESLint)') {
            steps {
                container('node') {
                    sh '''
                    npm install --save-dev eslint @eslint/js

                    npx eslint . --format stylish || true

                    mkdir -p eslint-report
                    npx eslint . --format html -o eslint-report/index.html || true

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
                    npm install
                    npx playwright test
                    '''
                }
            }
        }

    }

    post {

        success {
            container('node') {
                script {

                    def fullLog = currentBuild.getLog()
                    def lines = fullLog.split('\n')
                    def log = lines[-Math.min(300, lines.size())..-1].join('\\n')

                    withCredentials([string(credentialsId: 'openai-api-key', variable: 'OPENAI_KEY')]) {

                        def response = sh(
                          script: """
curl -s https://api.openai.com/v1/chat/completions \
-H "Authorization: Bearer $OPENAI_KEY" \
-H "Content-Type: application/json" \
-d '{
  "model": "gpt-4o-mini",
  "messages": [
    {
      "role": "system",
      "content": "You summarize CI/CD pipelines for engineers."
    },
    {
      "role": "user",
      "content": "Summarize the Jenkins pipeline execution and highlight what happened in each stage:\\n${log}"
    }
  ]
}'
                          """,
                          returnStdout: true
                        ).trim()

                        echo "=============================="
                        echo "AI PIPELINE SUMMARY"
                        echo "=============================="
                        echo response
                    }
                }
            }
        }

        failure {
            container('node') {
                script {

                    def fullLog = currentBuild.getLog()
                    def lines = fullLog.split('\n')
                    def log = lines[-Math.min(300, lines.size())..-1].join('\\n')

                    withCredentials([string(credentialsId: 'openai-api-key', variable: 'OPENAI_KEY')]) {

                        def response = sh(
                          script: """
curl -s https://api.openai.com/v1/chat/completions \
-H "Authorization: Bearer $OPENAI_KEY" \
-H "Content-Type: application/json" \
-d '{
  "model": "gpt-4o-mini",
  "messages": [
    {
      "role": "system",
      "content": "You are a DevOps expert. Explain Jenkins build failures clearly."
    },
    {
      "role": "user",
      "content": "Analyze this Jenkins pipeline failure log and explain the root cause:\\n${log}"
    }
  ]
}'
                          """,
                          returnStdout: true
                        ).trim()

                        echo "=============================="
                        echo "AI FAILURE ANALYSIS"
                        echo "=============================="
                        echo response
                    }
                }
            }
        }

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