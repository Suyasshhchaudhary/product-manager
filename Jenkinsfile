// Declarative pipeline for the Product Manager monorepo.
//
// Agent requirements: Ruby (matching backend/.ruby-version) with Bundler,
// Node.js 20+ with npm, sqlite3, and git. Only core Jenkins + the JUnit plugin
// are used, so no extra tool configuration is needed.
pipeline {
  agent any

  options {
    timeout(time: 30, unit: 'MINUTES')
    buildDiscarder(logRotator(numToKeepStr: '20'))
    disableConcurrentBuilds()
  }

  environment {
    RAILS_ENV = 'test'
    CI = 'true'
    BUNDLE_PATH = 'vendor/bundle'
    BUNDLE_DEPLOYMENT = 'true'
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
        sh 'mkdir -p reports'
      }
    }

    // Backend and frontend are independent, so build them side by side.
    stage('Build & Test') {
      parallel {
        stage('Backend') {
          stages {
            stage('Backend: Install') {
              steps {
                dir('backend') {
                  sh 'bundle install --jobs 4 --retry 3'
                }
              }
            }
            stage('Backend: Lint & Security') {
              steps {
                dir('backend') {
                  sh 'bin/rubocop'
                  sh 'bin/brakeman --quiet --no-pager --exit-on-warn'
                  sh 'bin/bundler-audit check --update'
                }
              }
            }
            stage('Backend: Test') {
              steps {
                dir('backend') {
                  sh 'bin/rails db:schema:load'
                  sh 'bundle exec rspec --format progress --format RspecJunitFormatter --out ../reports/rspec.xml'
                }
              }
            }
            stage('Backend: Swagger') {
              steps {
                dir('backend') {
                  // Regenerate the OpenAPI doc from the request specs and fail if
                  // the committed swagger.yaml is out of date.
                  sh 'bundle exec rake rswag:specs:swaggerize'
                  sh 'git diff --exit-code -- swagger/ || (echo "swagger.yaml is stale: run rake rswag:specs:swaggerize and commit" && exit 1)'
                }
              }
            }
          }
        }

        stage('Frontend') {
          stages {
            stage('Frontend: Install') {
              steps {
                dir('frontend') {
                  sh 'npm ci'
                }
              }
            }
            stage('Frontend: Lint') {
              steps {
                dir('frontend') {
                  sh 'npm run lint'
                }
              }
            }
            stage('Frontend: Test') {
              steps {
                dir('frontend') {
                  sh 'npx vitest run --reporter=default --reporter=junit --outputFile.junit=../reports/vitest.xml'
                }
              }
            }
            stage('Frontend: Build') {
              steps {
                dir('frontend') {
                  sh 'npm run build'
                }
              }
            }
          }
        }
      }
    }

    stage('Archive') {
      steps {
        archiveArtifacts artifacts: 'frontend/dist/**, backend/swagger/**', fingerprint: true
      }
    }
  }

  post {
    always {
      junit allowEmptyResults: true, testResults: 'reports/*.xml'
    }
    success {
      echo 'Pipeline passed: backend + frontend linted, tested and built.'
    }
    failure {
      echo 'Pipeline failed: check the stage logs above.'
    }
    cleanup {
      cleanWs(deleteDirs: true, notFailBuild: true)
    }
  }
}
