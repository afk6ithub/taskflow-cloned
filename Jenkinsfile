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
        npm_config_cache = '/tmp/.npm' # set env for npm cache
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

        stage('Quality Checks') {
            parallel {

                stage('Code Style (ESLint)') {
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

                stage('Unit Tests') {
                    steps {
                        container('node') {
                            sh 'npx jest tests/unit --forceExit --detectOpenHandles --coverage --coverageDirectory=coverage/unit'
                        }
                    }
                }

                stage('Integration Tests') {
                    steps {
                        container('node') {
                            sh 'npx jest tests/integration --forceExit --detectOpenHandles --coverage --coverageDirectory=coverage/integration'
                        }
                    }
                }

            }
        }

        stage('Merge Coverage') {
            steps {
                container('node') {
                    sh '''
                    mkdir -p coverage
                    cat coverage/unit/lcov.info coverage/integration/lcov.info > coverage/lcov.info
                    echo "Merged coverage reports:"
                    wc -l coverage/unit/lcov.info coverage/integration/lcov.info coverage/lcov.info
                    '''
                }
            }
        }

        stage('Analysis & Functional Tests') {
            parallel {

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
                                      -Dsonar.sources=src,public \
                                      -Dsonar.tests=tests \
                                      -Dsonar.exclusions=node_modules/**,coverage/**,playwright-report/**,test-results/**,eslint-report/** \
                                      -Dsonar.coverage.exclusions=public/js/**,src/server.js \
                                      -Dsonar.javascript.lcov.reportPaths=coverage/lcov.info \
                                      -Dsonar.host.url=https://sonarcloud.io \
                                      -Dsonar.token=$SONAR_TOKEN
                                    '''
                                }
                            }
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
        }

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