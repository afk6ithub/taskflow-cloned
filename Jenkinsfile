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
  - name: playwright
    image: mcr.microsoft.com/playwright:v1.40.0-jammy
    command: ["cat"]
    tty: true
"""
    }
  }

  environment {
    HOME = '/tmp'
    npm_config_cache = '/tmp/.npm'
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
          sh 'npm install'
          sh 'npm run test:unit'
        }
      }
    }

    stage('Functional Tests') {
      steps {
        container('playwright') {
          sh '''
          # Start the server in the background
          npm run dev & 
          
          # Wait for the server to be ready on port 3000
          npx wait-on http://localhost:3000
          
          # Run the functional tests
          npm run test:functional
          '''
        }
      }
    }
    
    // Build and Deploy stages would follow only if functional tests pass
  }
  
  post {
    always {
      container('playwright') {
        // Archive Playwright reports (screenshots/videos of failures)
        publishHTML(target: [
          allowMissing: true,
          alwaysLinkToLastBuild: true,
          keepAll: true,
          reportDir: 'playwright-report',
          reportFiles: 'index.html',
          reportName: 'Playwright Report'
        ])
      }
    }
  }
}