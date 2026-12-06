// Declarative pipeline for the Product Manager monorepo.
//
// WHAT TRIGGERS THIS FILE
//   Not GitHub Actions: this is Jenkins, which runs on your machine
//   (http://localhost:8080). The triggers live in the Jenkins job, not in this
//   repo: the multibranch job "product-manager-ci" -> Configure.
//     - Every push to `main`           -> builds main
//     - Every PR opened or updated     -> builds PR-<number>, merged with its
//       (from branches of this repo)      target branch
//   GitHub sends push/pull_request webhooks via smee.io to
//   http://localhost:8080/github-webhook/; an hourly re-scan catches anything
//   a webhook missed. PRs from forks are not built (untrusted code).
//
// Agent requirements: Ruby (matching backend/.ruby-version) with Bundler,
// Node.js 20+ with npm, sqlite3, and git. On this Mac, Jenkins finds Ruby and
// Node through the PATH+TOOLS variable under Manage Jenkins -> System ->
// Global properties.
pipeline {
  // Run on any available Jenkins machine (here: the built-in node on this Mac).
  agent any

  options {
    // Kill the build if it hangs for more than 30 minutes.
    timeout(time: 30, unit: 'MINUTES')
    // Keep only the last 20 builds (logs, reports, artifacts) to save disk.
    buildDiscarder(logRotator(numToKeepStr: '20'))
    // Never run two builds of this job at once; a new one waits in the queue.
    disableConcurrentBuilds()
  }

  // Environment variables available to every `sh` step below.
  environment {
    RAILS_ENV = 'test'               // Rails uses the test database/config
    CI = 'true'                      // tools switch to non-interactive CI mode
    BUNDLE_PATH = 'vendor/bundle'    // install gems inside the workspace, not globally
    BUNDLE_DEPLOYMENT = 'true'       // fail if Gemfile.lock doesn't match the Gemfile
  }

  stages {
    // Pull the commit that triggered this build from GitHub and create the
    // folder where both test suites write their JUnit XML reports.
    stage('Checkout') {
      steps {
        checkout scm
        sh 'mkdir -p reports'
      }
    }

    // Backend and frontend are independent, so build them side by side.
    // If one side fails, the other still finishes so you see every problem.
    stage('Build & Test') {
      parallel {

        // ---------------------------- Rails API ----------------------------
        stage('Backend') {
          stages {
            // Install the exact gem versions from Gemfile.lock
            // (Rails, Devise, RSpec, ...). Retries flaky downloads 3 times.
            stage('Backend: Install') {
              steps {
                dir('backend') {
                  sh 'bundle install --jobs 4 --retry 3'
                }
              }
            }

            // Static checks; nothing is executed yet.
            stage('Backend: Lint & Security') {
              steps {
                dir('backend') {
                  // Code style: Rails Omakase RuboCop rules (.rubocop.yml).
                  // Fails on any offense, e.g. a missing final newline.
                  sh 'bin/rubocop'
                  // Security scan of the Rails code: SQL injection, unsafe
                  // redirects, mass assignment, ... Fails on any warning.
                  sh 'bin/brakeman --quiet --no-pager --exit-on-warn'
                  // Checks every gem in Gemfile.lock against the Ruby advisory
                  // database (downloaded fresh). Fails on known CVEs.
                  sh 'bin/bundler-audit check --update'
                }
              }
            }

            // Run the RSpec suite against a fresh test database.
            stage('Backend: Test') {
              steps {
                dir('backend') {
                  // Build an empty test SQLite DB from db/schema.rb.
                  sh 'bin/rails db:schema:load'
                  // Model specs + request specs for the products and auth APIs
                  // (CRUD, 400/401/404/422 errors, JWT login/logout/revocation).
                  // Writes reports/rspec.xml for the "Tests" tab in Jenkins.
                  sh 'bundle exec rspec --format progress --format RspecJunitFormatter --out ../reports/rspec.xml'
                }
              }
            }

            // API docs drift check: the request specs also generate the
            // Swagger/OpenAPI file. Regenerate it and fail if it differs from
            // the committed swagger.yaml, i.e. someone changed the API without
            // updating the docs.
            stage('Backend: Swagger') {
              steps {
                dir('backend') {
                  sh 'bundle exec rake rswag:specs:swaggerize'
                  sh 'git diff --exit-code -- swagger/ || (echo "swagger.yaml is stale: run rake rswag:specs:swaggerize and commit" && exit 1)'
                }
              }
            }
          }
        }

        // ------------------------- React frontend -------------------------
        stage('Frontend') {
          stages {
            // Clean install of the exact versions in package-lock.json
            // (deletes node_modules first, fails if the lockfile is out of date).
            stage('Frontend: Install') {
              steps {
                dir('frontend') {
                  sh 'npm ci'
                }
              }
            }

            // oxlint: catches bugs and React hook misuse (.oxlintrc.json).
            stage('Frontend: Lint') {
              steps {
                dir('frontend') {
                  sh 'npm run lint'
                }
              }
            }

            // Vitest unit tests: API client (auth header, error envelope,
            // 401 handling), products reducer, ErrorBoundary.
            // Writes reports/vitest.xml for the "Tests" tab in Jenkins.
            stage('Frontend: Test') {
              steps {
                dir('frontend') {
                  sh 'npx vitest run --reporter=default --reporter=junit --outputFile.junit=../reports/vitest.xml'
                }
              }
            }

            // Production build with Vite into frontend/dist. Fails on import
            // or syntax errors that the tests might not touch.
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

    // Save the built frontend and the API docs on the build page
    // ("Build Artifacts") so they can be downloaded later.
    stage('Archive') {
      steps {
        archiveArtifacts artifacts: 'frontend/dist/**, backend/swagger/**', fingerprint: true
      }
    }
  }

  // Runs after all stages, whatever the result.
  post {
    // Publish both JUnit reports so pass/fail counts and failing test names
    // show in the build's "Tests" tab and the job's trend chart.
    always {
      junit allowEmptyResults: true, testResults: 'reports/*.xml'
    }
    success {
      echo 'Pipeline passed: backend + frontend linted, tested and built.'
    }
    failure {
      echo 'Pipeline failed: check the stage logs above.'
    }
    // Delete the workspace (gems, node_modules, ...) so the next build starts clean.
    cleanup {
      cleanWs(deleteDirs: true, notFailBuild: true)
    }
  }
}
