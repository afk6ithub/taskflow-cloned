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
    command:
    - cat
    tty: true
"""
    }
  }

  stages {

    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Install Dependencies') {
      steps {
        container('node') {
          sh '''
          export HOME=/tmp
          export npm_config_cache=/tmp/.npm
          npm install
          '''
        }
      }
    }

    stage('Unit Tests') {
      steps {
        container('node') {
          sh '''
          export HOME=/tmp
          export npm_config_cache=/tmp/.npm
          npm run test:unit
          '''
        }
      }
    }

    stage('Integration Tests') {
      steps {
        container('node') {
          sh '''
          export HOME=/tmp
          export npm_config_cache=/tmp/.npm
          npm run test:integration
          '''
        }
      }
    }

  }

}