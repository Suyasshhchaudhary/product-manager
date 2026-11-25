module Api
  module V1
    class ProductsController < ApplicationController
      before_action :authenticate_user!
      before_action :set_product, only: %i[show update destroy]

      # GET /api/v1/products
      def index
        render json: Product.order(created_at: :desc)
      end

      # GET /api/v1/products/:id
      def show
        render json: @product
      end

      # POST /api/v1/products
      def create
        product = Product.create!(product_params)
        render json: product, status: :created
      end

      # PATCH/PUT /api/v1/products/:id
      def update
        @product.update!(product_params)
        render json: @product
      end

      # DELETE /api/v1/products/:id
      def destroy
        @product.destroy!
        head :no_content
      end

      private

      # Raises ActiveRecord::RecordNotFound -> 404 via ErrorHandler
      def set_product
        @product = Product.find(params[:id])
      end

      # Raises ActionController::ParameterMissing -> 400 via ErrorHandler
      def product_params
        params.require(:product).permit(:name, :description, :price, :quantity)
      end
    end
  end
end
