require 'swagger_helper'

# These specs double as API tests AND the source of the Swagger docs.
# Regenerate docs with: bundle exec rake rswag:specs:swaggerize
RSpec.describe 'Products API', type: :request do
  # Every endpoint requires a JWT; rswag sends this as the Authorization header
  let(:Authorization) { bearer_for(create(:user)) }

  path '/api/v1/products' do
    get 'Lists all products' do
      tags 'Products'
      security [ bearer_auth: [] ]
      produces 'application/json'

      response '200', 'products found' do
        schema type: :array, items: { '$ref' => '#/components/schemas/Product' }
        before { create_list(:product, 2) }

        run_test! do |response|
          expect(JSON.parse(response.body).size).to eq(2)
        end
      end

      response '401', 'missing or invalid token' do
        schema '$ref' => '#/components/schemas/Error'
        let(:Authorization) { 'Bearer not-a-real-token' }

        run_test! do |response|
          expect(JSON.parse(response.body)['error']['code']).to eq('unauthorized')
        end
      end
    end

    post 'Creates a product' do
      tags 'Products'
      security [ bearer_auth: [] ]
      consumes 'application/json'
      produces 'application/json'
      parameter name: :payload, in: :body, schema: { '$ref' => '#/components/schemas/ProductInput' }

      response '201', 'product created' do
        schema '$ref' => '#/components/schemas/Product'
        let(:payload) { { product: { name: 'Desk Lamp', price: 24.5, quantity: 3 } } }

        run_test! do |response|
          expect(JSON.parse(response.body)['name']).to eq('Desk Lamp')
        end
      end

      response '422', 'validation failed' do
        schema '$ref' => '#/components/schemas/Error'
        let(:payload) { { product: { name: '', price: -5 } } }

        run_test! do |response|
          error = JSON.parse(response.body)['error']
          expect(error['code']).to eq('validation_failed')
          expect(error['details'].keys).to include('name', 'price')
        end
      end

      # Rails' ParamsWrapper nests bare JSON attributes under `product`, so the
      # only way to trigger ParameterMissing is to send no attributes at all.
      response '400', 'empty payload' do
        schema '$ref' => '#/components/schemas/Error'
        let(:payload) { {} }

        run_test! do |response|
          expect(JSON.parse(response.body)['error']['code']).to eq('bad_request')
        end
      end
    end
  end

  path '/api/v1/products/{id}' do
    parameter name: :id, in: :path, type: :integer, description: 'Product ID'

    get 'Retrieves a product' do
      tags 'Products'
      security [ bearer_auth: [] ]
      produces 'application/json'

      response '200', 'product found' do
        schema '$ref' => '#/components/schemas/Product'
        let(:id) { create(:product).id }
        run_test!
      end

      response '404', 'product not found' do
        schema '$ref' => '#/components/schemas/Error'
        let(:id) { 0 }

        run_test! do |response|
          expect(JSON.parse(response.body)['error']['message']).to eq('Product not found')
        end
      end
    end

    put 'Updates a product' do
      tags 'Products'
      security [ bearer_auth: [] ]
      consumes 'application/json'
      produces 'application/json'
      parameter name: :payload, in: :body, schema: { '$ref' => '#/components/schemas/ProductInput' }

      response '200', 'product updated' do
        schema '$ref' => '#/components/schemas/Product'
        let(:id) { create(:product).id }
        let(:payload) { { product: { quantity: 99 } } }

        run_test! do |response|
          expect(JSON.parse(response.body)['quantity']).to eq(99)
        end
      end

      response '422', 'validation failed' do
        schema '$ref' => '#/components/schemas/Error'
        let(:id) { create(:product).id }
        let(:payload) { { product: { quantity: -1 } } }
        run_test!
      end

      response '404', 'product not found' do
        schema '$ref' => '#/components/schemas/Error'
        let(:id) { 0 }
        let(:payload) { { product: { quantity: 1 } } }
        run_test!
      end
    end

    delete 'Deletes a product' do
      tags 'Products'
      security [ bearer_auth: [] ]

      response '204', 'product deleted' do
        let(:id) { create(:product).id }

        run_test! do
          expect(Product.exists?(id)).to be(false)
        end
      end

      response '404', 'product not found' do
        schema '$ref' => '#/components/schemas/Error'
        let(:id) { 0 }
        run_test!
      end
    end
  end
end
