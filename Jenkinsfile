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
        booleanParam(
            name: 'RUN_MATRIX_COMPAT',
            defaultValue: true,
            description: 'Run Node.js compatibility matrix tests'
        )
        string(
            name: 'DEPLOY_TAG',
            defaultValue: '',
            description: 'Optional tag for deployment (leave empty to auto-generate)'
        )
    }

    environment {
        HOME = '/tmp'
        npm_config_cache = '/tmp/.npm'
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
                echo "  RUN_MATRIX_COMPAT = ${params.RUN_MATRIX_COMPAT}"
                echo "  DEPLOY_TAG        = ${params.DEPLOY_TAG}"
                echo "  BUILD_TAG_LABEL   = ${env.BUILD_TAG_LABEL}"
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
                            npm install
                            npx playwright test
                            '''
                        }
                    }
                }

            }
        }

        // ====================================================================
        // MATRIX EXECUTION - Test across multiple Node.js version configurations
        // ====================================================================
        stage('Node.js Compatibility Matrix') {
            // CONDITIONAL: Only run when RUN_MATRIX_COMPAT parameter is true
            when {
                expression { return params.RUN_MATRIX_COMPAT }
            }
            matrix {
                axes {
                    axis {
                        name 'NODE_VERSION'
                        values '20', '24'
                    }
                    axis {
                        name 'TEST_SUITE'
                        values 'unit', 'integration'
                    }
                }
                excludes {
                    // Skip integration tests on older Node to save time
                    exclude {
                        axis {
                            name 'NODE_VERSION'
                            values '20'
                        }
                        axis {
                            name 'TEST_SUITE'
                            values 'integration'
                        }
                    }
                }
                agent {
                    kubernetes {
                        yaml """
apiVersion: v1
kind: Pod
spec:
  containers:
  - name: node-compat
    image: node:${NODE_VERSION}
    command: ["cat"]
    tty: true
    resources:
      limits:
        memory: "4Gi"
        cpu: "1"
"""
                    }
                }
                stages {
                    stage('Matrix Test') {
                        steps {
                            container('node-compat') {
                                echo "Running ${TEST_SUITE} tests on Node.js ${NODE_VERSION}"
                                sh '''
                                node --version
                                npm install
                                npm rebuild better-sqlite3
                                npx jest tests/${TEST_SUITE} --forceExit --detectOpenHandles
                                '''
                            }
                        }
                    }
                }
            }
        }

        // ====================================================================
        // CONDITIONAL: Deploy stage only for staging/production environments
        // ====================================================================
        stage('Deploy') {
            when {
                expression { return params.ENVIRONMENT in ['staging', 'production'] }
            }
            steps {
                container('node') {
                    echo "Deploying build ${env.BUILD_TAG_LABEL} to ${params.ENVIRONMENT}..."
                    echo "Deployment simulation complete for ${params.ENVIRONMENT}"
                }
            }
        }

        // ====================================================================
        // CONDITIONAL: Production-only approval gate
        // ====================================================================
        stage('Production Approval') {
            when {
                expression { return params.ENVIRONMENT == 'production' }
            }
            steps {
                input message: "Approve production release of ${env.BUILD_TAG_LABEL}?",
                      ok: 'Deploy to Production'
                echo "Production deployment approved!"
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
                expression { return params.ENVIRONMENT != 'dev' }
            }
            steps {
                echo "Triggering CD pipeline for ${params.ENVIRONMENT} with image tag ${env.BUILD_TAG_LABEL}..."
                build job: 'taskflow-cd', parameters: [
                    string(name: 'IMAGE_TAG', value: env.BUILD_TAG_LABEL),
                    string(name: 'ENVIRONMENT', value: params.ENVIRONMENT)
                ], wait: false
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