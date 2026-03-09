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

    stage('Install') {
      steps {
        container('node') {
          sh 'npm install'
        }
      }
    }

    stage('Unit Tests') {
      steps {
        container('node') {
          sh 'npm run test:unit'
        }
      }
    }

    stage('Integration Tests') {
      steps {
        container('node') {
          sh 'npm run test:integration'
        }
      }
    }

  }
}