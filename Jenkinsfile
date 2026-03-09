pipeline {
  agent {
    docker {
      image 'node:20'
      args '-u root'
    }
  }

  stages {

    stage('Install') {
      steps {
        sh 'npm install'
      }
    }

    stage('Unit Tests') {
      steps {
        sh 'npm run test:unit'
      }
    }

  }
}