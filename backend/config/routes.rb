Rails.application.routes.draw do
  # Swagger UI + the generated OpenAPI spec (swagger/v1/swagger.yaml)
  mount Rswag::Ui::Engine => "/api-docs"
  mount Rswag::Api::Engine => "/api-docs"

  # Registers the Devise :user mapping (authenticate_user!, current_user, JWT
  # strategy) without Devise's HTML routes; the JSON endpoints live below.
  devise_for :users, skip: :all

  namespace :api do
    namespace :v1 do
      scope :auth, controller: :auth, as: :auth do
        post :signup
        post :login
        delete :logout
        get :me
      end

      resources :products
    end
  end

  # Reveal health status on /up that returns 200 if the app boots with no exceptions, otherwise 500.
  get "up" => "rails/health#show", as: :rails_health_check
end
