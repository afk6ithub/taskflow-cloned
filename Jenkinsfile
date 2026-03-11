// ============================================================================
// TaskFlow CI/CD Pipeline - Enhanced Demo
// Demonstrates: Parameters, Checkpoints, Conditionals, Parallel, Matrix
// ============================================================================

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

    // ========================================================================
    // PIPELINE PARAMETERS - Allows users to customize pipeline runs via UI
    // ========================================================================
    parameters {
        choice(
            name: 'ENVIRONMENT',
            choices: ['dev', 'staging', 'production'],
            description: 'Target deployment environment'
        )
        booleanParam(
            name: 'RUN_SONAR',
            defaultValue: true,
            description: 'Run SonarCloud analysis'
        )
        booleanParam(
            name: 'RUN_FUNCTIONAL_TESTS',
            defaultValue: true,
            description: 'Run Playwright functional tests'
        )

        string(
            name: 'DEPLOY_TAG',
            defaultValue: '',
            description: 'Optional tag for deployment (leave empty to auto-generate)'
        )
    }

    environment {
        HOME = '/tmp'
        npm_config_cache = '.npm-cache'
        CI = 'true'
        BUILD_TAG_LABEL = "${params.DEPLOY_TAG ?: "build-${BUILD_NUMBER}"}"
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm
                echo "Pipeline Parameters:"
                echo "  ENVIRONMENT       = ${params.ENVIRONMENT}"
                echo "  RUN_SONAR         = ${params.RUN_SONAR}"
                echo "  RUN_FUNCTIONAL    = ${params.RUN_FUNCTIONAL_TESTS}"

                echo "  DEPLOY_TAG        = ${params.DEPLOY_TAG}"
                echo "  BUILD_TAG_LABEL   = ${env.BUILD_TAG_LABEL}"
            }
        }

        stage('Install & Build') {
            steps {
                container('node') {
                    sh '''
                    # Install native build tools (make, gcc, g++) required to compile better-sqlite3 from C++ source
                    apt-get update && apt-get install -y make gcc g++ python3
                    
                    # Skip heavy browser downloads in the base build image
                    export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
                    
                    # Optimized clean install for CI environments
                    npm ci --no-audit --no-fund
                    '''
                }
            }
        }

        // ====================================================================
        // CHECKPOINT - Mark a milestone after successful build
        // milestone() cancels older builds that haven't reached this point yet
        // ====================================================================
        stage('Checkpoint: Build Complete') {
            steps {
                milestone 1
                echo "Milestone 1 reached — Build Verified, older pending builds cancelled"
            }
        }

        // ====================================================================
        // PARALLEL EXECUTION - Run quality checks concurrently
        // ====================================================================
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
                            sh 'JEST_JUNIT_OUTPUT_NAME="unit.xml" npx jest tests/unit --forceExit --detectOpenHandles --coverage --coverageDirectory=coverage/unit'
                        }
                    }
                }

                stage('Integration Tests') {
                    steps {
                        container('node') {
                            sh 'JEST_JUNIT_OUTPUT_NAME="integration.xml" npx jest tests/integration --forceExit --detectOpenHandles --coverage --coverageDirectory=coverage/integration'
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

        // ====================================================================
        // CHECKPOINT - Mark a milestone after quality checks pass
        // ====================================================================
        stage('Checkpoint: Quality Verified') {
            steps {
                milestone 2
                echo "Milestone 2 reached — Quality Verified, all checks passed"
            }
        }

        // ====================================================================
        // CONDITIONAL EXECUTION - Stages run based on parameter values
        // ====================================================================
        stage('Analysis & Functional Tests') {
            parallel {

                stage('SonarCloud Analysis') {
                    // CONDITIONAL: Only run when RUN_SONAR parameter is true
                    when {
                        expression { return params.RUN_SONAR }
                    }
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
                    // CONDITIONAL: Only run when RUN_FUNCTIONAL_TESTS parameter is true
                    when {
                        expression { return params.RUN_FUNCTIONAL_TESTS }
                    }
                    steps {
                        container('playwright') {
                            sh '''
                            # Install native build tools for compiling better-sqlite3 from C++ source
                            apt-get update && apt-get install -y make gcc g++ python3
                            
                            # Optimized clean install, skipping audits
                            npm ci --no-audit --no-fund
                            npx playwright test
                            '''
                        }
                    }
                }

            }
        }




        // ====================================================================
        // CHECKPOINT - Final milestone after all stages pass
        // ====================================================================
        stage('Checkpoint: Pipeline Complete') {
            steps {
                milestone 3
                echo "Milestone 3 reached — Pipeline Complete for ${params.ENVIRONMENT} with tag ${env.BUILD_TAG_LABEL}"
            }
        }

        // ====================================================================
        // TRIGGER CD PIPELINE - Kick off deployment to OpenShift
        // ====================================================================
        stage('Trigger CD Pipeline') {
            when {
                // Check if the build was triggered manually by a user.
                // We no longer restrict by ENVIRONMENT, allowing manual deploys to dev/staging/prod.
                expression {
                    def causes = currentBuild.getBuildCauses()
                    for (cause in causes) {
                        if (cause._class == 'hudson.model.Cause$UserIdCause') {
                            return true
                        }
                    }
                    return false
                }
            }
            steps {
                echo "Triggering CD pipeline for ${params.ENVIRONMENT} with image tag ${env.BUILD_TAG_LABEL}..."
                build job: 'taskflow-cd', parameters: [
                    string(name: 'IMAGE_TAG', value: env.BUILD_TAG_LABEL),
                    string(name: 'ENVIRONMENT', value: params.ENVIRONMENT),
                    string(name: 'DEPLOY_STRATEGY', value: 'rolling')
                ], wait: false
            }
        }

    }

    post {

        always {

            container('node') {
                // Publish native Jenkins JUnit graphs
                junit testResults: 'reports/junit/*.xml', allowEmptyResults: true

                // Publish HTML Code Coverage Report
                publishHTML(target: [
                    allowMissing: true,
                    alwaysLinkToLastBuild: true,
                    keepAll: true,
                    reportDir: 'coverage/lcov-report',
                    reportFiles: 'index.html',
                    reportName: 'Code Coverage Report'
                ])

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
                    allowMissing: true,
                    alwaysLinkToLastBuild: true,
                    keepAll: true,
                    reportDir: 'playwright-report',
                    reportFiles: 'index.html',
                    reportName: 'Playwright Report'
                ])

                archiveArtifacts artifacts: 'test-results/**', allowEmptyArchive: true
            }
        }

        success {
            echo "Pipeline completed successfully for environment: ${params.ENVIRONMENT}"
        }

        failure {
            echo "Pipeline FAILED — check stage logs for details"
        }
    }
}