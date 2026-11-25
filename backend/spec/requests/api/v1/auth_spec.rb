require 'swagger_helper'

RSpec.describe 'Auth API', type: :request do
  path '/api/v1/auth/signup' do
    post 'Creates an account and returns a JWT' do
      tags 'Auth'
      consumes 'application/json'
      produces 'application/json'
      parameter name: :payload, in: :body, schema: { '$ref' => '#/components/schemas/SignupInput' }

      response '201', 'account created' do
        schema '$ref' => '#/components/schemas/AuthResponse'
        let(:payload) { { user: { email: 'new@example.com', password: 'password123', password_confirmation: 'password123' } } }

        run_test! do |response|
          body = JSON.parse(response.body)
          expect(body['user']).to eq(body['user'].slice('id', 'email', 'created_at'))
          expect(body['user']['email']).to eq('new@example.com')
          expect(body['token']).to be_present
        end
      end

      response '422', 'validation failed' do
        schema '$ref' => '#/components/schemas/Error'
        before { create(:user, email: 'taken@example.com') }
        let(:payload) { { user: { email: 'taken@example.com', password: 'short', password_confirmation: 'nope' } } }

        run_test! do |response|
          error = JSON.parse(response.body)['error']
          expect(error['code']).to eq('validation_failed')
          expect(error['details'].keys).to include('email', 'password', 'password_confirmation')
        end
      end
    end
  end

  path '/api/v1/auth/login' do
    post 'Signs in and returns a JWT' do
      tags 'Auth'
      consumes 'application/json'
      produces 'application/json'
      parameter name: :payload, in: :body, schema: { '$ref' => '#/components/schemas/LoginInput' }

      let!(:user) { create(:user, email: 'me@example.com', password: 'password123') }

      response '200', 'signed in' do
        schema '$ref' => '#/components/schemas/AuthResponse'
        let(:payload) { { user: { email: 'ME@example.com', password: 'password123' } } }

        run_test! do |response|
          expect(JSON.parse(response.body)['user']['id']).to eq(user.id)
        end
      end

      response '401', 'invalid credentials' do
        schema '$ref' => '#/components/schemas/Error'
        let(:payload) { { user: { email: 'me@example.com', password: 'wrong' } } }

        run_test! do |response|
          expect(JSON.parse(response.body)['error']['code']).to eq('invalid_credentials')
        end
      end
    end
  end

  path '/api/v1/auth/me' do
    get 'Returns the signed-in user' do
      tags 'Auth'
      produces 'application/json'
      security [ bearer_auth: [] ]

      let(:user) { create(:user) }

      response '200', 'current user' do
        let(:Authorization) { bearer_for(user) }

        run_test! do |response|
          expect(JSON.parse(response.body)['user']['email']).to eq(user.email)
        end
      end

      response '401', 'not signed in' do
        schema '$ref' => '#/components/schemas/Error'
        let(:Authorization) { '' }
        run_test!
      end
    end
  end

  path '/api/v1/auth/logout' do
    delete 'Revokes all of the user\'s tokens' do
      tags 'Auth'
      security [ bearer_auth: [] ]

      let(:user) { create(:user) }
      let(:Authorization) { bearer_for(user) }

      response '204', 'signed out' do
        run_test! do
          # the same token no longer works
          get '/api/v1/auth/me', headers: { 'Authorization' => send(:Authorization) }
          expect(response).to have_http_status(:unauthorized)
        end
      end
    end
  end
end
