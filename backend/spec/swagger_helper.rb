# frozen_string_literal: true

require 'rails_helper'

RSpec.configure do |config|
  # Generated spec lands in swagger/v1/swagger.yaml, which rswag-api serves at /api-docs
  config.openapi_root = Rails.root.join('swagger').to_s

  config.openapi_specs = {
    'v1/swagger.yaml' => {
      openapi: '3.0.1',
      info: {
        title: 'Product Manager API',
        version: 'v1',
        description: 'CRUD API for products. Sign up or log in via /api/v1/auth to get a JWT, then send it as `Authorization: Bearer <token>`. All errors share the `Error` envelope.'
      },
      paths: {},
      servers: [
        { url: 'http://localhost:3000', description: 'Local development' }
      ],
      components: {
        securitySchemes: {
          bearer_auth: { type: :http, scheme: :bearer, bearerFormat: 'JWT' }
        },
        schemas: {
          User: {
            type: :object,
            properties: {
              id: { type: :integer, example: 1 },
              email: { type: :string, example: 'demo@example.com' },
              created_at: { type: :string, format: 'date-time' }
            },
            required: %w[id email]
          },
          AuthResponse: {
            type: :object,
            properties: {
              user: { '$ref' => '#/components/schemas/User' },
              token: { type: :string, description: 'JWT; send as `Authorization: Bearer <token>`' }
            },
            required: %w[user token]
          },
          SignupInput: {
            type: :object,
            properties: {
              user: {
                type: :object,
                properties: {
                  email: { type: :string, example: 'demo@example.com' },
                  password: { type: :string, example: 'password123' },
                  password_confirmation: { type: :string, example: 'password123' }
                },
                required: %w[email password]
              }
            },
            required: %w[user]
          },
          LoginInput: {
            type: :object,
            properties: {
              user: {
                type: :object,
                properties: {
                  email: { type: :string, example: 'demo@example.com' },
                  password: { type: :string, example: 'password123' }
                },
                required: %w[email password]
              }
            },
            required: %w[user]
          },
          Product: {
            type: :object,
            properties: {
              id: { type: :integer, example: 1 },
              name: { type: :string, example: 'Mechanical Keyboard' },
              description: { type: :string, nullable: true, example: 'Tenkeyless, hot-swappable' },
              price: { type: :string, description: 'Decimal serialized as string', example: '89.99' },
              quantity: { type: :integer, example: 25 },
              created_at: { type: :string, format: 'date-time' },
              updated_at: { type: :string, format: 'date-time' }
            },
            required: %w[id name price quantity created_at updated_at]
          },
          ProductInput: {
            type: :object,
            properties: {
              product: {
                type: :object,
                properties: {
                  name: { type: :string, example: 'Mechanical Keyboard' },
                  description: { type: :string, example: 'Tenkeyless, hot-swappable' },
                  price: { type: :number, example: 89.99 },
                  quantity: { type: :integer, example: 25 }
                }
              }
            },
            required: %w[product]
          },
          Error: {
            type: :object,
            properties: {
              error: {
                type: :object,
                properties: {
                  status: { type: :integer, example: 422 },
                  code: { type: :string, example: 'validation_failed' },
                  message: { type: :string, example: 'Validation failed' },
                  details: {
                    type: :object,
                    additionalProperties: { type: :array, items: { type: :string } },
                    example: { name: [ "Name can't be blank" ] }
                  }
                },
                required: %w[status code message]
              }
            },
            required: %w[error]
          }
        }
      }
    }
  }

  config.openapi_format = :yaml
end
